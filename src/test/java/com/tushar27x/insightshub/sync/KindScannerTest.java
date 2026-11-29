package com.tushar27x.insightshub.sync;

import com.tushar27x.insightshub.github.GitHubApiException;
import com.tushar27x.insightshub.github.GitHubGraphQlClient;
import com.tushar27x.insightshub.github.model.ContributionKinds;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class KindScannerTest {

    private static final LocalDate OCT_14 = LocalDate.of(2026, 10, 14);
    private static final LocalDate OCT_15 = LocalDate.of(2026, 10, 15);
    private static final Instant NOW = Instant.parse("2026-10-15T12:00:00Z");
    private static final String TOKEN = "stored-token";

    private final GitHubGraphQlClient gitHub = mock(GitHubGraphQlClient.class);

    private KindScanner scanner(int kindDays) {
        return new KindScanner(gitHub, Clock.fixed(NOW, ZoneOffset.UTC),
                new SyncProperties(Duration.ofMinutes(10), 4, 2, kindDays));
    }

    @Test
    void scansTodayAndYesterdayInTheUsersZone() {
        ContributionKinds today = new ContributionKinds(1, 0, 1, 0);
        when(gitHub.countKinds(anyString(), any(), any())).thenReturn(ContributionKinds.NONE, today);

        Map<LocalDate, ContributionKinds> kinds = scanner(2).scan(TOKEN, ZoneOffset.UTC);

        assertThat(kinds).containsExactly(Map.entry(OCT_14, ContributionKinds.NONE), Map.entry(OCT_15, today));
        verify(gitHub).countKinds(TOKEN, Instant.parse("2026-10-14T00:00:00Z"), Instant.parse("2026-10-14T23:59:59Z"));
        verify(gitHub).countKinds(TOKEN, Instant.parse("2026-10-15T00:00:00Z"), Instant.parse("2026-10-15T23:59:59Z"));
    }

    @Test
    void aDayWithACommitAndAReviewHasTwoKinds() {
        assertThat(new ContributionKinds(1, 0, 1, 0).variety()).isEqualTo(2);
        assertThat(ContributionKinds.NONE.variety()).isZero();
        assertThat(new ContributionKinds(5, 2, 1, 3).variety()).isEqualTo(4);
    }

    @Test
    void usesTheLocalDayNotTheUtcDay() {
        // 12:00 UTC is 17:30 on 15 Oct in Kolkata; at 20:00 UTC it is already 16 Oct there
        KindScanner late = new KindScanner(gitHub, Clock.fixed(Instant.parse("2026-10-15T20:00:00Z"), ZoneOffset.UTC),
                new SyncProperties(Duration.ofMinutes(10), 4, 2, 1));
        when(gitHub.countKinds(anyString(), any(), any())).thenReturn(ContributionKinds.NONE);

        Map<LocalDate, ContributionKinds> kinds = late.scan(TOKEN, ZoneId.of("Asia/Kolkata"));

        assertThat(kinds).containsOnlyKeys(LocalDate.of(2026, 10, 16));
    }

    @Test
    void aFailedDayIsLeftOutAndTheRestStillRuns() {
        ContributionKinds today = new ContributionKinds(2, 0, 0, 0);
        when(gitHub.countKinds(anyString(), any(), any()))
                .thenThrow(new GitHubApiException("boom")).thenReturn(today);

        Map<LocalDate, ContributionKinds> kinds = scanner(2).scan(TOKEN, ZoneOffset.UTC);

        assertThat(kinds).containsOnlyKeys(OCT_15).containsEntry(OCT_15, today);
    }

    @Test
    void zeroDaysScansNothing() {
        assertThat(scanner(0).scan(TOKEN, ZoneOffset.UTC)).isEmpty();
        verify(gitHub, never()).countKinds(anyString(), any(), any());
    }
}
