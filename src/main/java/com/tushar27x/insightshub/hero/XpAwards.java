package com.tushar27x.insightshub.hero;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * The one-time XP awards (spec 001, #87), as pure rules like {@link ClassSwitch}: which awards a user has earned and
 * not been paid yet. Each is paid once per user, ever: the ledger ({@code xp_awards}) holds the proof and the
 * streak multiplier does not apply. The setup awards total 85 XP.
 */
public final class XpAwards {

    private XpAwards() {
    }

    /** The ledger key is the constant's name. */
    public enum Award {
        /** "Show me in the Arena" is on. */
        ARENA_ON(40),
        /** Email alerts are on. */
        ALERTS_ON(20),
        /** The class was picked or confirmed. */
        CLASS_CONFIRMED(15),
        /** Rest days differ from the default (none). */
        REST_DAYS_SET(10),
        FIRST_MERGED_PR(25),
        FIRST_REVIEW(25);

        private final int xp;

        Award(int xp) {
            this.xp = xp;
        }

        public int xp() {
            return xp;
        }
    }

    /** What is true of the user right now. A fact is not an event: turning a setting off does not unpay it. */
    public record Facts(boolean arenaOn, boolean alertsOn, boolean classConfirmed, boolean restDaysSet,
                        boolean mergedPr, boolean reviewed) {

        public static final Facts NONE = new Facts(false, false, false, false, false, false);

        boolean holds(Award award) {
            return switch (award) {
                case ARENA_ON -> arenaOn;
                case ALERTS_ON -> alertsOn;
                case CLASS_CONFIRMED -> classConfirmed;
                case REST_DAYS_SET -> restDaysSet;
                case FIRST_MERGED_PR -> mergedPr;
                case FIRST_REVIEW -> reviewed;
            };
        }
    }

    /**
     * @param alreadyPaid the award types in the user's ledger
     * @return the awards whose condition holds and that are not paid yet, in declaration order
     */
    public static List<Award> due(Facts facts, Set<String> alreadyPaid) {
        List<Award> due = new ArrayList<>();
        for (Award award : Award.values()) {
            if (facts.holds(award) && !alreadyPaid.contains(award.name())) {
                due.add(award);
            }
        }
        return List.copyOf(due);
    }

    /**
     * The one-time awards among the ledger's types, in declaration order. The ledger also holds period-keyed
     * recurring bonuses ({@code weekly:2026-W48}); they are not awards and are left out.
     */
    public static List<String> claimed(Set<String> ledgerTypes) {
        List<String> claimed = new ArrayList<>();
        for (Award award : Award.values()) {
            if (ledgerTypes.contains(award.name())) {
                claimed.add(award.name());
            }
        }
        return claimed;
    }
}
