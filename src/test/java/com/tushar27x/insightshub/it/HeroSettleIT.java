package com.tushar27x.insightshub.it;

import com.tushar27x.insightshub.github.model.ContributionKinds;
import com.tushar27x.insightshub.hero.HeroDay;
import com.tushar27x.insightshub.hero.HeroEvent;
import com.tushar27x.insightshub.hero.HeroEventType;
import com.tushar27x.insightshub.hero.HeroRules;
import com.tushar27x.insightshub.hero.HeroRules.CatchUp;
import com.tushar27x.insightshub.hero.HeroState;
import com.tushar27x.insightshub.hero.HeroWriter;
import com.tushar27x.insightshub.repository.HeroRepository;
import com.tushar27x.insightshub.repository.HeroRepository.SettledDay;
import com.tushar27x.insightshub.repository.XpAwardsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** A catch-up under the XP v3 rules written on a real Postgres: parts, ledger rows and events, once (AC9). */
@IntegrationTest
class HeroSettleIT {

    static final long USER = 9_001_401L; // block 9_001_4xx, see IntegrationTest
    static final LocalDate THU = LocalDate.of(2026, 10, 15); // the week starts Monday 12 Oct
    static final Instant NOW = Instant.parse("2026-10-19T08:00:00Z");

    @Autowired
    HeroWriter writer;
    @Autowired
    HeroRepository heroes;
    @Autowired
    XpAwardsRepository ledger;
    @Autowired
    JdbcTemplate jdbc;

    HeroState start = new HeroState(9, 9, 10, 3, 6, THU,
            new HeroState.Progress(0, 0, 0, LocalDate.of(2026, 10, 12), 4, LocalDate.of(2026, 10, 1), 10));

    @BeforeEach
    void freshHero() {
        jdbc.update("DELETE FROM v2.users WHERE github_id = ?", USER); // cascades to the hero tables and the ledger
        jdbc.update("INSERT INTO v2.users (github_id, login, timezone) VALUES (?, 'it-settle', 'UTC')", USER);
        heroes.insertState(USER, start, NOW);
    }

    private CatchUp week() {
        return HeroRules.evaluateDays(start, List.of(
                new HeroDay(THU.plusDays(1), 3, 0, false, false, new ContributionKinds(2, 0, 1, 0)), // Fri: weekly + the 7-day streak
                new HeroDay(THU.plusDays(2), 0, 0, true, false),                                      // Sat: rest
                new HeroDay(THU.plusDays(3), 0, 0, false, false)));                                   // Sun: missed
    }

    @Test
    void theCatchUpWritesPartsLedgerRowsAndEventsOnce() {
        CatchUp run = week();
        long version = heroes.findStored(USER).orElseThrow().version();

        assertThat(writer.apply(USER, THU, version, run, NOW)).isTrue();

        List<SettledDay> days = heroes.findDays(USER, THU.plusDays(1), THU.plusDays(3));
        assertThat(days).extracting(SettledDay::xpGained).containsExactly(run.days().get(0).xpGained(), 0, 0);
        assertThat(days.get(0).parts()).containsEntry("base", 10).containsEntry("depth", 3)
                .containsEntry("variety", 3).containsEntry("total", run.days().get(0).xpGained());
        assertThat(days.get(1).parts()).isNull();
        assertThat(ledger.findTypes(USER)).containsExactlyInAnyOrder("weekly:2026-W42", "streak:7:2026-10-16");
        assertThat(jdbc.queryForObject("SELECT xp FROM v2.xp_awards WHERE user_id = ? AND type = 'weekly:2026-W42'",
                Integer.class, USER)).isEqualTo(20);
        assertThat(heroes.findEvents(USER, THU, THU.plusDays(3))).extracting(HeroEvent::type, HeroEvent::ref)
                .contains(org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "weekly:2026-W42"),
                        org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "streak:7:2026-10-16"));
        HeroState stored = heroes.findState(USER).orElseThrow();
        assertThat(stored).isEqualTo(run.state());
        assertThat(stored.progress().weekActive()).isEqualTo(6); // 4 + Fri + the rest Saturday
        assertThat(stored.progress().monthActive()).isEqualTo(11);
    }

    @Test
    void runningTheSameDaysAgainWritesNothingMore() {
        CatchUp run = week();
        long version = heroes.findStored(USER).orElseThrow().version();
        assertThat(writer.apply(USER, THU, version, run, NOW)).isTrue();
        int events = heroes.findEvents(USER, THU, THU.plusDays(3)).size();

        assertThat(writer.apply(USER, THU, version, run, NOW)).isFalse(); // the hero moved: refused

        assertThat(heroes.findEvents(USER, THU, THU.plusDays(3))).hasSize(events);
        assertThat(heroes.findDays(USER, THU, THU.plusDays(3))).hasSize(3);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM v2.xp_awards WHERE user_id = ?", Integer.class, USER)).isEqualTo(2);
    }
}
