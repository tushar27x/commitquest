package com.tushar27x.insightshub.sync;

import com.tushar27x.insightshub.github.model.ContributionKinds;
import com.tushar27x.insightshub.github.model.GitHubUser.ContributionDay;
import com.tushar27x.insightshub.repository.DailyContributionsRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Writes the contribution calendar and the branch scan into {@code daily_contributions}. A separate bean for the same
 * reason as {@link InsightsWriter}: {@code @Transactional} only applies through the Spring proxy.
 */
@Component
public class ActivityWriter {

    /**
     * Days before the latest stored one that are written again. GitHub can still change a recent
     * day: commits are counted on their author date once they reach the default branch, which can
     * be days later, and its data can lag. A week covers that; older days are taken as final.
     */
    static final int OVERLAP_DAYS = 7;

    private final DailyContributionsRepository repository;

    public ActivityWriter(DailyContributionsRepository repository) {
        this.repository = repository;
    }

    /**
     * Upserts {@code calendar_count} from the calendar. The first sync backfills every day GitHub
     * returned (a year); later syncs only rewrite the days from the overlap window onwards, which
     * also fills any gap since the last sync.
     *
     * @param days the calendar, sorted by date ({@code InsightsEngine.sortedDays})
     * @return how many days were written
     */
    @Transactional
    public int writeCalendar(long userId, List<ContributionDay> days) {
        List<ContributionDay> window = recentWindow(days, repository.latestDate(userId));
        repository.upsertCalendarCounts(userId, window);
        return window.size();
    }

    /** B11, a full resync: every day GitHub returned is written again, not only the overlap window. */
    @Transactional
    public int writeCalendarInFull(long userId, List<ContributionDay> days) {
        repository.upsertCalendarCounts(userId, days);
        return days.size();
    }

    /** Raises {@code branch_commit_count} for the days the branch scan checked. */
    @Transactional
    public void writeBranchCounts(long userId, Map<LocalDate, Integer> counts) {
        repository.upsertBranchCounts(userId, counts);
    }

    /** Sets the contribution kinds of the days the kind scan checked (a day whose call failed is not in the map). */
    @Transactional
    public void writeKindCounts(long userId, Map<LocalDate, ContributionKinds> kinds) {
        repository.upsertKindCounts(userId, kinds);
    }

    /**
     * B11, a full resync: the scan replaces the stored counts instead of only raising them. With
     * {@code clearOthers} (private access is off now) every other stored count goes to 0 first, so no count that
     * private branches added survives. The calendar already holds what the days' commits add up to.
     */
    @Transactional
    public void replaceBranchCounts(long userId, Map<LocalDate, Integer> counts, boolean clearOthers) {
        if (clearOthers) {
            repository.clearBranchCounts(userId);
        }
        repository.replaceBranchCounts(userId, counts);
    }

    static List<ContributionDay> recentWindow(List<ContributionDay> days, Optional<LocalDate> latestStored) {
        if (latestStored.isEmpty()) {
            return days;
        }
        LocalDate from = latestStored.get().minusDays(OVERLAP_DAYS);
        return days.stream().filter(day -> !day.date().isBefore(from)).toList();
    }
}
