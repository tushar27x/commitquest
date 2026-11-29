package com.tushar27x.insightshub.hero;

import java.time.LocalDate;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * One row of {@code hero_events}. {@code details} per type (the {@code hero-events.json} fixture shows the first three):
 * <ul>
 *   <li>{@code LIFE_LOST}: {@code {lives, reason: "NO_ACTIVITY"}}, {@code lives} after the loss (0 just before a level-down or faint)</li>
 *   <li>{@code LIFE_GAINED}: {@code {lives, streak}}</li>
 *   <li>{@code LEVEL_UP}, {@code LEVEL_DOWN}: {@code {from, to}}</li>
 *   <li>{@code FAINTED}, {@code RESTED}: {@code {}}</li>
 *   <li>{@code CLASS_CHANGED}: {@code {from, to, chosen}}, the current class before and after, and the stored
 *       choice ({@code null} = follow the top score)</li>
 *   <li>{@code XP_BONUS}: {@code {type, xp}}, the award and the XP it paid. A level it caused is a {@code LEVEL_UP}
 *       on the same day</li>
 * </ul>
 * {@code ref} tells apart events of one type on one day (stored in {@code hero_events.ref}, part of the unique key):
 * empty for everything {@link HeroRules} and the class switch emit; the award type for {@code XP_BONUS}, and
 * {@code bonus:<award type>} for the {@code LEVEL_UP} an award caused. It is never sent in the API.
 */
public record HeroEvent(HeroEventType type, LocalDate onDate, Map<String, Object> details, String ref) {

    public static final int MAX_REF = 64;

    public HeroEvent(HeroEventType type, LocalDate onDate, Map<String, Object> details) {
        this(type, onDate, details, "");
    }

    public HeroEvent {
        Objects.requireNonNull(type, "type");
        Objects.requireNonNull(onDate, "onDate");
        Objects.requireNonNull(ref, "ref");
        if (ref.length() > MAX_REF) {
            throw new IllegalArgumentException("ref is longer than " + MAX_REF);
        }
        // Not Map.copyOf: CLASS_CHANGED's "chosen" can be null
        details = Collections.unmodifiableMap(new LinkedHashMap<>(details));
    }
}
