package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.entity.Users;
import com.tushar27x.insightshub.hero.HeroWriter.AwardResult;
import com.tushar27x.insightshub.hero.XpAwards.Award;
import com.tushar27x.insightshub.hero.XpAwards.Facts;
import com.tushar27x.insightshub.repository.UsersRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** The award flow on in-memory fakes with V5's and V11's keys; the SQL and the transaction are in HeroAwardIT. */
class HeroAwardsTest {

    private static final long ID = 583231L;
    private static final LocalDate DAY = LocalDate.of(2026, 10, 15);
    private static final Instant NOW = Instant.parse("2026-10-16T12:00:00Z");

    private final InMemoryHeroRepository heroes = new InMemoryHeroRepository();
    private final InMemoryXpAwardsRepository ledger = new InMemoryXpAwardsRepository();
    private final UsersRepository usersRepository = mock(UsersRepository.class);
    private HeroAwards awards;

    @BeforeEach
    void setUp() {
        Users user = new Users(ID, "octocat");
        user.setTimezone("UTC");
        when(usersRepository.findById(ID)).thenReturn(Optional.of(user));
        awards = new HeroAwards(new HeroWriter(heroes, usersRepository, ledger), ledger, usersRepository,
                Clock.fixed(NOW, ZoneOffset.UTC));
        heroes.states.put(ID, new HeroState(3, 0, 3, 0, DAY)); // level 3 costs 51: a 40 XP award stays inside it
    }

    @Test
    void anAwardAddsItsXpAndRecordsItself() {
        assertThat(awards.pay(ID, Award.ARENA_ON)).isEqualTo(AwardResult.PAID);

        assertThat(heroes.states.get(ID).xp()).isEqualTo(40);
        assertThat(ledger.findTypes(ID)).containsExactly("ARENA_ON");
        assertThat(heroes.eventsOf(ID)).containsExactly(new HeroEvent(HeroEventType.XP_BONUS, LocalDate.of(2026, 10, 16),
                java.util.Map.of("type", "ARENA_ON", "xp", 40), "ARENA_ON"));
    }

    @Test
    void aSecondCallPaysNothing() {
        awards.pay(ID, Award.ARENA_ON);

        assertThat(awards.pay(ID, Award.ARENA_ON)).isEqualTo(AwardResult.ALREADY_PAID);

        assertThat(heroes.states.get(ID).xp()).isEqualTo(40);
        assertThat(heroes.eventsOf(ID)).hasSize(1);
    }

    @Test
    void aBoostThatCrossesALevelEmitsALevelUpOnItsOwnRef() {
        heroes.states.put(ID, new HeroState(1, 20, 3, 0, DAY)); // level 1 costs 27: +40 crosses once

        awards.pay(ID, Award.ARENA_ON);

        HeroState after = heroes.states.get(ID);
        assertThat(after.level()).isEqualTo(2);
        assertThat(after.xp()).isEqualTo(33); // 20 + 40 - 27
        assertThat(after.peakLevel()).isEqualTo(2);
        assertThat(heroes.eventsOf(ID)).extracting(HeroEvent::type, HeroEvent::ref).containsExactly(
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ARENA_ON"));
    }

    @Test
    void aBoostThatCrossesTwoLevelsEmitsTwoLevelUpsWithDistinctRefs() {
        heroes.states.put(ID, new HeroState(1, 26, 3, 0, DAY)); // +40 = 66 = 27 + 39: levels 2 and 3, nothing over

        awards.pay(ID, Award.ARENA_ON);

        assertThat(heroes.states.get(ID).level()).isEqualTo(3);
        assertThat(heroes.states.get(ID).xp()).isZero();
        assertThat(heroes.eventsOf(ID)).extracting(HeroEvent::type, HeroEvent::ref).containsExactly(
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ARENA_ON:to:3"));
    }

    @Test
    void twoAwardsOnOneDayKeepBothEvents() {
        awards.pay(ID, Award.ARENA_ON);
        awards.pay(ID, Award.ALERTS_ON);

        // 40 + 20 crosses level 3 (51 XP): one level, 9 XP over, and the level-up belongs to the second award
        assertThat(heroes.eventsOf(ID)).extracting(HeroEvent::type, HeroEvent::ref).containsExactly(
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ALERTS_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ALERTS_ON"));
        assertThat(heroes.states.get(ID).level()).isEqualTo(4);
        assertThat(heroes.states.get(ID).xp()).isEqualTo(9);
    }

    @Test
    void noHeroPaysNothingAndRecordsNothing() {
        heroes.states.remove(ID);

        assertThat(awards.pay(ID, Award.ARENA_ON)).isEqualTo(AwardResult.NO_HERO);

        assertThat(ledger.findTypes(ID)).isEmpty();
    }

    @Test
    void payDuePaysWhatIsTrueAndUnpaidAndNothingElse() {
        awards.pay(ID, Award.ARENA_ON);

        int paid = awards.payDue(ID, new Facts(true, true, false, true, false, false));

        assertThat(paid).isEqualTo(2); // ALERTS_ON and REST_DAYS_SET; ARENA_ON was already paid
        assertThat(ledger.findTypes(ID)).containsExactlyInAnyOrder("ARENA_ON", "ALERTS_ON", "REST_DAYS_SET");
        // 40 + 20 + 10 = 70 XP in all: level 4 (level 3 costs 51) with 19 over
        assertThat(heroes.states.get(ID).level()).isEqualTo(4);
        assertThat(heroes.states.get(ID).xp()).isEqualTo(19);
    }

    @Test
    void paidAgainBySecondPayDueIsNoOp() {
        Facts facts = new Facts(true, true, true, true, true, true);
        awards.payDue(ID, facts);

        assertThat(awards.payDue(ID, facts)).isZero();
    }

    /** The settle read the hero (version 0), an award then paid XP (version 1), and the settle's write is refused. */
    @Test
    void aSettleThatReadBeforeTheAwardCannotOverwriteIt() {
        long versionRead = heroes.findStored(ID).orElseThrow().version();
        awards.pay(ID, Award.ARENA_ON);
        HeroState settled = new HeroState(1, 10, 3, 1, DAY.plusDays(1));

        boolean written = heroes.updateState(ID, settled, DAY, versionRead, NOW);

        assertThat(written).isFalse();
        assertThat(heroes.states.get(ID).xp()).isEqualTo(40); // the award's XP survived
        assertThat(List.copyOf(heroes.states.values())).hasSize(1);
    }
}
