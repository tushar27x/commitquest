package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.github.model.ContributionKinds;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The pace guard (AC10): how long a new user active five days a week takes to reach Lv5 and Lv15. If a later change to
 * the rules slows the game down (or speeds it up) past the agreed band, this fails.
 */
class PaceTest {

    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 2);

    /** Calendar days until {@code targetLevel}, for a new user active Monday to Friday, resting at the weekend. */
    private static int daysToLevel(int targetLevel, Function<LocalDate, HeroDay> weekday) {
        HeroState state = HeroRules.seed(java.util.List.of(), MONDAY.minusDays(1)); // a brand-new user
        for (int day = 1; day <= 400; day++) {
            LocalDate date = MONDAY.plusDays(day - 1);
            boolean weekend = date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY;
            HeroDay settled = weekend ? new HeroDay(date, 0, 0, true, false) : weekday.apply(date);
            state = HeroRules.evaluateDay(state, settled).state();
            if (state.level() >= targetLevel) {
                return day;
            }
        }
        throw new AssertionError("Level " + targetLevel + " not reached in 400 days");
    }

    private static HeroDay oneContribution(LocalDate date) {
        return new HeroDay(date, 1, 0, false, false, new ContributionKinds(1, 0, 0, 0));
    }

    private static HeroDay richDay(LocalDate date) {
        return new HeroDay(date, 6, 0, false, false, new ContributionKinds(4, 1, 1, 0));
    }

    @Test
    void aLightUserReachesLevelFiveInTheFirstTenDays() {
        assertThat(daysToLevel(5, PaceTest::oneContribution)).isBetween(1, 10);
    }

    @Test
    void aLightUserReachesLevelFifteenInAboutTwoMonths() {
        assertThat(daysToLevel(15, PaceTest::oneContribution)).isBetween(60, 80);
    }

    @Test
    void richerDaysGetThereSooner() {
        assertThat(daysToLevel(15, PaceTest::richDay)).isLessThan(daysToLevel(15, PaceTest::oneContribution));
        assertThat(daysToLevel(5, PaceTest::richDay)).isLessThanOrEqualTo(daysToLevel(5, PaceTest::oneContribution));
    }
}
