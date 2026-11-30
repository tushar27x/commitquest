# 002 · XP v3 rules: daily XP, level cost, recurring bonuses

- **Status:** Implemented
- **Branch:** `spec/002-xp-v3-rules`
- **Date:** 2026-11-29
- **Issues:** #84 (daily XP), #85 (level cost), #86 (recurring bonuses and the comeback). Test matrix #89. Umbrella #80; decisions in #81 and this spec's open-question answers.
- **Builds on:** spec 001 (`peak_level`, contribution kinds, the `xp_awards` ledger, `XP_BONUS` events).

## Problem

Today a day is worth a flat 10 XP and a level costs `50 × n`, so Lv15 takes about 525 active days: the first week gives little, and a busy day is worth the same as a single commit. Spec 001 added the data (contribution kinds, a ledger, `peak_level`); this spec uses it to change the game itself, as designed in #80.

## Behaviour

**Daily XP (#84).** Each active day, settled after it ends as now, is worth
`raw = min(30, base + depth + variety) + welcome` and `daily_xp = floor(raw × multiplier)`:

| Part | Rule |
|---|---|
| base | 10 for any contribution |
| depth | by contributions that day: 1 → +0, 2–4 → +3, 5–9 → +6, 10 or more → +10 |
| variety | +3 for each kind beyond the first (commit, PR, review, issue), at most +9 |
| cap | `base + depth + variety` is capped at 30 |
| welcome | +10 on each of the user's first 7 active days, added after the cap |
| multiplier | `1 + min(streak, 30) / 30` with the streak **before** the day (1.0× at 0, 1.5× at 15, 2.0× from 30). A rest day pauses the streak without breaking it |

Worked examples (tests): 1 contribution at streak 3 → 11; 3 contributions, a commit and a review, streak 10 → 21; 12 contributions of 3 kinds at streak 30 → 52; a raw of 30 at streak 30 → 60 (the multiplier's maximum; the table cannot reach raw 30 by itself, see the note below). A day with unknown kinds (older than the scan window) has variety 0 and takes depth from the calendar total. A day that crosses several levels emits one `LEVEL_UP` per level.

**Level cost (#85).** Going from level `n` to `n+1` costs `15 + 12n` XP (was `50n`): 27 from Lv1, 75 from Lv5, 135 from Lv10, 195 from Lv15. `GET /hero`'s `xp_for_next` follows. Existing heroes keep their level; their XP is rescaled to the same fraction of the new cost (`xp × new ÷ old`, rounded down), so a Lv2 hero with 90/100 XP becomes 35/39. `peak_level` is untouched. A first login still seeds flat 10 XP per active day with no multipliers.

**Recurring bonuses and the comeback (#86).** Paid on top of the daily XP, never multiplied by the streak, each as an `XP_BONUS` event:

| Bonus | Rule | XP |
|---|---|---|
| weekly consistency | active on 5 or more days in a week (Monday start, user's zone); **rest days count as active** | +20 |
| monthly consistency | active on 20 or more days in a calendar month; rest days do **not** count | +100 |
| streak milestone | the streak reaches 7 / 14 / 30 / 60 / 100 days, paid again each time a new streak run reaches it | +25 / +50 / +100 / +200 / +300 |
| comeback | after 3 or more missed days (days that cost a heart; rest days are not missed), the next 3 active days use a multiplier of at least 1.5× (it replaces the streak multiplier when that is lower) | n/a |

A bonus is paid on the day that completes its condition, once per period, and recorded in the `xp_awards` ledger with a period key (`weekly:2026-W48`, `monthly:2026-11`, `streak:30:<date reached>`). Welcome days: new users only. A first login counts the active days it seeds against the 7, so a brand-new user gets all 7, a veteran gets none, and heroes that already exist get none.

**Home.** The card that said "N more active days to LV 3" (XP left ÷ 10) now says the exact XP to go ("10 XP to LV 3"). The landing page's "+10 XP a day, 50 × n" blurb is rewritten.

## Acceptance criteria

- [x] AC1: The four worked examples give 11, 21, 52 and 60 XP; the multiplier at streak 0, 1, 15, 29, 30 and 31 is as specified (capped at 2.0×); the 30 cap holds (the table's largest sum is 10 + 10 + 9 = 29, so 20 contributions of 4 kinds give raw 29; the cap is pinned on the rule's helper with a sum of 36, and a raw of 30 at streak 30 gives 60 through the multiplier); welcome is added after the cap (that same day as a new user's first: 29 + 10 = 39, ×2.0 = 78); depth tiers at 1, 2, 4, 5, 9, 10 contributions; variety up to +9.
- [x] AC2: Welcome applies on active days 1–7 only, is multiplied, and seeded active days count against the 7. A rest day with no activity gives no XP and pauses the streak.
- [x] AC3: Comeback: after exactly 3 missed days the next 3 active days get at least 1.5×, the fourth does not; rest days in between do not count as missed or break the run.
- [x] AC4: Weekly +20 on the 5th active-or-rest day of a Monday-start week, once (the Sunday vs next-Monday boundary); monthly +100 on the 20th active day, not on 19, with a month boundary in a zone ahead of UTC; streak milestones pay once each at 7/14/30/60/100 and again for a rebuilt streak; none of them is multiplied.
- [x] AC5: A big day (and a bonus) that crosses two or more levels emits one `LEVEL_UP` per level with distinct event keys, and `peak_level` follows.
- [x] AC6: `xpForNext` is `15 + 12n`; the cumulative table (Lv2 27, Lv3 66, Lv5 180, Lv10 675, Lv15 1,470, Lv20 2,565, Lv30 5,655, Lv50 15,435) holds; `seed` for 0, 3 and 90 active days is flat 10 XP per day on the new curve.
- [x] AC7: Catching up over several days equals settling them one by one, including counters, bonuses and events.
- [x] AC8: The migration rescales every existing hero's XP to the same fraction, leaves level and `peak_level`, initialises the week and month counters from `hero_days`, and the new CHECK accepts exactly what `HeroState` accepts.
- [x] AC9: `hero_days.xp_gained` carries the real daily XP and a breakdown (`base, depth, variety, welcome, multiplier, comeback`) is stored with it; bonuses are in the ledger and as `XP_BONUS` events; re-running a settled day writes nothing twice.
- [x] AC10: A simulated user active 5 days a week with 1 contribution a day reaches Lv5 within 10 calendar days and Lv15 between 60 and 80; richer days reach Lv15 sooner (the pace guard so a later change cannot silently slow the game).
- [x] AC11: Contract, fixtures (rescaled with the same formula), `types.ts`, web copy and logic agree; `./mvnw verify` and the web checks pass.

## Out of scope

- The gear renderer, level-up animation, loadout, XP toasts and the per-day breakdown in the Journal (#91–#96). The breakdown is **stored** here (`hero_days.parts`) so no data is lost, but not exposed in the API.
- Alert channels, Arena ranking changes, PR size or commit-message XP, more one-time awards.
- Recomputing past XP: existing heroes are rescaled, not replayed from `hero_days`.

## Open questions

Decided with the developer on 2026-11-29: rescale existing XP by the same fraction; welcome for new users only (seeded days count against the 7); exact "XP to go" copy on Home; rest days do not count towards the monthly bonus.

Found while implementing T4 (the issue's own example is inconsistent): #84 says "20 contributions across 4 kinds is 30, not 36" and a "Maximum" row at raw 30, but base 10 + depth 10 + variety 9 is at most 29, so the cap of 30 can never bind with these tables; welcome is added after it. The cap stays as a guard and is tested on the helper; the "60" example is tested on the multiplier. No rule or number changes.

Assumptions to confirm at approval:
1. **"Contributions that day"** (depth) is the calendar total; a day the calendar shows as empty but the branch scan found commits uses the branch commit count.
2. **Pace is lower than the issue's table for a light user.** With 1 contribution a day, 5 days a week, Lv5 takes about 7 active days (9 calendar days), not 4; Lv15 takes about 68 calendar days (the issue says 71). Days with 3+ contributions or two kinds reach Lv5 in about 6 active days. The guard in AC10 pins this band.
3. **Streak milestones** key on the date reached, not the run's start date, so no start date has to be stored; the ledger key is unique per run either way.
4. **Welcome and the weekly/monthly counters** start from nothing for heroes that exist at release (they get no welcome; their counters are rebuilt from `hero_days`), so a veteran can earn a weekly bonus in the first week.
