package com.tushar27x.insightshub.github.model;

import com.tushar27x.insightshub.github.model.UserInsightsData.RateLimit;

/** The {@code data} object of graphql/day-contributions.graphql. */
public record DayContributionsData(RateLimit rateLimit, Viewer viewer) {

    public record Viewer(Collection contributionsCollection) {
    }

    public record Collection(int totalCommitContributions, int totalPullRequestContributions,
                             int totalPullRequestReviewContributions, int totalIssueContributions) {
    }

    public ContributionKinds kinds() {
        Collection c = viewer.contributionsCollection();
        return new ContributionKinds(c.totalCommitContributions(), c.totalPullRequestContributions(),
                c.totalPullRequestReviewContributions(), c.totalIssueContributions());
    }
}
