package com.tushar27x.insightshub.hero;

import com.tushar27x.insightshub.hero.XpAwards.Award;
import com.tushar27x.insightshub.hero.XpAwards.Facts;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class XpAwardsTest {

    private static final Facts ALL = new Facts(true, true, true, true, true, true);

    @Test
    void theSetupAwardsAreWorthEightyFiveAndTheFirstsFifty() {
        assertThat(Award.ARENA_ON.xp()).isEqualTo(40);
        assertThat(Award.ALERTS_ON.xp()).isEqualTo(20);
        assertThat(Award.CLASS_CONFIRMED.xp()).isEqualTo(15);
        assertThat(Award.REST_DAYS_SET.xp()).isEqualTo(10);
        assertThat(Award.FIRST_MERGED_PR.xp()).isEqualTo(25);
        assertThat(Award.FIRST_REVIEW.xp()).isEqualTo(25);
        assertThat(Arrays.stream(Award.values()).limit(4).mapToInt(Award::xp).sum()).isEqualTo(85);
    }

    @Test
    void nothingIsDueWhenNothingIsTrue() {
        assertThat(XpAwards.due(Facts.NONE, Set.of())).isEmpty();
    }

    @Test
    void everythingTrueAndUnpaidIsDueInOrder() {
        assertThat(XpAwards.due(ALL, Set.of())).containsExactly(Award.values());
    }

    @Test
    void whatIsPaidIsNotDueAgain() {
        assertThat(XpAwards.due(ALL, Set.of("ARENA_ON", "FIRST_REVIEW")))
                .containsExactly(Award.ALERTS_ON, Award.CLASS_CONFIRMED, Award.REST_DAYS_SET, Award.FIRST_MERGED_PR);
    }

    @Test
    void aSettingTurnedOffAfterThePaymentStaysPaid() {
        // the fact is false now, the ledger still has it: nothing is due, and nothing is taken back
        assertThat(XpAwards.due(Facts.NONE, Set.of("ARENA_ON"))).isEmpty();
    }

    @Test
    void unknownLedgerTypesAreIgnored() {
        List<Award> due = XpAwards.due(new Facts(true, false, false, false, false, false), Set.of("weekly:2026-W48"));

        assertThat(due).containsExactly(Award.ARENA_ON);
    }

    @Test
    void claimedListsTheOneTimeAwardsInOrderAndLeavesRecurringKeysOut() {
        assertThat(XpAwards.claimed(Set.of())).isEmpty();
        assertThat(XpAwards.claimed(Set.of("FIRST_REVIEW", "weekly:2026-W48", "ARENA_ON", "streak:30:2026-11-20", "WEEKLY")))
                .containsExactly("ARENA_ON", "FIRST_REVIEW");
    }
}
