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
 * @param progress        the counters the XP rules read between days (welcome, comeback, week and month): see {@link Progress}
 */
public record HeroState(int level, int peakLevel, int xp, int lives, int streak, LocalDate lastEvaluatedOn,
                        Progress progress) {

    /** A hero with no counters running yet. */
    public HeroState(int level, int peakLevel, int xp, int lives, int streak, LocalDate lastEvaluatedOn) {
        this(level, peakLevel, xp, lives, streak, lastEvaluatedOn, Progress.NONE);
    }

    /** A hero whose peak is its level (a new or seeded hero). */
    public HeroState(int level, int xp, int lives, int streak, LocalDate lastEvaluatedOn) {
        this(level, level, xp, lives, streak, lastEvaluatedOn, Progress.NONE);
    }

    /**
     * What the daily XP rules need to remember between days; the columns of V12.
     *
     * @param welcomeLeft  days of the welcome bonus still to give (new users only)
     * @param comebackLeft days of the 1.5x comeback multiplier still to give
     * @param missedRun    consecutive days that cost a heart; 3 or more starts the comeback
     * @param weekStart    the Monday of the week the counter below counts, or null before the first settled day
     * @param weekActive   days of that week that count towards the weekly bonus (active days and rest days)
     * @param monthStart   the first of the month the counter below counts, or null
     * @param monthActive  active days of that month (rest days without activity don't count)
     */
    public record Progress(int welcomeLeft, int comebackLeft, int missedRun, LocalDate weekStart, int weekActive,
                           LocalDate monthStart, int monthActive) {

        public static final Progress NONE = new Progress(0, 0, 0, null, 0, null, 0);

        public Progress {
            if (welcomeLeft < 0 || comebackLeft < 0 || missedRun < 0 || weekActive < 0 || monthActive < 0) {
                throw new IllegalArgumentException("Progress counters can't be negative: " + welcomeLeft + ", "
                        + comebackLeft + ", " + missedRun + ", " + weekActive + ", " + monthActive);
            }
        }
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
        Objects.requireNonNull(progress, "progress");
    }
}
