package com.tushar27x.insightshub.it;

import com.tushar27x.insightshub.github.model.ContributionKinds;
import com.tushar27x.insightshub.github.model.GitHubUser.ContributionDay;
import com.tushar27x.insightshub.repository.DailyContributionsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** B1's and B3's upserts against a real Postgres: what the mocked unit tests can't show (backend's B1 FYI). */
@IntegrationTest
class DailyContributionsRepositoryIT {

    static final long USER = 9_000_001L; // block 9_000_0xx, see IntegrationTest
    static final LocalDate MON = LocalDate.of(2026, 10, 12);
    static final LocalDate TUE = MON.plusDays(1);

    @Autowired
    DailyContributionsRepository repository;

    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void freshUser() {
        jdbc.update("DELETE FROM v2.users WHERE github_id = ?", USER);
        jdbc.update("INSERT INTO v2.users (github_id, login) VALUES (?, 'it-user')", USER);
    }

    @Test
    void kindCountsAreStoredReadBackAndOverwritten() {
        repository.upsertKindCounts(USER, Map.of(MON, new ContributionKinds(1, 0, 1, 0)));
        assertThat(repository.findCounts(USER, MON, TUE).get(MON).kinds()).isEqualTo(new ContributionKinds(1, 0, 1, 0));

        repository.upsertKindCounts(USER, Map.of(MON, new ContributionKinds(3, 1, 0, 0)));
        assertThat(repository.findCounts(USER, MON, TUE).get(MON).kinds()).isEqualTo(new ContributionKinds(3, 1, 0, 0));
        assertThat(rows()).isEqualTo(1);
    }

    @Test
    void theCalendarAndBranchUpsertsDoNotZeroTheKinds() {
        repository.upsertKindCounts(USER, Map.of(MON, new ContributionKinds(1, 0, 1, 0)));

        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 2)));
        repository.upsertBranchCounts(USER, Map.of(MON, 4));

        DailyContributionsRepository.DayCounts day = repository.findCounts(USER, MON, MON).get(MON);
        assertThat(day.calendarCount()).isEqualTo(2);
        assertThat(day.branchCommitCount()).isEqualTo(4);
        assertThat(day.kinds()).isEqualTo(new ContributionKinds(1, 0, 1, 0));
    }

    @Test
    void theKindUpsertLeavesTheCalendarAndBranchCountsAlone() {
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 2)));
        repository.upsertBranchCounts(USER, Map.of(MON, 4));

        repository.upsertKindCounts(USER, Map.of(MON, new ContributionKinds(0, 0, 0, 1)));

        assertThat(calendarCount(MON)).isEqualTo(2);
        assertThat(branchCount(MON)).isEqualTo(4);
    }

    @Test
    void aDayWithoutKindsReadsAsUnknownZeros() {
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 2)));

        assertThat(repository.findCounts(USER, MON, MON).get(MON).kinds()).isEqualTo(ContributionKinds.NONE);
    }

    @Test
    void upsertTwiceKeepsOneRowPerDayWithTheLatestCount() {
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 2), new ContributionDay(TUE, 0)));
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 5), new ContributionDay(TUE, 0)));

        assertThat(rows()).isEqualTo(2);
        assertThat(calendarCount(MON)).isEqualTo(5);
        assertThat(repository.latestDate(USER)).contains(TUE);
    }

    @Test
    void upsertLeavesTheBranchScanCountAlone() {
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 0)));
        jdbc.update("UPDATE v2.daily_contributions SET branch_commit_count = 3 WHERE user_id = ? AND date = ?", USER, MON);

        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 1)));

        assertThat(branchCount(MON)).isEqualTo(3);
        assertThat(calendarCount(MON)).isEqualTo(1);
    }

    @Test
    void branchUpsertAddsADayTheCalendarDoesntHaveYet() { // B3: today, before GitHub's calendar shows it
        repository.upsertBranchCounts(USER, Map.of(TUE, 2));

        assertThat(branchCount(TUE)).isEqualTo(2);
        assertThat(calendarCount(TUE)).isZero();
    }

    @Test
    void branchUpsertNeverLowersTheCountAndLeavesTheCalendarAlone() { // B3
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 0)));
        repository.upsertBranchCounts(USER, Map.of(MON, 3));

        repository.upsertBranchCounts(USER, Map.of(MON, 1)); // e.g. the branch was deleted after a squash merge
        assertThat(branchCount(MON)).isEqualTo(3);

        repository.upsertBranchCounts(USER, Map.of(MON, 5));
        assertThat(branchCount(MON)).isEqualTo(5);
        assertThat(calendarCount(MON)).isZero();
        assertThat(rows()).isEqualTo(1);
    }

    @Test
    void aResyncsBranchUpsertReplacesTheCountUpAndDownAndLeavesTheCalendarAlone() { // B11
        repository.upsertCalendarCounts(USER, List.of(new ContributionDay(MON, 2)));
        repository.upsertBranchCounts(USER, Map.of(MON, 5));

        repository.replaceBranchCounts(USER, Map.of(MON, 1, TUE, 3)); // private branches are gone: 5 becomes 1

        assertThat(branchCount(MON)).isEqualTo(1);
        assertThat(branchCount(TUE)).isEqualTo(3);
        assertThat(calendarCount(MON)).isEqualTo(2);
    }

    @Test
    void clearingZeroesTheBranchCountsOfThatUserOnly() { // B11
        repository.upsertBranchCounts(USER, Map.of(MON, 5, TUE, 2));
        jdbc.update("DELETE FROM v2.users WHERE github_id = ?", USER + 1);
        jdbc.update("INSERT INTO v2.users (github_id, login) VALUES (?, 'it-other')", USER + 1);
        jdbc.update("INSERT INTO v2.daily_contributions (user_id, date, branch_commit_count) VALUES (?, ?, 7)",
                USER + 1, MON);

        assertThat(repository.clearBranchCounts(USER)).isEqualTo(2);

        assertThat(branchCount(MON)).isZero();
        assertThat(branchCount(TUE)).isZero();
        assertThat(jdbc.queryForObject("SELECT branch_commit_count FROM v2.daily_contributions WHERE user_id = ?",
                Integer.class, USER + 1)).isEqualTo(7);
    }

    @Test
    void latestDateIsEmptyBeforeTheFirstSync() {
        assertThat(repository.latestDate(USER)).isEmpty();
    }

    private int rows() {
        return jdbc.queryForObject("SELECT count(*) FROM v2.daily_contributions WHERE user_id = ?", Integer.class, USER);
    }

    private int calendarCount(LocalDate date) {
        return jdbc.queryForObject(
                "SELECT calendar_count FROM v2.daily_contributions WHERE user_id = ? AND date = ?",
                Integer.class, USER, date);
    }

    private int branchCount(LocalDate date) {
        return jdbc.queryForObject(
                "SELECT branch_commit_count FROM v2.daily_contributions WHERE user_id = ? AND date = ?",
                Integer.class, USER, date);
    }
}
