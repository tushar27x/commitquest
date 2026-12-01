package com.tushar27x.insightshub.user;

import io.swagger.v3.oas.annotations.media.Schema;
import com.tushar27x.insightshub.hero.HeroEventType;
import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** {@code GET /api/user/hero/events} ({@code docs/api/fixtures/hero-events.json}), both lists oldest first. */
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record HeroEventsResponse(List<Event> events, List<XpDay> xpDays) {

    @Schema(name = "HeroEvent")
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record Event(HeroEventType type, LocalDate onDate, Map<String, Object> details) {
    }

    /**
     * @param xp    what the day gave (the daily XP only; bonuses and awards are events); {@code streak} is the streak
     *              after it
     * @param parts how {@code xp} was made up; null for a day that gave nothing, a day seeded at the first login and
     *              a day settled before spec 002
     */
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record XpDay(LocalDate onDate, int xp, int streak,
                        @Schema(types = {"object", "null"}, nullable = true,
                                description = "The breakdown of xp; null when it was not recorded") Parts parts) {
    }

    /**
     * The XP breakdown of one day (spec 002's {@code hero_days.parts}).
     *
     * @param welcome    +10 on one of a new user's first 7 active days, added after the cap
     * @param multiplier the streak multiplier that applied, 1.0 to 2.0 (1.5 when the comeback was the one used)
     * @param comeback   the 1.5x comeback multiplier was the one used
     * @param total      the day's XP; always equals {@code xp}
     */
    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record Parts(int base, int depth, int variety, int welcome, double multiplier, boolean comeback, int total) {

        /** From the stored map; null when nothing was recorded or the row is not in the current shape. */
        static Parts of(Map<String, Object> stored) {
            if (stored == null || !stored.keySet().containsAll(
                    java.util.Set.of("base", "depth", "variety", "welcome", "multiplier", "comeback", "total"))) {
                return null;
            }
            return new Parts(number(stored, "base").intValue(), number(stored, "depth").intValue(),
                    number(stored, "variety").intValue(), number(stored, "welcome").intValue(),
                    number(stored, "multiplier").doubleValue(), Boolean.TRUE.equals(stored.get("comeback")),
                    number(stored, "total").intValue());
        }

        private static Number number(Map<String, Object> stored, String key) {
            return (Number) stored.get(key);
        }
    }
}
