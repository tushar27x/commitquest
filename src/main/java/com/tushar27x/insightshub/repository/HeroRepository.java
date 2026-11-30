package com.tushar27x.insightshub.repository;

import com.tushar27x.insightshub.hero.HeroEvent;
import com.tushar27x.insightshub.hero.HeroEventType;
import com.tushar27x.insightshub.hero.HeroState;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * {@code hero_state}, {@code hero_events} and {@code hero_days} (V5), in plain JDBC like
 * {@link DailyContributionsRepository}: the writes are {@code INSERT ... ON CONFLICT DO NOTHING} on the tables'
 * unique keys, so settling a day twice can't add a row twice. Tables are qualified with the Flyway schema (B36).
 */
@Repository
public class HeroRepository {

    private static final TypeReference<Map<String, Object>> MAP = new TypeReference<>() {
    };

    private static final String FIND_STATE = """
            SELECT level, peak_level, xp, lives, streak, last_evaluated_on, version, welcome_left, comeback_left, missed_run,
                   week_start, week_active, month_start, month_active
            FROM %s.hero_state WHERE user_id = ?
            """;
    private static final String INSERT_STATE = """
            INSERT INTO %s.hero_state (user_id, level, peak_level, xp, lives, streak, last_evaluated_on, updated_at,
                                       welcome_left, comeback_left, missed_run, week_start, week_active, month_start, month_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (user_id) DO NOTHING
            """;
    /**
     * Compare-and-set on {@code last_evaluated_on} and {@code version}: only the run that read the old state can move
     * it, and an award that changed level or XP meanwhile (it raises the version) makes the settle write nothing.
     */
    private static final String UPDATE_STATE = """
            UPDATE %s.hero_state SET level = ?, peak_level = GREATEST(peak_level, ?), version = version + 1, xp = ?, lives = ?, streak = ?, last_evaluated_on = ?, updated_at = ?,
                welcome_left = ?, comeback_left = ?, missed_run = ?, week_start = ?, week_active = ?, month_start = ?, month_active = ?
            WHERE user_id = ? AND last_evaluated_on = ? AND version = ?
            """;
    /** An award moves level and XP only, so only the version guards it; {@code last_evaluated_on} stays. */
    private static final String UPDATE_STATE_FOR_AWARD = """
            UPDATE %s.hero_state SET level = ?, peak_level = GREATEST(peak_level, ?), version = version + 1, xp = ?, lives = ?, streak = ?, updated_at = ?
            WHERE user_id = ? AND version = ?
            """;
    private static final String INSERT_EVENT = """
            INSERT INTO %s.hero_events (user_id, type, on_date, details, ref)
            VALUES (?, ?, ?, CAST(? AS jsonb), ?)
            ON CONFLICT (user_id, type, on_date, ref) DO NOTHING
            """;
    private static final String INSERT_DAY = """
            INSERT INTO %s.hero_days (user_id, on_date, xp_gained, streak, parts)
            VALUES (?, ?, ?, ?, CAST(? AS jsonb))
            ON CONFLICT (user_id, on_date) DO NOTHING
            """;
    /** {@code id} keeps the order the rules emitted them in within a day (LEVEL_UP before LIFE_GAINED, ...). */
    private static final String FIND_EVENTS = """
            SELECT type, on_date, details::text AS details, ref FROM %s.hero_events
            WHERE user_id = ? AND on_date BETWEEN ? AND ?
            ORDER BY on_date, id
            """;
    private static final String FIND_DAYS = """
            SELECT on_date, xp_gained, streak, parts::text AS parts FROM %s.hero_days
            WHERE user_id = ? AND on_date BETWEEN ? AND ?
            ORDER BY on_date
            """;
    /** A cheap first cut for the hourly job; {@code HeroRules.dueDays} decides per user's zone. */
    private static final String FIND_CANDIDATES = """
            SELECT h.user_id, u.timezone, h.last_evaluated_on
            FROM %1$s.hero_state h JOIN %1$s.users u ON u.github_id = h.user_id
            WHERE h.last_evaluated_on < ?
            ORDER BY h.user_id
            """;

    private final JdbcTemplate jdbc;
    private final JsonMapper jsonMapper;
    final String findStateSql;
    final String insertStateSql;
    final String updateStateSql;
    final String updateStateForAwardSql;
    final String insertEventSql;
    final String insertDaySql;
    final String findEventsSql;
    final String findDaysSql;
    final String findCandidatesSql;

    /** @param schema Flyway's schema, the one JPA also uses ({@code v2}) */
    public HeroRepository(JdbcTemplate jdbc, JsonMapper jsonMapper,
                          @Value("${spring.flyway.default-schema}") String schema) {
        if (!schema.matches("[a-z_][a-z0-9_]*")) { // it goes into SQL text, so only a plain identifier
            throw new IllegalArgumentException("Invalid schema name: " + schema);
        }
        this.jdbc = jdbc;
        this.jsonMapper = jsonMapper;
        this.findStateSql = FIND_STATE.formatted(schema);
        this.insertStateSql = INSERT_STATE.formatted(schema);
        this.updateStateSql = UPDATE_STATE.formatted(schema);
        this.updateStateForAwardSql = UPDATE_STATE_FOR_AWARD.formatted(schema);
        this.insertEventSql = INSERT_EVENT.formatted(schema);
        this.insertDaySql = INSERT_DAY.formatted(schema);
        this.findEventsSql = FIND_EVENTS.formatted(schema);
        this.findDaysSql = FIND_DAYS.formatted(schema);
        this.findCandidatesSql = FIND_CANDIDATES.formatted(schema);
    }

    public Optional<HeroState> findState(long userId) {
        return findStored(userId).map(StoredHero::state);
    }

    /** The hero with the version it was read at: what a compare-and-set write must give back. */
    public Optional<StoredHero> findStored(long userId) {
        return jdbc.query(findStateSql, (rs, row) -> new StoredHero(new HeroState(rs.getInt("level"),
                rs.getInt("peak_level"), rs.getInt("xp"), rs.getInt("lives"), rs.getInt("streak"),
                rs.getObject("last_evaluated_on", LocalDate.class),
                new HeroState.Progress(rs.getInt("welcome_left"), rs.getInt("comeback_left"), rs.getInt("missed_run"),
                        rs.getObject("week_start", LocalDate.class), rs.getInt("week_active"),
                        rs.getObject("month_start", LocalDate.class), rs.getInt("month_active"))),
                rs.getLong("version")), userId)
                .stream().findFirst();
    }

    /** @return false if the user already had a hero (nothing changed) */
    public boolean insertState(long userId, HeroState state, Instant now) {
        HeroState.Progress p = state.progress();
        return jdbc.update(insertStateSql, userId, state.level(), state.peakLevel(), state.xp(), state.lives(), state.streak(),
                state.lastEvaluatedOn(), utc(now), p.welcomeLeft(), p.comebackLeft(), p.missedRun(), p.weekStart(),
                p.weekActive(), p.monthStart(), p.monthActive()) == 1;
    }

    /**
     * @return false if {@code last_evaluated_on} is no longer {@code expectedLastEvaluatedOn} or the version moved
     * since it was read (another run, or an award, won)
     */
    public boolean updateState(long userId, HeroState state, LocalDate expectedLastEvaluatedOn, long expectedVersion,
                               Instant now) {
        HeroState.Progress p = state.progress();
        return jdbc.update(updateStateSql, state.level(), state.peakLevel(), state.xp(), state.lives(), state.streak(),
                state.lastEvaluatedOn(), utc(now), p.welcomeLeft(), p.comebackLeft(), p.missedRun(), p.weekStart(),
                p.weekActive(), p.monthStart(), p.monthActive(), userId, expectedLastEvaluatedOn, expectedVersion) == 1;
    }

    /** An award's write: level, peak, XP, hearts and streak, if the version is still {@code expectedVersion}. */
    public boolean updateStateForAward(long userId, HeroState state, long expectedVersion, Instant now) {
        return jdbc.update(updateStateForAwardSql, state.level(), state.peakLevel(), state.xp(), state.lives(),
                state.streak(), utc(now), userId, expectedVersion) == 1;
    }

    /** In list order, so ids keep the rules' order. An event already stored is skipped. */
    public void insertEvents(long userId, List<HeroEvent> events) {
        if (events.isEmpty()) {
            return;
        }
        jdbc.batchUpdate(insertEventSql, events.stream()
                .map(event -> new Object[]{userId, event.type().name(), event.onDate(),
                        jsonMapper.writeValueAsString(event.details()), event.ref()})
                .toList());
    }

    /** One row per settled day; a day already stored is skipped. */
    public void insertDays(long userId, List<SettledDay> days) {
        if (days.isEmpty()) {
            return;
        }
        jdbc.batchUpdate(insertDaySql, days.stream()
                .map(day -> new Object[]{userId, day.onDate(), day.xpGained(), day.streak(),
                        day.parts() == null ? null : jsonMapper.writeValueAsString(day.parts())})
                .toList());
    }

    /** Events on {@code [from, to]}, oldest first, in the order they were stored within a day. */
    public List<HeroEvent> findEvents(long userId, LocalDate from, LocalDate to) {
        return jdbc.query(findEventsSql, (rs, row) -> new HeroEvent(HeroEventType.valueOf(rs.getString("type")),
                rs.getObject("on_date", LocalDate.class), jsonMapper.readValue(rs.getString("details"), MAP),
                rs.getString("ref")), userId, from, to);
    }

    /** Settled days on {@code [from, to]}, oldest first. */
    public List<SettledDay> findDays(long userId, LocalDate from, LocalDate to) {
        return jdbc.query(findDaysSql, (rs, row) -> new SettledDay(rs.getObject("on_date", LocalDate.class),
                rs.getInt("xp_gained"), rs.getInt("streak"),
                rs.getString("parts") == null ? null : jsonMapper.readValue(rs.getString("parts"), MAP)), userId, from, to);
    }

    /** Heroes whose {@code last_evaluated_on} is before {@code before}, with the user's zone. */
    public List<Candidate> findCandidates(LocalDate before) {
        return jdbc.query(findCandidatesSql, (rs, row) -> new Candidate(rs.getLong("user_id"),
                rs.getString("timezone"), rs.getObject("last_evaluated_on", LocalDate.class)), before);
    }

    /** PgJDBC binds {@code OffsetDateTime} to {@code timestamptz}, not {@code Instant}. */
    private static OffsetDateTime utc(Instant instant) {
        return instant.atOffset(ZoneOffset.UTC);
    }

    /** The hero and the version of the row it was read from. */
    public record StoredHero(HeroState state, long version) {
    }

    /**
     * A row of {@code hero_days}: the XP the day gave and the streak after it. {@code parts} is the XP breakdown
     * (null for days settled before V12); it is stored, not exposed.
     */
    public record SettledDay(LocalDate onDate, int xpGained, int streak, Map<String, Object> parts) {

        public SettledDay(LocalDate onDate, int xpGained, int streak) {
            this(onDate, xpGained, streak, null);
        }
    }

    public record Candidate(long userId, String timezone, LocalDate lastEvaluatedOn) {
    }
}
