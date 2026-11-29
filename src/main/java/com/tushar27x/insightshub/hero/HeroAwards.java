package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.entity.Users;
import com.tushar27x.insightshub.hero.HeroWriter.AwardResult;
import com.tushar27x.insightshub.hero.HeroWriter.HeroMovedException;
import com.tushar27x.insightshub.hero.XpAwards.Award;
import com.tushar27x.insightshub.hero.XpAwards.Facts;
import com.tushar27x.insightshub.repository.UsersRepository;
import com.tushar27x.insightshub.repository.XpAwardsRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Pays the one-time XP awards (spec 001): the rules are {@link XpAwards}, the write is one transaction in
 * {@link HeroWriter#award}. Called at the moment the user does the thing (settings, class) and by the hero
 * evaluation, which pays whatever is already true in the stored facts (existing users, a missed hook). Both are
 * safe to repeat: the ledger's unique key makes a second payment a no-op. Awards never fail the caller's request:
 * the next call or evaluation pays what was missed.
 */
@Slf4j
@Service
public class HeroAwards {

    /** A settle that moves the hero between the read and the write of an award makes the award retry. */
    private static final int ATTEMPTS = 3;

    private final HeroWriter writer;
    private final XpAwardsRepository ledger;
    private final UsersRepository usersRepository;
    private final Clock clock;

    public HeroAwards(HeroWriter writer, XpAwardsRepository ledger, UsersRepository usersRepository, Clock clock) {
        this.writer = writer;
        this.ledger = ledger;
        this.usersRepository = usersRepository;
        this.clock = clock;
    }

    /**
     * Pays {@code award} if it was never paid.
     *
     * @return what happened; {@code NO_HERO} means nothing was paid and nothing recorded (the hero is created at the
     * end of the first sync, and the evaluation pays what is true by then)
     */
    public AwardResult pay(long userId, Award award) {
        Instant now = clock.instant();
        LocalDate today = usersRepository.findById(userId)
                .map(user -> LocalDate.ofInstant(now, HeroService.zoneOf(user.getTimezone())))
                .orElse(null);
        if (today == null) {
            return AwardResult.NO_HERO;
        }
        for (int attempt = 1; attempt <= ATTEMPTS; attempt++) {
            try {
                AwardResult result = writer.award(userId, award, today, now);
                if (result == AwardResult.PAID) {
                    log.info("Award {} (+{} XP) paid to user {}", award, award.xp(), userId);
                }
                return result;
            } catch (HeroMovedException e) {
                log.info("Hero of user {} moved while paying {}; attempt {} of {}", userId, award, attempt, ATTEMPTS);
            }
        }
        log.warn("Award {} for user {} not paid after {} attempts; the next evaluation pays it", award, userId, ATTEMPTS);
        return AwardResult.NO_HERO;
    }

    /**
     * What is true of the user now, from the stored settings plus what a sync saw. {@code classConfirmed}: a class is
     * pinned ({@code chosen_archetype}); a user following the top score pays it with their first class request.
     * {@code restDaysSet}: the rest days were ever changed from the default.
     */
    public Facts factsOf(Users user, boolean mergedPr, boolean reviewed) {
        return new Facts(user.isPublicProfile(), user.isAlertsEnabled(), user.getChosenArchetype() != null,
                user.getRestDays() != 0 || user.getRestDaysFrom() != null, mergedPr, reviewed);
    }

    /** Pays every award that the facts say is earned and the ledger says is not paid yet. @return how many were paid */
    public int payDue(long userId, Facts facts) {
        int paid = 0;
        for (Award award : XpAwards.due(facts, ledger.findTypes(userId))) {
            if (pay(userId, award) == AwardResult.PAID) {
                paid++;
            }
        }
        return paid;
    }
}
