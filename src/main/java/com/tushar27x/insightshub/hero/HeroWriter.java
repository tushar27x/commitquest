package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.hero.HeroRules.CatchUp;
import com.tushar27x.insightshub.hero.HeroRules.XpGain;
import com.tushar27x.insightshub.hero.XpAwards.Award;
import com.tushar27x.insightshub.repository.HeroRepository;
import com.tushar27x.insightshub.repository.HeroRepository.SettledDay;
import com.tushar27x.insightshub.repository.HeroRepository.StoredHero;
import com.tushar27x.insightshub.repository.XpAwardsRepository;
import com.tushar27x.insightshub.repository.UsersRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The hero's writes, each in one transaction. A separate bean like {@code sync.InsightsWriter}:
 * {@code @Transactional} only applies through the Spring proxy, not on a call from inside {@link HeroService}.
 */
@Component
public class HeroWriter {

    private final HeroRepository heroes;
    private final UsersRepository usersRepository;
    private final XpAwardsRepository awards;

    public HeroWriter(HeroRepository heroes, UsersRepository usersRepository, XpAwardsRepository awards) {
        this.heroes = heroes;
        this.usersRepository = usersRepository;
        this.awards = awards;
    }

    /** @return false if the user already had a hero */
    @Transactional
    public boolean seed(long userId, HeroState state, Instant now) {
        return heroes.insertState(userId, state, now);
    }

    /**
     * Saves a catch-up: the new state, its events and one {@code hero_days} row per settled day, all or nothing.
     * The state moves only if it is still at {@code expectedLastEvaluatedOn}, so when two runs settle the same
     * days (two instances, or a retry), the second writes nothing. The unique keys on the events and days are a
     * second guard.
     *
     * @param expectedVersion the version the state was read at: an award that paid XP meanwhile raised it, and then
     *                        nothing is written and the next run settles the days again
     * @return false if nothing was settled or another run (or an award) already moved the hero
     */
    @Transactional
    public boolean apply(long userId, LocalDate expectedLastEvaluatedOn, long expectedVersion, CatchUp catchUp,
                         Instant now) {
        if (catchUp.days().isEmpty()
                || !heroes.updateState(userId, catchUp.state(), expectedLastEvaluatedOn, expectedVersion, now)) {
            return false;
        }
        heroes.insertEvents(userId, catchUp.events());
        heroes.insertDays(userId, catchUp.days().stream()
                .map(day -> new SettledDay(day.state().lastEvaluatedOn(), day.xpGained(), day.state().streak(),
                        partsOf(day.parts())))
                .toList());
        // the ledger: one row per recurring bonus (period-keyed); the version check above already stops a day being
        // settled twice, the unique key is the second guard
        for (var day : catchUp.days()) {
            for (HeroRules.Bonus bonus : day.bonuses()) {
                awards.insert(userId, bonus.key(), bonus.xp(), now);
            }
        }
        return true;
    }

    /** The XP breakdown as stored in {@code hero_days.parts}; null for a day that gave nothing. */
    static Map<String, Object> partsOf(HeroRules.XpParts parts) {
        if (parts == null) {
            return null;
        }
        Map<String, Object> map = new java.util.LinkedHashMap<>();
        map.put("base", parts.base());
        map.put("depth", parts.depth());
        map.put("variety", parts.variety());
        map.put("welcome", parts.welcome());
        map.put("multiplier", Math.round(parts.multiplier30() / 30.0 * 1000) / 1000.0);
        map.put("comeback", parts.comeback());
        map.put("total", parts.total());
        return map;
    }

    /**
     * Saves a class switch and its {@code CLASS_CHANGED} event, all or nothing. The class moves only if
     * {@code archetype_changed_at} is still {@code expectedChangedAt}, so of two racing switches one wins and
     * the other writes nothing. The event's unique key (user, type, day) is safe because of the cooldown.
     *
     * @return false if the class was changed since {@code expectedChangedAt} was read
     */
    @Transactional
    public boolean changeClass(long userId, Instant expectedChangedAt, ClassSwitch.Change change, Instant now) {
        if (usersRepository.changeClass(userId, change.chosen(), now, expectedChangedAt) != 1) {
            return false;
        }
        heroes.insertEvents(userId, List.of(change.event()));
        return true;
    }

    /** Why an award did not pay. */
    public enum AwardResult {
        PAID, ALREADY_PAID, NO_HERO
    }

    /** The hero moved between the read and the write of an award: nothing was kept, the caller can try again. */
    public static class HeroMovedException extends RuntimeException {
        public HeroMovedException(long userId) {
            super("The hero of user " + userId + " moved while an award was being paid");
        }
    }

    /**
     * Pays one award: the ledger row, the XP (crossing as many levels as it pays for), and its events, in one
     * transaction. The insert is {@code ON CONFLICT DO NOTHING} on {@code (user, type)}, so of two racing calls one
     * pays. The hero is read inside the transaction and written back only at the version it was read at; if a settle
     * got in between, this throws and the whole transaction, ledger row included, rolls back.
     *
     * @param today the user's local day, for the events
     * @throws HeroMovedException the hero changed under us: try again
     */
    @Transactional
    public AwardResult award(long userId, Award award, LocalDate today, Instant now) {
        Optional<StoredHero> stored = heroes.findStored(userId);
        if (stored.isEmpty()) {
            return AwardResult.NO_HERO; // nothing paid, no ledger row: a later check pays it
        }
        if (!awards.insert(userId, award.name(), award.xp(), now)) {
            return AwardResult.ALREADY_PAID;
        }
        XpGain gain = HeroRules.addXp(stored.get().state(), award.xp(), today);
        if (!heroes.updateStateForAward(userId, gain.state(), stored.get().version(), now)) {
            throw new HeroMovedException(userId);
        }
        List<HeroEvent> events = new java.util.ArrayList<>();
        events.add(new HeroEvent(HeroEventType.XP_BONUS, today, Map.of("type", award.name(), "xp", award.xp()),
                award.name()));
        boolean first = true;
        for (HeroEvent levelUp : gain.levelUps()) { // a boost can cross several levels: the first keeps the plain ref
            String ref = "bonus:" + award.name() + (first ? "" : ":to:" + levelUp.details().get("to"));
            events.add(new HeroEvent(levelUp.type(), levelUp.onDate(), levelUp.details(), ref));
            first = false;
        }
        heroes.insertEvents(userId, events);
        return AwardResult.PAID;
    }
}
