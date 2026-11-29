package com.tushar27x.insightshub.repository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Set;

/**
 * {@code xp_awards} (V11): one row per user and award type, ever. In plain JDBC like {@link HeroRepository}; the insert
 * is {@code ON CONFLICT DO NOTHING} on the unique key, so two racing callers can't both be paid. The table is
 * qualified with the Flyway schema (B36).
 */
@Repository
public class XpAwardsRepository {

    private static final String INSERT = """
            INSERT INTO %s.xp_awards (user_id, type, xp, awarded_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, type) DO NOTHING
            """;
    private static final String FIND_TYPES = "SELECT type FROM %s.xp_awards WHERE user_id = ?";

    private final JdbcTemplate jdbc;
    final String insertSql;
    final String findTypesSql;

    /** @param schema Flyway's schema, the one JPA also uses ({@code v2}) */
    public XpAwardsRepository(JdbcTemplate jdbc, @Value("${spring.flyway.default-schema}") String schema) {
        if (!schema.matches("[a-z_][a-z0-9_]*")) { // it goes into SQL text, so only a plain identifier
            throw new IllegalArgumentException("Invalid schema name: " + schema);
        }
        this.jdbc = jdbc;
        this.insertSql = INSERT.formatted(schema);
        this.findTypesSql = FIND_TYPES.formatted(schema);
    }

    /** @return false if the user already had this award (nothing changed) */
    public boolean insert(long userId, String type, int xp, Instant now) {
        return jdbc.update(insertSql, userId, type, xp, now.atOffset(ZoneOffset.UTC)) == 1;
    }

    /** The award types already paid to the user. */
    public Set<String> findTypes(long userId) {
        return new HashSet<>(jdbc.queryForList(findTypesSql, String.class, userId));
    }
}
