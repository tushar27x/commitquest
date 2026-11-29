package com.tushar27x.insightshub.github.model;

/**
 * How many contributions of each kind a day held. Stored per day in {@code daily_contributions} for the days the sync
 * refreshes; {@link #NONE} (all zero) is also what an older day holds, meaning "unknown".
 */
public record ContributionKinds(int commits, int pullRequests, int reviews, int issues) {

    public static final ContributionKinds NONE = new ContributionKinds(0, 0, 0, 0);

    public ContributionKinds {
        if (commits < 0 || pullRequests < 0 || reviews < 0 || issues < 0) {
            throw new IllegalArgumentException("Counts can't be negative");
        }
    }

    /** How many of the four kinds the day has at least one of. */
    public int variety() {
        return (commits > 0 ? 1 : 0) + (pullRequests > 0 ? 1 : 0) + (reviews > 0 ? 1 : 0) + (issues > 0 ? 1 : 0);
    }
}
