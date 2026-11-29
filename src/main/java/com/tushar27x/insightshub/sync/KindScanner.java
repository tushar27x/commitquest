package com.tushar27x.insightshub.sync;

import com.tushar27x.insightshub.github.GitHubApiException;
import com.tushar27x.insightshub.github.GitHubGraphQlClient;
import com.tushar27x.insightshub.github.model.ContributionKinds;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * The contribution kinds (commit, PR, review, issue counts) of the last {@code kind-days} local days, one GraphQL call
 * each: the contribution calendar only totals a day. Same shape as {@link BranchScanner}: the user's zone, a failed
 * day is left out so its stored counts stay as they were, and the rest of the sync goes on. Days older than the window
 * are never fetched; their stored zeros mean "unknown".
 */
@Slf4j
@Component
public class KindScanner {

    private final GitHubGraphQlClient gitHub;
    private final Clock clock;
    private final int days;

    public KindScanner(GitHubGraphQlClient gitHub, Clock clock, SyncProperties properties) {
        this.gitHub = gitHub;
        this.clock = clock;
        this.days = properties.kindDays();
    }

    /** @return the kinds per scanned day, oldest first; a day whose call failed is not in the map */
    public Map<LocalDate, ContributionKinds> scan(String token, ZoneId zone) {
        Map<LocalDate, ContributionKinds> kinds = new LinkedHashMap<>();
        for (LocalDate date : datesToScan(DayWindow.today(clock.instant(), zone), days)) {
            DayWindow window = DayWindow.of(date, zone);
            try {
                kinds.put(date, gitHub.countKinds(token, window.since(), window.until()));
            } catch (GitHubApiException e) {
                log.warn("Contribution kinds for {} failed, the stored counts are kept as they were: {}", date,
                        e.getMessage());
            }
        }
        return kinds;
    }

    /** The last {@code days} days up to {@code today}, oldest first. */
    static List<LocalDate> datesToScan(LocalDate today, int days) {
        List<LocalDate> dates = new ArrayList<>();
        for (LocalDate date = today.minusDays(days - 1L); !date.isAfter(today); date = date.plusDays(1)) {
            dates.add(date);
        }
        return dates;
    }
}
