package com.tushar27x.insightshub.hero;

import java.time.LocalDate;
import java.util.Objects;

/**
 * The stored hero ({@code hero_state}). Only valid states can be built; the same rules are CHECKs in V5 and V12.
 *
 * @param peakLevel       the highest level ever reached, never below {@code level}: gear follows it, so a level-down
 *                        never strips items
 * @param xp              progress inside the current level: {@code 0 <= xp < 15 + 12 × level}
 * @param lives           1 to 3: reaching 0 refills them at once (level-down or faint)
 * @param streak          consecutive active days; rest days pause it
 * @param lastEvaluatedOn the last day settled. The next evaluation must be the day after it
 */
public record HeroState(int level, int peakLevel, int xp, int lives, int streak, LocalDate lastEvaluatedOn) {

    /** A hero whose peak is its level (a new or seeded hero). */
    public HeroState(int level, int xp, int lives, int streak, LocalDate lastEvaluatedOn) {
        this(level, level, xp, lives, streak, lastEvaluatedOn);
    }

    public HeroState {
        if (level < 1) {
            throw new IllegalArgumentException("level must be at least 1, was " + level);
        }
        if (peakLevel < level) {
            throw new IllegalArgumentException("peakLevel can't be below level " + level + ", was " + peakLevel);
        }
        if (xp < 0 || xp >= HeroRules.xpForNext(level)) {
            throw new IllegalArgumentException("xp must be in [0, " + HeroRules.xpForNext(level) + "), was " + xp);
        }
        if (lives < 1 || lives > HeroRules.MAX_LIVES) {
            throw new IllegalArgumentException("lives must be in [1, " + HeroRules.MAX_LIVES + "], was " + lives);
        }
        if (streak < 0) {
            throw new IllegalArgumentException("streak can't be negative, was " + streak);
        }
        Objects.requireNonNull(lastEvaluatedOn, "lastEvaluatedOn");
    }
}
