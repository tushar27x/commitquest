package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.hero.HeroRules.CatchUp;
import com.tushar27x.insightshub.hero.HeroRules.DayResult;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import com.tushar27x.insightshub.github.model.ContributionKinds;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static com.tushar27x.insightshub.hero.HeroEventType.FAINTED;
import static com.tushar27x.insightshub.hero.HeroEventType.LEVEL_DOWN;
import static com.tushar27x.insightshub.hero.HeroEventType.LEVEL_UP;
import static com.tushar27x.insightshub.hero.HeroEventType.LIFE_GAINED;
import static com.tushar27x.insightshub.hero.HeroEventType.LIFE_LOST;
import static com.tushar27x.insightshub.hero.HeroEventType.RESTED;
import static com.tushar27x.insightshub.hero.HeroEventType.XP_BONUS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The hero's game rules, rule by rule. */
class HeroRulesTest {

    private static final LocalDate MON = LocalDate.of(2026, 10, 12);
    private static final LocalDate SUN = MON.minusDays(1);

    /** A hero settled up to Sunday 11 Oct. */
    private static HeroState hero(int level, int xp, int lives, int streak) {
        return new HeroState(level, xp, lives, streak, SUN);
    }

    /** The state without its week / month / welcome counters, for the tests that are about something else. */
    private static HeroState plain(HeroState state) {
        return new HeroState(state.level(), state.peakLevel(), state.xp(), state.lives(), state.streak(),
                state.lastEvaluatedOn());
    }

    private static HeroDay active(LocalDate date) {
        return new HeroDay(date, 1, 0, false, false);
    }

    private static HeroDay inactive(LocalDate date) {
        return new HeroDay(date, 0, 0, false, false);
    }

    private static HeroDay rest(LocalDate date, int contributions) {
        return new HeroDay(date, contributions, 0, true, false);
    }

    private static List<HeroEventType> types(DayResult result) {
        return result.events().stream().map(HeroEvent::type).toList();
    }

    @Nested
    class DailyXp {

        private HeroDay day(int calendar, int commits, int prs, int reviews, int issues) {
            return new HeroDay(MON, calendar, 0, false, false, new ContributionKinds(commits, prs, reviews, issues));
        }

        private int xp(HeroDay day, int streak) {
            return HeroRules.dailyXp(day, streak, HeroState.Progress.NONE).total();
        }

        @Test
        void theFourWorkedExamples() {
            assertThat(xp(day(1, 1, 0, 0, 0), 3)).isEqualTo(11);
            assertThat(xp(day(3, 2, 0, 1, 0), 10)).isEqualTo(21);
            assertThat(xp(day(12, 8, 3, 1, 0), 30)).isEqualTo(52);
            assertThat(HeroRules.multiplied(30, 30, false)).isEqualTo(60);
        }

        @Test
        void theMultiplierAtTheEdgesOfTheStreak() {
            assertThat(HeroRules.multiplied(30, 0, false)).isEqualTo(30);
            assertThat(HeroRules.multiplied(30, 1, false)).isEqualTo(31);
            assertThat(HeroRules.multiplied(30, 15, false)).isEqualTo(45);
            assertThat(HeroRules.multiplied(30, 29, false)).isEqualTo(59);
            assertThat(HeroRules.multiplied(30, 30, false)).isEqualTo(60);
            assertThat(HeroRules.multiplied(30, 31, false)).isEqualTo(60);
        }

        @Test
        void depthTiers() {
            int[][] tiers = {{1, 0}, {2, 3}, {4, 3}, {5, 6}, {9, 6}, {10, 10}, {40, 10}};
            for (int[] tier : tiers) {
                assertThat(HeroRules.dailyXp(day(tier[0], tier[0], 0, 0, 0), 0, HeroState.Progress.NONE).depth())
                        .as("%d contributions", tier[0]).isEqualTo(tier[1]);
            }
        }

        @Test
        void varietyIsThreePerExtraKindUpToNine() {
            assertThat(HeroRules.dailyXp(day(1, 1, 0, 0, 0), 0, HeroState.Progress.NONE).variety()).isZero();
            assertThat(HeroRules.dailyXp(day(2, 1, 1, 0, 0), 0, HeroState.Progress.NONE).variety()).isEqualTo(3);
            assertThat(HeroRules.dailyXp(day(3, 1, 1, 1, 0), 0, HeroState.Progress.NONE).variety()).isEqualTo(6);
            assertThat(HeroRules.dailyXp(day(4, 1, 1, 1, 1), 0, HeroState.Progress.NONE).variety()).isEqualTo(9);
        }

        @Test
        void aDayWithUnknownKindsHasNoVarietyAndDepthFromTheCalendar() {
            HeroRules.XpParts parts = HeroRules.dailyXp(new HeroDay(MON, 6, 0, false, false), 0, HeroState.Progress.NONE);

            assertThat(parts.variety()).isZero();
            assertThat(parts.depth()).isEqualTo(6);
            assertThat(parts.total()).isEqualTo(16);
        }

        @Test
        void aBranchOnlyDayTakesItsDepthFromTheBranchCommits() {
            HeroRules.XpParts parts = HeroRules.dailyXp(new HeroDay(MON, 0, 5, false, false), 0, HeroState.Progress.NONE);

            assertThat(parts.depth()).isEqualTo(6);
        }

        @Test
        void theCapIsAGuardAndWelcomeComesAfterIt() {
            assertThat(HeroRules.capped(36)).isEqualTo(30);
            assertThat(HeroRules.capped(29)).isEqualTo(29);
            // the largest day the tables allow: 10 + 10 + 9 = 29; as a new user's first day at streak 30: (29 + 10) x 2
            HeroState.Progress fresh = new HeroState.Progress(7, 0, 0, null, 0, null, 0);
            assertThat(HeroRules.dailyXp(day(20, 15, 3, 1, 1), 30, HeroState.Progress.NONE).total()).isEqualTo(58);
            HeroRules.XpParts first = HeroRules.dailyXp(day(20, 15, 3, 1, 1), 30, fresh);
            assertThat(first.welcome()).isEqualTo(10);
            assertThat(first.total()).isEqualTo(78);
        }

        @Test
        void thePartsAreWhatWasPaid() {
            HeroState state = hero(5, 0, 3, 10);
            DayResult result = HeroRules.evaluateDay(state, day(3, 2, 0, 1, 0));

            assertThat(result.xpGained()).isEqualTo(21);
            assertThat(result.parts().base()).isEqualTo(10);
            assertThat(result.parts().depth()).isEqualTo(3);
            assertThat(result.parts().variety()).isEqualTo(3);
            assertThat(result.parts().multiplier30()).isEqualTo(40);
            assertThat(result.state().xp()).isEqualTo(21);
        }

        @Test
        void aBigDayCrossingThreeLevelsEmitsThreeDistinctLevelUps() {
            // level 1 needs 27 and level 2 needs 39: from (1, 26) a 58 XP day ends at (3, 18)
            HeroState state = new HeroState(1, 26, 3, 30, SUN);
            DayResult result = HeroRules.evaluateDay(state, day(20, 15, 3, 1, 1));

            assertThat(result.xpGained()).isEqualTo(58);
            assertThat(result.state().level()).isEqualTo(3);
            assertThat(result.state().xp()).isEqualTo(26 + 58 - 27 - 39);
            assertThat(result.state().peakLevel()).isEqualTo(3);
            assertThat(result.events()).extracting(HeroEvent::type).containsExactly(LEVEL_UP, LEVEL_UP);
            assertThat(result.events().get(0).ref()).isEmpty();
            assertThat(result.events().get(1).ref()).isEqualTo("to:3");
            assertThat(result.events().get(1).details()).isEqualTo(Map.of("from", 2, "to", 3));
        }

        @Test
        void aRestDayWithNoActivityGivesNoXp() {
            DayResult result = HeroRules.evaluateDay(hero(2, 10, 3, 6), rest(MON, 0));

            assertThat(result.xpGained()).isZero();
            assertThat(result.parts()).isNull();
            assertThat(result.state().streak()).isEqualTo(6);
        }
    }

    @Nested
    class ActiveDay {

        @Test
        void givesTheDailyXpAndExtendsTheStreak() {
            DayResult result = HeroRules.evaluateDay(hero(2, 20, 2, 4), active(MON)); // 10 x 34/30 = 11

            assertThat(plain(result.state())).isEqualTo(new HeroState(2, 31, 2, 5, MON));
            assertThat(result.xpGained()).isEqualTo(11);
            assertThat(result.events()).isEmpty();
        }

        @Test
        void branchCommitsAloneCountAsActive() {
            DayResult result = HeroRules.evaluateDay(hero(1, 0, 3, 0), new HeroDay(MON, 0, 1, false, false));

            assertThat(result.xpGained()).isEqualTo(10);
            assertThat(result.state().streak()).isEqualTo(1);
        }

        @Test
        void everyThirdDayInARowWinsAHeartBack() {
            DayResult result = HeroRules.evaluateDay(hero(3, 0, 1, 2), active(MON));

            assertThat(result.state().lives()).isEqualTo(2);
            assertThat(result.state().streak()).isEqualTo(3);
            assertThat(result.events()).containsExactly(
                    new HeroEvent(LIFE_GAINED, MON, Map.of("lives", 2, "streak", 3)));
        }

        @Test
        void sixthDayWinsAnotherHeart() {
            assertThat(types(HeroRules.evaluateDay(hero(3, 0, 1, 5), active(MON)))).containsExactly(LIFE_GAINED);
        }

        @Test
        void daysBetweenTheThirdsWinNothing() {
            assertThat(HeroRules.evaluateDay(hero(3, 0, 1, 3), active(MON)).state().lives()).isEqualTo(1);
            assertThat(HeroRules.evaluateDay(hero(3, 0, 1, 4), active(MON)).state().lives()).isEqualTo(1);
        }

        @Test
        void atThreeHeartsTheThirdDayWinsNothingAndSaysNothing() {
            DayResult result = HeroRules.evaluateDay(hero(3, 0, 3, 2), active(MON));

            assertThat(result.state().lives()).isEqualTo(HeroRules.MAX_LIVES);
            assertThat(result.state().streak()).isEqualTo(3);
            assertThat(result.events()).isEmpty();
        }

        @Test
        void reachingTheThresholdLevelsUpAndCarriesTheRest() {
            // level 2 needs 39 XP: 35 + 10 = 45 → level 3 with 6
            DayResult result = HeroRules.evaluateDay(hero(2, 35, 3, 0), active(MON));

            assertThat(result.state().level()).isEqualTo(3);
            assertThat(result.state().xp()).isEqualTo(6);
            assertThat(result.events()).containsExactly(new HeroEvent(LEVEL_UP, MON, Map.of("from", 2, "to", 3)));
        }

        @Test
        void exactlyTheThresholdLevelsUpWithZeroLeft() {
            DayResult result = HeroRules.evaluateDay(hero(1, 17, 3, 0), active(MON));

            assertThat(result.state().level()).isEqualTo(2);
            assertThat(result.state().xp()).isZero();
        }

        @Test
        void levelUpAndHeartOnTheSameDay() {
            DayResult result = HeroRules.evaluateDay(hero(1, 25, 2, 2), active(MON));

            assertThat(types(result)).containsExactly(LEVEL_UP, LIFE_GAINED);
            assertThat(plain(result.state())).isEqualTo(new HeroState(2, 8, 3, 3, MON));
        }

        @Test
        void levelsHaveNoCap() {
            int level = 1_000;
            DayResult result = HeroRules.evaluateDay(hero(level, HeroRules.xpForNext(level) - 10, 3, 0), active(MON));

            assertThat(result.state().level()).isEqualTo(level + 1);
        }
    }

    @Nested
    class RestDay {

        @Test
        void withoutActivityRestsAndPausesTheStreak() {
            DayResult result = HeroRules.evaluateDay(hero(2, 20, 2, 4), rest(MON, 0));

            assertThat(plain(result.state())).isEqualTo(new HeroState(2, 20, 2, 4, MON));
            assertThat(result.xpGained()).isZero();
            assertThat(result.events()).containsExactly(new HeroEvent(RESTED, MON, Map.of()));
        }

        @Test
        void withActivityCountsAsActive() {
            DayResult result = HeroRules.evaluateDay(hero(2, 20, 2, 2), rest(MON, 3));

            assertThat(plain(result.state())).isEqualTo(new HeroState(2, 33, 3, 3, MON)); // 13 x 32/30
            assertThat(types(result)).containsExactly(LIFE_GAINED);
        }

        @Test
        void aRestInTheMiddleDoesntBreakTheRunToTheNextHeart() {
            // active, active, rest, active: the 3rd active day wins the heart
            HeroState state = hero(2, 0, 2, 0);
            CatchUp run = HeroRules.evaluateDays(state, List.of(
                    active(MON), active(MON.plusDays(1)), rest(MON.plusDays(2), 0), active(MON.plusDays(3))));

            assertThat(run.state().streak()).isEqualTo(3);
            assertThat(run.state().lives()).isEqualTo(3);
            assertThat(run.events()).extracting(HeroEvent::type).containsExactly(RESTED, LIFE_GAINED);
        }

        @Test
        void twoRestDaysInARowBothRest() {
            CatchUp run = HeroRules.evaluateDays(hero(1, 0, 1, 1), List.of(rest(MON, 0), rest(MON.plusDays(1), 0)));

            assertThat(run.state().lives()).isEqualTo(1);
            assertThat(run.state().streak()).isEqualTo(1);
            assertThat(run.events()).extracting(HeroEvent::type).containsExactly(RESTED, RESTED);
        }
    }

    @Nested
    class MissedDay {

        @Test
        void costsAHeartAndBreaksTheStreak() {
            DayResult result = HeroRules.evaluateDay(hero(4, 40, 3, 8), inactive(MON));

            assertThat(plain(result.state())).isEqualTo(new HeroState(4, 40, 2, 0, MON));
            assertThat(result.xpGained()).isZero();
            assertThat(result.events()).containsExactly(
                    new HeroEvent(LIFE_LOST, MON, Map.of("lives", 2, "reason", "NO_ACTIVITY")));
        }

        @Test
        void lastHeartLostDropsALevelAndRefillsTheHearts() {
            DayResult result = HeroRules.evaluateDay(hero(5, 60, 1, 0), inactive(MON));

            assertThat(plain(result.state())).isEqualTo(new HeroState(4, 5, 0, 3, 0, MON)); // XP back to the start of level 4
            assertThat(result.events()).containsExactly(
                    new HeroEvent(LIFE_LOST, MON, Map.of("lives", 0, "reason", "NO_ACTIVITY")),
                    new HeroEvent(LEVEL_DOWN, MON, Map.of("from", 5, "to", 4)));
        }

        @Test
        void lastHeartLostAtLevelOneFaintsInstead() {
            DayResult result = HeroRules.evaluateDay(hero(1, 20, 1, 0), inactive(MON));

            assertThat(plain(result.state())).isEqualTo(new HeroState(1, 0, 3, 0, MON));
            assertThat(result.events()).containsExactly(
                    new HeroEvent(LIFE_LOST, MON, Map.of("lives", 0, "reason", "NO_ACTIVITY")),
                    new HeroEvent(FAINTED, MON, Map.of()));
        }

        @Test
        void afterAMissTheNextHeartNeedsThreeNewDays() {
            CatchUp run = HeroRules.evaluateDays(hero(2, 0, 3, 2), List.of(
                    inactive(MON), active(MON.plusDays(1)), active(MON.plusDays(2)), active(MON.plusDays(3))));

            assertThat(run.state().lives()).isEqualTo(3);
            assertThat(run.events()).extracting(HeroEvent::type).containsExactly(LIFE_LOST, LIFE_GAINED);
            assertThat(run.events().get(1).onDate()).isEqualTo(MON.plusDays(3));
        }
    }

    @Nested
    class SignUpDay {

        @Test
        void withoutActivityCostsNothing() {
            DayResult result = HeroRules.evaluateDay(hero(1, 0, 3, 0), new HeroDay(MON, 0, 0, false, true));

            assertThat(plain(result.state())).isEqualTo(new HeroState(1, 0, 3, 0, MON));
            assertThat(result.events()).isEmpty();
        }

        @Test
        void withActivityCountsAsActive() {
            DayResult result = HeroRules.evaluateDay(hero(1, 0, 3, 0), new HeroDay(MON, 2, 0, false, true));

            assertThat(result.xpGained()).isEqualTo(13); // 2 contributions: depth +3
            assertThat(result.state().streak()).isEqualTo(1);
        }
    }

    @Nested
    class Order {

        @Test
        void anAlreadyEvaluatedDayChangesNothing() {
            HeroState settled = new HeroState(2, 20, 2, 4, MON);

            DayResult again = HeroRules.evaluateDay(settled, inactive(MON));
            DayResult older = HeroRules.evaluateDay(settled, inactive(SUN));

            assertThat(again.state()).isEqualTo(settled);
            assertThat(again.events()).isEmpty();
            assertThat(older.state()).isEqualTo(settled);
        }

        @Test
        void skippingADayIsRefused() {
            assertThatThrownBy(() -> HeroRules.evaluateDay(hero(1, 0, 3, 0), active(MON.plusDays(1))))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("2026-10-12");
        }

        @Test
        void catchUpAppliesMissedDaysInOrderAndKeepsEachDaysResult() {
            CatchUp run = HeroRules.evaluateDays(hero(1, 0, 3, 0), List.of(
                    active(MON), inactive(MON.plusDays(1)), inactive(MON.plusDays(2)), active(MON.plusDays(3))));

            assertThat(plain(run.state())).isEqualTo(new HeroState(1, 20, 1, 1, MON.plusDays(3)));
            assertThat(run.days()).extracting(DayResult::xpGained).containsExactly(10, 0, 0, 10);
            assertThat(run.days()).extracting(day -> day.state().streak()).containsExactly(1, 0, 0, 1);
            assertThat(run.events()).extracting(HeroEvent::onDate)
                    .containsExactly(MON.plusDays(1), MON.plusDays(2));
        }

        @Test
        void catchUpOfAWholeWeekOffFaintsAndKeepsGoing() {
            List<HeroDay> week = new ArrayList<>();
            for (int i = 0; i < 7; i++) {
                week.add(inactive(MON.plusDays(i)));
            }
            CatchUp run = HeroRules.evaluateDays(hero(2, 10, 3, 5), week);

            // 3 misses: level 2 → 1, hearts refill; 3 more: faint at level 1; the 7th: 2 hearts left
            assertThat(run.events()).extracting(HeroEvent::type).containsExactly(
                    LIFE_LOST, LIFE_LOST, LIFE_LOST, LEVEL_DOWN,
                    LIFE_LOST, LIFE_LOST, LIFE_LOST, FAINTED,
                    LIFE_LOST);
            assertThat(plain(run.state())).isEqualTo(new HeroState(1, 2, 0, 2, 0, MON.plusDays(6)));
        }

        @Test
        void catchUpRunTwiceIsHarmless() {
            List<HeroDay> days = List.of(active(MON), inactive(MON.plusDays(1)));
            CatchUp first = HeroRules.evaluateDays(hero(1, 0, 3, 0), days);

            CatchUp second = HeroRules.evaluateDays(first.state(), days);

            assertThat(second.state()).isEqualTo(first.state());
            assertThat(second.events()).isEmpty();
            assertThat(second.days()).isEmpty();
        }

        @Test
        void catchUpCrossesMonthAndYearBoundaries() {
            LocalDate dec30 = LocalDate.of(2026, 12, 30);
            HeroState state = new HeroState(1, 0, 3, 0, dec30.minusDays(1));

            CatchUp run = HeroRules.evaluateDays(state, List.of(
                    active(dec30), active(dec30.plusDays(1)), active(LocalDate.of(2027, 1, 1))));

            assertThat(run.state().lastEvaluatedOn()).isEqualTo(LocalDate.of(2027, 1, 1));
            assertThat(run.state().streak()).isEqualTo(3);
        }

        @Test
        void catchUpWithAGapIsRefused() {
            assertThatThrownBy(() -> HeroRules.evaluateDays(hero(1, 0, 3, 0), List.of(active(MON), active(MON.plusDays(2)))))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class Levels {

        @Test
        void levelNCosts15Plus12N() {
            assertThat(HeroRules.xpForNext(1)).isEqualTo(27);
            assertThat(HeroRules.xpForNext(2)).isEqualTo(39);
            assertThat(HeroRules.xpForNext(7)).isEqualTo(99);
            assertThat(HeroRules.xpForNext(50)).isEqualTo(615);
        }

        @Test
        void theCumulativeXpToReachALevelMatchesTheTable() {
            Map<Integer, Integer> table = Map.of(2, 27, 3, 66, 5, 180, 10, 675, 15, 1470, 20, 2565, 30, 5655, 50, 15435);
            int total = 0;
            for (int level = 1; level < 50; level++) {
                total += HeroRules.xpForNext(level);
                Integer expected = table.get(level + 1);
                if (expected != null) {
                    assertThat(total).as("XP to reach level %d", level + 1).isEqualTo(expected);
                }
            }
        }

        @Test
        void theShortConstructorsStartWithNoCountersAndNegativeCountersAreRefused() {
            assertThat(new HeroState(2, 5, 3, 0, MON).progress()).isEqualTo(HeroState.Progress.NONE);
            assertThat(new HeroState(2, 3, 5, 3, 0, MON).progress()).isEqualTo(HeroState.Progress.NONE);
            assertThatThrownBy(() -> new HeroState.Progress(0, 0, -1, null, 0, null, 0))
                    .isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(2, 2, 5, 3, 0, MON, null)).isInstanceOf(NullPointerException.class);
        }

        @Test
        void stateRejectsImpossibleValues() {
            assertThatThrownBy(() -> new HeroState(0, 0, 3, 0, MON)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(1, 50, 3, 0, MON)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(1, -1, 3, 0, MON)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(1, 0, 0, 0, MON)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(1, 0, 4, 0, MON)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(1, 0, 3, -1, MON)).isInstanceOf(IllegalArgumentException.class);
            assertThatThrownBy(() -> new HeroState(1, 0, 3, 0, null)).isInstanceOf(NullPointerException.class);
        }
    }

    @Nested
    class FirstLogin {

        private final LocalDate yesterday = LocalDate.of(2026, 10, 15);

        @Test
        void seedsTenXpPerActiveDayWithFullHeartsAndNoEvents() {
            // 12 active days = 120 XP: levels 1-3 take 27 + 39 + 51, 3 of level 4 left
            List<LocalDate> active = new ArrayList<>();
            for (int i = 0; i < 12; i++) {
                active.add(yesterday.minusDays(2L * i + 5)); // spread out: no trailing streak
            }

            HeroState seeded = HeroRules.seed(active, yesterday);

            assertThat(plain(seeded)).isEqualTo(new HeroState(4, 3, 3, 0, yesterday)); // 120 XP: 27 + 39 + 51 = 117 spent
        }

        @Test
        void threeActiveDaysSeedThirtyXpWhichIsLevelTwoWithThreeLeft() {
            List<LocalDate> active = List.of(yesterday.minusDays(20), yesterday.minusDays(10), yesterday.minusDays(5));

            // 30 XP flat: level 1 costs 27
            HeroState seeded = HeroRules.seed(active, yesterday);

            assertThat(seeded.level()).isEqualTo(2);
            assertThat(seeded.xp()).isEqualTo(3);
        }

        @Test
        void onlyTheLastNinetyDaysCount() {
            List<LocalDate> active = List.of(
                    yesterday.minusDays(HeroRules.SEED_DAYS - 1), // day 90: counted
                    yesterday.minusDays(HeroRules.SEED_DAYS),     // day 91: not
                    yesterday.plusDays(1));                       // after the seed window: not

            assertThat(HeroRules.seed(active, yesterday).xp()).isEqualTo(10);
        }

        @Test
        void aFullNinetyDaysSeedsLevelEleven() {
            List<LocalDate> active = new ArrayList<>();
            for (int i = 0; i < HeroRules.SEED_DAYS; i++) {
                active.add(yesterday.minusDays(i));
            }
            // 900 XP: levels 1-10 take 810, 90 of level 11's 147 left
            HeroState seeded = HeroRules.seed(active, yesterday);

            assertThat(seeded.level()).isEqualTo(11);
            assertThat(seeded.xp()).isEqualTo(90);
            assertThat(seeded.streak()).isEqualTo(HeroRules.SEED_DAYS);
        }

        @Test
        void theStreakIsTheRunEndingYesterday() {
            List<LocalDate> active = List.of(yesterday, yesterday.minusDays(1), yesterday.minusDays(3));

            assertThat(HeroRules.seed(active, yesterday).streak()).isEqualTo(2);
            assertThat(HeroRules.seed(List.of(yesterday.minusDays(1)), yesterday).streak()).isZero();
        }

        @Test
        void duplicatesCountOnce() {
            assertThat(HeroRules.seed(List.of(yesterday, yesterday), yesterday).xp()).isEqualTo(10);
        }

        @Test
        void aNewAccountStartsAtLevelOne() {
            assertThat(plain(HeroRules.seed(List.of(), yesterday))).isEqualTo(new HeroState(1, 0, 3, 0, yesterday));
        }
    }

    @Nested
    class PeakLevel {

        @Test
        void aLevelUpRaisesThePeak() {
            DayResult result = HeroRules.evaluateDay(hero(2, 35, 2, 4), active(MON));

            assertThat(result.state().level()).isEqualTo(3);
            assertThat(result.state().peakLevel()).isEqualTo(3);
        }

        @Test
        void aLevelDownKeepsThePeakAndALaterLevelUpBelowItDoesNotChangeIt() {
            HeroState atPeak = new HeroState(12, 12, 0, 1, 0, SUN);
            DayResult down = HeroRules.evaluateDay(atPeak, inactive(MON));

            assertThat(types(down)).contains(LEVEL_DOWN);
            assertThat(down.state().level()).isEqualTo(11);
            assertThat(down.state().peakLevel()).isEqualTo(12);

            HeroState nearLevelUp = new HeroState(11, 12, HeroRules.xpForNext(11) - 10, 3, 0, MON);
            DayResult up = HeroRules.evaluateDay(nearLevelUp, active(MON.plusDays(1)));

            assertThat(up.state().level()).isEqualTo(12);
            assertThat(up.state().peakLevel()).isEqualTo(12);
        }

        @Test
        void climbingPastThePreviousPeakRaisesIt() {
            HeroState nearLevelUp = new HeroState(12, 12, HeroRules.xpForNext(12) - 10, 3, 0, SUN);
            DayResult up = HeroRules.evaluateDay(nearLevelUp, active(MON));

            assertThat(up.state().level()).isEqualTo(13);
            assertThat(up.state().peakLevel()).isEqualTo(13);
        }

        @Test
        void aFaintAtLevelOneKeepsThePeak() {
            HeroState state = new HeroState(1, 4, 0, 1, 0, SUN);
            DayResult result = HeroRules.evaluateDay(state, inactive(MON));

            assertThat(result.state().level()).isEqualTo(1);
            assertThat(result.state().peakLevel()).isEqualTo(4);
        }

        @Test
        void thePeakCanNotBeBelowTheLevel() {
            assertThatThrownBy(() -> new HeroState(5, 4, 0, 3, 0, MON)).isInstanceOf(IllegalArgumentException.class);
        }

        @Test
        void theFiveArgumentConstructorStartsAtThePeakOfTheLevel() {
            assertThat(new HeroState(5, 0, 3, 0, MON).peakLevel()).isEqualTo(5);
        }

        @Test
        void aSeededHeroHasPeakEqualToLevel() {
            LocalDate yesterday = LocalDate.of(2026, 10, 15);
            List<LocalDate> active = new ArrayList<>();
            for (int i = 0; i < 20; i++) {
                active.add(yesterday.minusDays(i));
            }
            HeroState seeded = HeroRules.seed(active, yesterday);

            assertThat(seeded.level()).isGreaterThan(1);
            assertThat(seeded.peakLevel()).isEqualTo(seeded.level());
        }
    }

    @Nested
    class AddXp {

        @Test
        void addsXpInsideTheLevel() {
            HeroRules.XpGain gain = HeroRules.addXp(hero(3, 5, 2, 4), 40, MON);

            assertThat(gain.state()).isEqualTo(new HeroState(3, 45, 2, 4, SUN));
            assertThat(gain.levelUps()).isEmpty();
        }

        @Test
        void crossesALevelAndKeepsTheRemainder() {
            HeroRules.XpGain gain = HeroRules.addXp(hero(1, 10, 3, 0), 20, MON);

            assertThat(gain.state().level()).isEqualTo(2);
            assertThat(gain.state().xp()).isEqualTo(3);
            assertThat(gain.state().peakLevel()).isEqualTo(2);
            assertThat(gain.levelUps()).containsExactly(
                    new HeroEvent(LEVEL_UP, MON, Map.of("from", 1, "to", 2)));
        }

        @Test
        void crossesSeveralLevelsInOrder() {
            // levels 1, 2 and 3 need 27, 39 and 51: 140 XP from (1, 10) ends at (4, 33)
            HeroRules.XpGain gain = HeroRules.addXp(hero(1, 10, 3, 0), 140, MON);

            assertThat(gain.state().level()).isEqualTo(4);
            assertThat(gain.state().xp()).isEqualTo(33);
            assertThat(gain.levelUps()).extracting(e -> e.details().get("to")).containsExactly(2, 3, 4);
        }

        @Test
        void aBoostBelowThePeakDoesNotLowerIt() {
            HeroState dropped = new HeroState(11, 12, 0, 3, 0, SUN);
            HeroRules.XpGain gain = HeroRules.addXp(dropped, 10, MON);

            assertThat(gain.state().peakLevel()).isEqualTo(12);
        }

        @Test
        void refusesNegativeXp() {
            assertThatThrownBy(() -> HeroRules.addXp(hero(1, 0, 3, 0), -1, MON)).isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Nested
    class Welcome {

        private HeroState.Progress welcome(int left) {
            return new HeroState.Progress(left, 0, 0, null, 0, null, 0);
        }

        @Test
        void addsTenBeforeTheMultiplierAndCountsDown() {
            HeroState state = new HeroState(5, 5, 0, 3, 0, SUN, welcome(7));

            DayResult first = HeroRules.evaluateDay(state, active(MON));

            assertThat(first.parts().welcome()).isEqualTo(10);
            assertThat(first.xpGained()).isEqualTo(20);
            assertThat(first.state().progress().welcomeLeft()).isEqualTo(6);
        }

        @Test
        void isMultipliedByTheStreak() {
            HeroState state = new HeroState(5, 5, 0, 3, 30, SUN, welcome(3));

            assertThat(HeroRules.evaluateDay(state, active(MON)).xpGained()).isEqualTo(40); // (10 + 10) x 2.0
        }

        @Test
        void paysOnTheFirstSevenActiveDaysOnly() {
            HeroState state = new HeroState(9, 9, 0, 3, 0, SUN, welcome(7));
            List<HeroDay> days = new ArrayList<>();
            for (int i = 0; i < 8; i++) {
                days.add(active(MON.plusDays(i)));
            }

            CatchUp run = HeroRules.evaluateDays(state, days);

            assertThat(run.days().subList(0, 7)).allSatisfy(d -> assertThat(d.parts().welcome()).isEqualTo(10));
            assertThat(run.days().get(7).parts().welcome()).isZero();
            assertThat(run.state().progress().welcomeLeft()).isZero();
        }

        @Test
        void aRestDayWithNoActivityDoesNotUseOne() {
            HeroState state = new HeroState(5, 5, 0, 3, 4, SUN, welcome(5));

            DayResult result = HeroRules.evaluateDay(state, rest(MON, 0));

            assertThat(result.xpGained()).isZero();
            assertThat(result.state().progress().welcomeLeft()).isEqualTo(5);
            assertThat(result.state().streak()).isEqualTo(4);
        }
    }

    @Nested
    class Comeback {

        @Test
        void afterThreeMissedDaysTheNextThreeActiveDaysGetAtLeastOneAndAHalf() {
            HeroState state = hero(5, 0, 3, 0);
            CatchUp run = HeroRules.evaluateDays(state, List.of(inactive(MON), inactive(MON.plusDays(1)),
                    inactive(MON.plusDays(2)), active(MON.plusDays(3)), active(MON.plusDays(4)),
                    active(MON.plusDays(5)), active(MON.plusDays(6))));

            // lives hit 0 on the third miss: level 4, hearts back to 3; then 15, 15, 15 and an ordinary 11
            assertThat(run.days().subList(3, 7)).extracting(DayResult::xpGained).containsExactly(15, 15, 15, 11);
            assertThat(run.days().get(3).parts().comeback()).isTrue();
            assertThat(run.days().get(6).parts().comeback()).isFalse();
            assertThat(run.state().progress().comebackLeft()).isZero();
        }

        @Test
        void twoMissedDaysAreNotEnough() {
            CatchUp run = HeroRules.evaluateDays(hero(5, 0, 3, 0), List.of(inactive(MON), inactive(MON.plusDays(1)),
                    active(MON.plusDays(2))));

            assertThat(run.days().get(2).xpGained()).isEqualTo(10);
            assertThat(run.days().get(2).parts().comeback()).isFalse();
        }

        @Test
        void restDaysInBetweenNeitherCountAsMissedNorBreakTheRun() {
            CatchUp run = HeroRules.evaluateDays(hero(5, 0, 3, 0), List.of(inactive(MON), inactive(MON.plusDays(1)),
                    rest(MON.plusDays(2), 0), inactive(MON.plusDays(3)), active(MON.plusDays(4))));

            assertThat(run.days().get(4).parts().comeback()).isTrue();
            assertThat(run.days().get(4).xpGained()).isEqualTo(15);
        }

        @Test
        void aHigherStreakMultiplierWins() {
            HeroState state = new HeroState(5, 5, 0, 3, 0, SUN, new HeroState.Progress(0, 3, 0, null, 0, null, 0));
            HeroState rich = new HeroState(5, 5, 0, 3, 30, SUN, new HeroState.Progress(0, 3, 0, null, 0, null, 0));

            assertThat(HeroRules.evaluateDay(state, active(MON)).xpGained()).isEqualTo(15);
            assertThat(HeroRules.evaluateDay(rich, active(MON)).xpGained()).isEqualTo(20);
        }
    }

    @Nested
    class RecurringBonuses {

        private HeroState.Progress week(int active) {
            return new HeroState.Progress(0, 0, 0, MON, active, MON.withDayOfMonth(1), 0);
        }

        @Test
        void weeklyPaysOnTheFifthActiveDayOnceWithItsEventAndLedgerKey() {
            HeroState state = new HeroState(9, 9, 0, 3, 0, SUN, HeroState.Progress.NONE);
            List<HeroDay> days = new ArrayList<>();
            for (int i = 0; i < 6; i++) {
                days.add(active(MON.plusDays(i)));
            }

            CatchUp run = HeroRules.evaluateDays(state, days);

            assertThat(run.days().get(3).bonuses()).isEmpty();
            assertThat(run.days().get(4).bonuses()).containsExactly(new HeroRules.Bonus("weekly:2026-W42", "WEEKLY", 20));
            assertThat(run.days().get(5).bonuses()).isEmpty();
            assertThat(run.days().get(4).events()).contains(new HeroEvent(XP_BONUS, MON.plusDays(4),
                    Map.of("type", "WEEKLY", "xp", 20), "weekly:2026-W42"));
        }

        @Test
        void restDaysCountTowardsTheWeek() {
            HeroState state = new HeroState(9, 9, 0, 3, 0, MON.plusDays(3), week(4));

            DayResult result = HeroRules.evaluateDay(state, rest(MON.plusDays(4), 0));

            assertThat(result.bonuses()).extracting(HeroRules.Bonus::type).containsExactly("WEEKLY");
            assertThat(result.xpGained()).isZero();
            assertThat(result.state().xp()).isEqualTo(20);
        }

        @Test
        void aNewMondayStartsANewWeekAndFourPlusOneIsNotFive() {
            HeroState state = new HeroState(9, 9, 0, 3, 3, SUN.plusDays(7), new HeroState.Progress(0, 0, 0, MON, 4, MON.withDayOfMonth(1), 4));

            DayResult monday = HeroRules.evaluateDay(state, active(MON.plusDays(7)));

            assertThat(monday.bonuses()).isEmpty();
            assertThat(monday.state().progress().weekStart()).isEqualTo(MON.plusDays(7));
            assertThat(monday.state().progress().weekActive()).isEqualTo(1);
        }

        @Test
        void monthlyPaysOnTheTwentiethActiveDayNotTheNineteenth() {
            HeroState.Progress nineteen = new HeroState.Progress(0, 0, 0, MON, 0, MON.withDayOfMonth(1), 18);
            HeroState.Progress twentieth = new HeroState.Progress(0, 0, 0, MON, 0, MON.withDayOfMonth(1), 19);

            assertThat(HeroRules.evaluateDay(new HeroState(9, 9, 0, 3, 0, SUN, nineteen), active(MON)).bonuses()).isEmpty();
            assertThat(HeroRules.evaluateDay(new HeroState(9, 9, 0, 3, 0, SUN, twentieth), active(MON)).bonuses())
                    .containsExactly(new HeroRules.Bonus("monthly:2026-10", "MONTHLY", 100));
        }

        @Test
        void aRestDayWithoutActivityIsNotAnActiveDayForTheMonth() {
            HeroState.Progress p = new HeroState.Progress(0, 0, 0, MON, 0, MON.withDayOfMonth(1), 19);

            DayResult result = HeroRules.evaluateDay(new HeroState(9, 9, 0, 3, 0, SUN, p), rest(MON, 0));

            assertThat(result.bonuses()).isEmpty();
            assertThat(result.state().progress().monthActive()).isEqualTo(19);
        }

        @Test
        void aNewMonthResetsTheMonthCounter() {
            LocalDate oct31 = LocalDate.of(2026, 10, 31);
            HeroState.Progress p = new HeroState.Progress(0, 0, 0, LocalDate.of(2026, 10, 26), 0, LocalDate.of(2026, 10, 1), 19);

            DayResult nov1 = HeroRules.evaluateDay(new HeroState(9, 9, 0, 3, 0, oct31, p), active(oct31.plusDays(1)));

            assertThat(nov1.bonuses()).isEmpty();
            assertThat(nov1.state().progress().monthStart()).isEqualTo(LocalDate.of(2026, 11, 1));
            assertThat(nov1.state().progress().monthActive()).isEqualTo(1);
        }

        @Test
        void streakMilestonesPayAtSixSevenEightAndAgainForARebuiltStreak() {
            assertThat(HeroRules.evaluateDay(hero(9, 0, 3, 5), active(MON)).bonuses()).isEmpty();
            DayResult seven = HeroRules.evaluateDay(hero(9, 0, 3, 6), active(MON));
            assertThat(seven.bonuses()).containsExactly(new HeroRules.Bonus("streak:7:2026-10-12", "STREAK_7", 25));
            assertThat(HeroRules.evaluateDay(hero(9, 0, 3, 7), active(MON)).bonuses()).isEmpty();

            // a run rebuilt weeks later pays again, under the date it was reached
            HeroState later = new HeroState(9, 9, 0, 3, 6, MON.plusDays(39), HeroState.Progress.NONE);
            assertThat(HeroRules.evaluateDay(later, active(MON.plusDays(40))).bonuses().get(0).key())
                    .isEqualTo("streak:7:2026-11-21");
        }

        @Test
        void everyMilestonePaysItsAmount() {
            Map<Integer, Integer> expected = Map.of(7, 25, 14, 50, 30, 100, 60, 200, 100, 300);
            expected.forEach((streak, xp) -> assertThat(HeroRules.evaluateDay(hero(20, 0, 3, streak - 1), active(MON)).bonuses())
                    .extracting(HeroRules.Bonus::xp).containsExactly(xp));
        }

        @Test
        void bonusesAreNotMultiplied() {
            HeroState state = new HeroState(20, 20, 0, 3, 29, MON.plusDays(3), week(4));

            DayResult result = HeroRules.evaluateDay(state, active(MON.plusDays(4)));

            assertThat(result.xpGained()).isEqualTo(19); // 10 x 59/30, the streak bonus and weekly stay flat
            assertThat(result.bonuses()).extracting(HeroRules.Bonus::xp).containsExactly(20, 100);
            assertThat(result.state().xp()).isEqualTo(19 + 20 + 100);
        }

        @Test
        void eventsComeBonusesThenLevelUpsThenLife() {
            // 26 + 19 (the day) + 20 (weekly) + 100 (the 30-day streak) = 165: three levels, 48 over
            HeroState state = new HeroState(1, 1, 26, 2, 29, MON.plusDays(3), week(4));

            DayResult result = HeroRules.evaluateDay(state, active(MON.plusDays(4)));

            assertThat(types(result)).containsExactly(XP_BONUS, XP_BONUS, LEVEL_UP, LEVEL_UP, LEVEL_UP, LIFE_GAINED);
            assertThat(result.state().level()).isEqualTo(4);
            assertThat(result.state().xp()).isEqualTo(48);
            assertThat(result.state().peakLevel()).isEqualTo(4);
            assertThat(result.events().get(2).ref()).isEmpty();
            assertThat(result.events().get(3).ref()).isEqualTo("to:3");
            assertThat(result.events().get(4).ref()).isEqualTo("to:4");
        }
    }

    @Nested
    class CatchingUp {

        @Test
        void aMonthOfDaysSettledTogetherEqualsSettledOneByOne() {
            HeroState state = new HeroState(2, 2, 5, 3, 5, MON.minusDays(1),
                    new HeroState.Progress(7, 0, 0, null, 0, null, 0));
            List<HeroDay> days = new ArrayList<>();
            for (int i = 0; i < 40; i++) {
                LocalDate date = MON.plusDays(i);
                days.add(switch (i % 9) {
                    case 3, 4, 5 -> inactive(date);
                    case 6 -> rest(date, 0);
                    case 7 -> rest(date, 2);
                    default -> new HeroDay(date, 1 + i % 4, 0, false, false,
                            new ContributionKinds(1 + i % 3, i % 2, i % 3 == 0 ? 1 : 0, 0));
                });
            }

            CatchUp together = HeroRules.evaluateDays(state, days);

            HeroState one = state;
            List<HeroEvent> events = new ArrayList<>();
            List<HeroRules.Bonus> bonuses = new ArrayList<>();
            for (HeroDay day : days) {
                DayResult result = HeroRules.evaluateDay(one, day);
                one = result.state();
                events.addAll(result.events());
                bonuses.addAll(result.bonuses());
            }
            assertThat(together.state()).isEqualTo(one);
            assertThat(together.events()).isEqualTo(events);
            assertThat(together.days().stream().flatMap(d -> d.bonuses().stream()).toList()).isEqualTo(bonuses);
            assertThat(bonuses).isNotEmpty(); // the month has a weekly bonus at least
        }
    }

    @Nested
    class SeedProgress {

        private final LocalDate wed = LocalDate.of(2026, 10, 14); // the week starts Monday 12 Oct, the month 1 Oct

        @Test
        void aNewUserHasAllSevenWelcomeDaysAndAVeteranNone() {
            assertThat(HeroRules.seed(List.of(), wed).progress().welcomeLeft()).isEqualTo(7);
            assertThat(HeroRules.seed(List.of(wed, wed.minusDays(5), wed.minusDays(9)), wed).progress().welcomeLeft()).isEqualTo(4);
            List<LocalDate> ninety = new ArrayList<>();
            for (int i = 0; i < 90; i++) {
                ninety.add(wed.minusDays(i));
            }
            assertThat(HeroRules.seed(ninety, wed).progress().welcomeLeft()).isZero();
        }

        @Test
        void theWeekAndMonthCountersCoverTheSeededDays() {
            HeroState.Progress p = HeroRules.seed(List.of(wed, wed.minusDays(1), wed.minusDays(3), wed.minusDays(20)), wed).progress();

            assertThat(p.weekStart()).isEqualTo(LocalDate.of(2026, 10, 12));
            assertThat(p.weekActive()).isEqualTo(2);
            assertThat(p.monthStart()).isEqualTo(LocalDate.of(2026, 10, 1));
            assertThat(p.monthActive()).isEqualTo(3); // Oct 14, 13 and 11; the 20th back is September
            assertThat(p.comebackLeft()).isZero();
            assertThat(p.missedRun()).isZero();
        }
    }

    @Nested
    class KindsAreCarriedNotScoredYet {

        @Test
        void moreKindsPayMoreThanAPlainDay() {
            HeroDay plain = new HeroDay(MON, 1, 0, false, false);
            HeroDay rich = new HeroDay(MON, 1, 0, false, false,
                    new com.tushar27x.insightshub.github.model.ContributionKinds(3, 2, 1, 1));

            assertThat(HeroRules.evaluateDay(hero(2, 20, 2, 4), plain).xpGained()).isEqualTo(11);
            assertThat(HeroRules.evaluateDay(hero(2, 20, 2, 4), rich).xpGained()).isEqualTo(21); // (10 + 9) x 34/30 = 21.5, rounded down
        }
    }
}
