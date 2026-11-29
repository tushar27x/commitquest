package com.tushar27x.insightshub.it;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * V12 on rows written the way V11 left them (AC8): a scratch schema is migrated to V11, filled with old-shape heroes,
 * then migrated on to the latest version. Never touches schema {@code v2}.
 */
@IntegrationTest
class HeroMigrationIT {

    static final String SCHEMA = "mig_v12";

    @Autowired
    DataSource dataSource;

    JdbcTemplate jdbc;

    @BeforeEach
    void migrateToV11() {
        jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE");
        flyway("11").migrate();
    }

    @AfterEach
    void dropScratchSchema() {
        jdbc.execute("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE");
    }

    @Test
    void xpKeepsItsFractionOfTheLevelAndTheNewCheckHolds() {
        hero(1, 5, 49);   // 49/50 of level 5 -> 49 * 75 / 250 = 14 of 75
        hero(2, 2, 90);  // 90/100 of level 2 -> 90 * 39 / 100 = 35 of 39
        hero(3, 10, 499);
        hero(4, 1, 0);

        flyway(null).migrate();

        assertThat(xp(1)).isEqualTo(14);
        assertThat(xp(2)).isEqualTo(35);
        assertThat(xp(3)).isEqualTo(134);          // 499 * 135 / 500
        assertThat(xp(4)).isZero();
        for (long id = 1; id <= 4; id++) {
            assertThat(xp(id)).isLessThan(15 + 12 * level(id));
        }
        assertThatThrownBy(() -> jdbc.update("UPDATE " + SCHEMA + ".hero_state SET xp = 39 WHERE user_id = 2"))
                .isInstanceOf(DataIntegrityViolationException.class);
        jdbc.update("UPDATE " + SCHEMA + ".hero_state SET xp = 38 WHERE user_id = 2");
    }

    @Test
    void theLevelsAndPeaksAreUntouched() {
        hero(1, 7, 200);
        jdbc.update("UPDATE " + SCHEMA + ".hero_state SET peak_level = 9 WHERE user_id = 1");

        flyway(null).migrate();

        assertThat(level(1)).isEqualTo(7);
        assertThat(jdbc.queryForObject("SELECT peak_level FROM " + SCHEMA + ".hero_state WHERE user_id = 1", Integer.class))
                .isEqualTo(9);
    }

    @Test
    void theWeekAndMonthCountersAreRebuiltFromTheSettledDays() {
        hero(1, 3, 20);
        // last_evaluated_on = Wednesday 2026-11-18: Monday 11-16 starts the week, 11-01 the month
        jdbc.update("UPDATE " + SCHEMA + ".hero_state SET last_evaluated_on = DATE '2026-11-18' WHERE user_id = 1");
        day(1, "2026-10-30", 10); // last month: counts for neither
        day(1, "2026-11-02", 10); // this month only
        day(1, "2026-11-08", 0);  // this month, no activity: not counted
        day(1, "2026-11-15", 10); // Sunday of the previous week: month only
        day(1, "2026-11-16", 10);
        day(1, "2026-11-17", 0);
        day(1, "2026-11-18", 10);

        flyway(null).migrate();

        Map<String, Object> row = jdbc.queryForMap("SELECT week_start, week_active, month_start, month_active, "
                + "welcome_left, comeback_left, missed_run FROM " + SCHEMA + ".hero_state WHERE user_id = 1");
        assertThat(row.get("week_start").toString()).isEqualTo("2026-11-16");
        assertThat(row.get("week_active")).isEqualTo(2);
        assertThat(row.get("month_start").toString()).isEqualTo("2026-11-01");
        assertThat(row.get("month_active")).isEqualTo(4);
        assertThat(row).containsEntry("welcome_left", 0).containsEntry("comeback_left", 0).containsEntry("missed_run", 0);
    }

    @Test
    void aHeroWithoutDaysGetsZeroCounters() {
        hero(1, 1, 0);

        flyway(null).migrate();

        assertThat(jdbc.queryForObject("SELECT week_active + month_active FROM " + SCHEMA + ".hero_state WHERE user_id = 1",
                Integer.class)).isZero();
    }

    private Flyway flyway(String target) {
        var config = Flyway.configure().dataSource(dataSource).schemas(SCHEMA).defaultSchema(SCHEMA)
                .locations("classpath:db/migration");
        if (target != null) {
            config.target(target);
        }
        return config.load();
    }

    private void hero(long id, int level, int xp) {
        jdbc.update("INSERT INTO " + SCHEMA + ".users (github_id, login) VALUES (?, ?)", id, "mig-" + id);
        jdbc.update("INSERT INTO " + SCHEMA + ".hero_state (user_id, level, peak_level, xp, lives, streak, last_evaluated_on) "
                + "VALUES (?, ?, ?, ?, 3, 0, DATE '2026-11-18')", id, level, level, xp);
    }

    private void day(long id, String date, int xp) {
        jdbc.update("INSERT INTO " + SCHEMA + ".hero_days (user_id, on_date, xp_gained, streak) VALUES (?, DATE '" + date
                + "', ?, 0)", id, xp);
    }

    private int xp(long id) {
        return jdbc.queryForObject("SELECT xp FROM " + SCHEMA + ".hero_state WHERE user_id = ?", Integer.class, id);
    }

    private int level(long id) {
        return jdbc.queryForObject("SELECT level FROM " + SCHEMA + ".hero_state WHERE user_id = ?", Integer.class, id);
    }
}
