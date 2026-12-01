package com.tushar27x.insightshub.it;

import com.tushar27x.insightshub.hero.HeroAwards;
import com.tushar27x.insightshub.hero.HeroEvent;
import com.tushar27x.insightshub.hero.HeroEventType;
import com.tushar27x.insightshub.hero.HeroService;
import com.tushar27x.insightshub.hero.HeroState;
import com.tushar27x.insightshub.hero.HeroWriter;
import com.tushar27x.insightshub.hero.XpAwards;
import com.tushar27x.insightshub.hero.HeroWriter.AwardResult;
import com.tushar27x.insightshub.hero.HeroWriter.HeroMovedException;
import com.tushar27x.insightshub.hero.XpAwards.Award;
import com.tushar27x.insightshub.hero.XpAwards.Facts;
import com.tushar27x.insightshub.repository.HeroRepository;
import com.tushar27x.insightshub.repository.XpAwardsRepository;
import com.tushar27x.insightshub.user.Preferences;
import com.tushar27x.insightshub.user.PreferencesService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spec 001's ledger, award and version compare-and-set on a real Postgres. */
@IntegrationTest
class HeroAwardIT {

    static final long USER = 9_001_201L; // block 9_001_2xx, see IntegrationTest
    static final LocalDate DAY = LocalDate.of(2026, 10, 15);
    static final LocalDate TODAY = DAY.plusDays(1);
    static final Instant NOW = Instant.parse("2026-10-16T12:00:00Z");

    @Autowired
    HeroAwards awards;
    @Autowired
    HeroWriter writer;
    @Autowired
    HeroService heroService;
    @Autowired
    PreferencesService preferences;
    @Autowired
    HeroRepository heroes;
    @Autowired
    XpAwardsRepository ledger;
    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void freshHero() {
        jdbc.update("DELETE FROM v2.users WHERE github_id = ?", USER); // cascades to the hero tables and the ledger
        jdbc.update("INSERT INTO v2.users (github_id, login, timezone) VALUES (?, 'it-award', 'UTC')", USER);
        heroes.insertState(USER, new HeroState(3, 0, 3, 0, DAY), NOW); // level 3 costs 51: 40 XP stays inside it
    }

    private List<HeroEvent> allEvents() {
        return heroes.findEvents(USER, DAY, LocalDate.now().plusDays(2));
    }

    @Test
    void anAwardPaysOnceAndOnlyOnce() {
        assertThat(awards.pay(USER, Award.ARENA_ON)).isEqualTo(AwardResult.PAID);
        assertThat(awards.pay(USER, Award.ARENA_ON)).isEqualTo(AwardResult.ALREADY_PAID);

        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> assertThat(s.xp()).isEqualTo(40));
        assertThat(ledger.findTypes(USER)).containsExactly("ARENA_ON");
        assertThat(jdbc.queryForObject("SELECT xp FROM v2.xp_awards WHERE user_id = ? AND type = 'ARENA_ON'",
                Integer.class, USER)).isEqualTo(40);
    }

    @Test
    void theAwardIsStillThereAfterTheSettingGoesOffAndOn() {
        awards.payDue(USER, new Facts(true, false, false, false, false, false));
        awards.payDue(USER, Facts.NONE); // off
        awards.payDue(USER, new Facts(true, false, false, false, false, false)); // on again

        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> assertThat(s.xp()).isEqualTo(40));
        assertThat(ledger.findTypes(USER)).containsExactly("ARENA_ON");
    }

    @Test
    void theXpAndTheEventsAreStoredTogetherAndTwoAwardsOnOneDayKeepTheirEvents() {
        awards.pay(USER, Award.ARENA_ON);
        awards.pay(USER, Award.ALERTS_ON); // 40 + 20 crosses level 3 (51 XP)

        HeroState state = heroes.findState(USER).orElseThrow();
        assertThat(state.level()).isEqualTo(4);
        assertThat(state.xp()).isEqualTo(9);
        assertThat(state.peakLevel()).isEqualTo(4);
        List<HeroEvent> events = allEvents(); // dated by the real clock: HeroAwards uses it
        assertThat(events).extracting(HeroEvent::type, HeroEvent::ref).containsExactly(
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ALERTS_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ALERTS_ON"));
        assertThat(events.getFirst().details()).containsEntry("type", "ARENA_ON").containsEntry("xp", 40);
        assertThat(events.getLast().details()).containsEntry("from", 3).containsEntry("to", 4);
    }

    @Test
    void aBoostCrossingTwoLevelsKeepsBothLevelUpEvents() {
        jdbc.update("UPDATE v2.hero_state SET level = 1, peak_level = 1, xp = 26 WHERE user_id = ?", USER);

        awards.pay(USER, Award.ARENA_ON); // 26 + 40 = 66 = 27 + 39

        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> {
            assertThat(s.level()).isEqualTo(3);
            assertThat(s.xp()).isZero();
            assertThat(s.peakLevel()).isEqualTo(3);
        });
        assertThat(allEvents()).extracting(HeroEvent::type, HeroEvent::ref).containsExactly(
                org.assertj.core.groups.Tuple.tuple(HeroEventType.XP_BONUS, "ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ARENA_ON"),
                org.assertj.core.groups.Tuple.tuple(HeroEventType.LEVEL_UP, "bonus:ARENA_ON:to:3"));
    }

    @Test
    void twoThreadsPayTheSameAwardOnce() throws Exception {
        int threads = 6;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<AwardResult>> results = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            Callable<AwardResult> call = () -> {
                go.await();
                return awards.pay(USER, Award.FIRST_REVIEW);
            };
            results.add(pool.submit(call));
        }
        go.countDown();
        List<AwardResult> outcomes = new ArrayList<>();
        for (Future<AwardResult> result : results) {
            outcomes.add(result.get());
        }
        pool.shutdown();

        assertThat(outcomes).filteredOn(r -> r == AwardResult.PAID).hasSize(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM v2.xp_awards WHERE user_id = ?", Integer.class, USER)).isOne();
        // the XP was added exactly once: 25 inside level 3
        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> assertThat(s.xp()).isEqualTo(25));
    }

    @Test
    void aSettleThatReadFirstIsRefusedAndTheAwardSurvives() {
        long versionRead = heroes.findStored(USER).orElseThrow().version();

        awards.pay(USER, Award.ARENA_ON); // an award lands between the settle's read and write

        HeroState settled = new HeroState(1, 10, 3, 1, TODAY);
        assertThat(heroes.updateState(USER, settled, DAY, versionRead, NOW)).isFalse();
        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> {
            assertThat(s.xp()).isEqualTo(40);
            assertThat(s.lastEvaluatedOn()).isEqualTo(DAY);
        });
    }

    @Test
    void anAwardThatReadFirstRollsBackItsLedgerRowWhenTheHeroMoved() {
        // simulate a settle winning the race by moving the version under the award's write
        jdbc.update("CREATE OR REPLACE FUNCTION v2.bump_version() RETURNS trigger AS $$ BEGIN "
                + "UPDATE v2.hero_state SET version = version + 1 WHERE user_id = NEW.user_id; RETURN NEW; END; "
                + "$$ LANGUAGE plpgsql");
        jdbc.update("CREATE TRIGGER it_bump AFTER INSERT ON v2.xp_awards FOR EACH ROW EXECUTE FUNCTION v2.bump_version()");
        try {
            assertThatThrownBy(() -> writer.award(USER, Award.ARENA_ON, TODAY, NOW)).isInstanceOf(HeroMovedException.class);

            assertThat(jdbc.queryForObject("SELECT count(*) FROM v2.xp_awards WHERE user_id = ?", Integer.class, USER)).isZero();
            assertThat(heroes.findState(USER)).hasValueSatisfying(s -> assertThat(s.xp()).isZero());
            assertThat(allEvents()).isEmpty();
        } finally {
            jdbc.update("DROP TRIGGER IF EXISTS it_bump ON v2.xp_awards");
            jdbc.update("DROP FUNCTION IF EXISTS v2.bump_version()");
        }
    }

    @Test
    void noHeroPaysNothingAndLeavesNoLedgerRow() {
        jdbc.update("DELETE FROM v2.hero_state WHERE user_id = ?", USER);

        assertThat(awards.pay(USER, Award.ARENA_ON)).isEqualTo(AwardResult.NO_HERO);

        assertThat(ledger.findTypes(USER)).isEmpty();
    }

    @Test
    void theBackfillPaysWhatIsAlreadyTrueOnce() {
        Facts facts = new Facts(true, true, true, true, false, false);

        assertThat(awards.payDue(USER, facts)).isEqualTo(4);
        assertThat(awards.payDue(USER, facts)).isZero();

        assertThat(ledger.findTypes(USER)).containsExactlyInAnyOrder("ARENA_ON", "ALERTS_ON", "CLASS_CONFIRMED", "REST_DAYS_SET");
    }

    @Test
    void aPeakAboveTheLevelSurvivesAnAward() {
        jdbc.update("UPDATE v2.hero_state SET level = 3, peak_level = 9 WHERE user_id = ?", USER);

        awards.pay(USER, Award.ARENA_ON);

        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> assertThat(s.peakLevel()).isEqualTo(9));
    }

    @Test
    void savingPreferencesPaysTheArenaAndAlertsAwardsOnceEvenAfterTogglingOffAndOn() {
        Preferences on = new Preferences("UTC", List.of(), true, true, false, null);
        Preferences off = new Preferences("UTC", List.of(), false, false, false, null);

        preferences.update(USER, on);
        preferences.update(USER, off);
        preferences.update(USER, on);

        assertThat(ledger.findTypes(USER)).containsExactlyInAnyOrder("ARENA_ON", "ALERTS_ON");
        // what GET /hero lists: the awards stay claimed with the settings off, and a recurring key is not one
        ledger.insert(USER, "weekly:2026-W41", 20, NOW);
        assertThat(XpAwards.claimed(ledger.findTypes(USER))).containsExactly("ARENA_ON", "ALERTS_ON");
        // 40 + 20 = 60 XP in all: level 4 (level 3 costs 51) with 9 over
        assertThat(heroes.findState(USER)).hasValueSatisfying(s -> {
            assertThat(s.level()).isEqualTo(4);
            assertThat(s.xp()).isEqualTo(9);
        });
    }

    @Test
    void anEvaluationBackfillsWhatTheUserHadBeforeTheLedgerExistedAndOnlyOnce() {
        jdbc.update("UPDATE v2.users SET public_profile = true, chosen_archetype = 'MONK', rest_days = 3 WHERE github_id = ?",
                USER);

        assertThat(heroService.payAwards(USER, false, false)).isEqualTo(3);
        assertThat(heroService.payAwards(USER, false, false)).isZero();

        assertThat(ledger.findTypes(USER)).containsExactlyInAnyOrder("ARENA_ON", "CLASS_CONFIRMED", "REST_DAYS_SET");
    }
}
