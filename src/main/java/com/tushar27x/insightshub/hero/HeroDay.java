package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.github.model.ContributionKinds;

import java.time.LocalDate;
import java.util.Objects;

/**
 * One local day to settle, as the hero job reads it from {@code daily_contributions} and the user's settings.
 *
 * @param restDay   a rest day under the rest days that applied on {@code date} ({@link RestDays#maskOn})
 * @param signUpDay the day the user signed up: only days after it can cost a heart (§2 "First login")
 * @param kinds     commit, PR, review and issue counts of the day; all zero when the sync did not refresh them
 *                  (a day older than the scan window), meaning unknown: variety 0, depth from the calendar total
 */
public record HeroDay(LocalDate date, int calendarCount, int branchCommitCount, boolean restDay, boolean signUpDay,
                      ContributionKinds kinds) {

    public HeroDay(LocalDate date, int calendarCount, int branchCommitCount, boolean restDay, boolean signUpDay) {
        this(date, calendarCount, branchCommitCount, restDay, signUpDay, ContributionKinds.NONE);
    }

    public HeroDay {
        Objects.requireNonNull(date, "date");
        Objects.requireNonNull(kinds, "kinds");
        if (calendarCount < 0 || branchCommitCount < 0) {
            throw new IllegalArgumentException("Counts can't be negative");
        }
    }

    /** Fed: any contribution on the calendar or any commit on a branch. */
    public boolean active() {
        return calendarCount > 0 || branchCommitCount > 0;
    }
}
