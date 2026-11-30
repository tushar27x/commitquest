# 002 · Plan

## Approach

The game rules stay in the pure `hero/HeroRules` (no clock, DB or Spring); everything new they need comes in through `HeroDay` and `HeroState`, and the writer persists the result in the transaction that already exists (`HeroWriter.apply`, compare-and-set on `last_evaluated_on` and `version` from spec 001).

1. **Level cost.** `HeroRules.xpForNext(n)` becomes `15 + 12 × n` (the `XP_PER_LEVEL` constant goes). `HeroState`'s invariant, `seed`, `addXp` and `HeroResponse.xp_for_next` all call it, so they follow. The V5 CHECK `xp < 50 × level` is looser than the new rule, so it is replaced with `xp < 15 + 12 × level` in the migration, after the rescale.
2. **State the rules need.** A new `HeroState.Progress` record holds `welcomeLeft`, `comebackLeft`, `missedRun` (consecutive heart-costing days), `weekStart` + `weekActive`, `monthStart` + `monthActive`. It is a seventh component of `HeroState`; the existing 5- and 6-argument constructors stay and fill `Progress.NONE`, so the ~60 construction sites do not change. `evaluateDays` threads the state, so catch-up equals one-by-one by construction (AC7).
3. **Daily XP.** A pure `HeroRules.dailyXp(HeroDay, streakBefore, Progress)` returns `XpParts(base, depth, variety, welcome, multiplier30, comeback, total)` with integer maths: `total = raw × max(30 + min(streak, 30), comeback ? 45 : 0) ÷ 30`. Depth counts `calendarCount`, or `branchCommitCount` when the calendar shows 0; variety is `3 × max(0, kinds.variety() − 1)`.
4. **`evaluateDay`.** On an active day: parts → daily XP; update the counters (a new Monday or month resets its counter first; the day adds 1 to week and month; a rest day with no activity adds 1 to the week only); derive the bonuses of that day (weekly when `weekActive` reaches 5, monthly at 20, a milestone when the new streak is 7/14/30/60/100); add daily XP and bonuses and run **one** `while` loop that emits a `LEVEL_UP` per level. On a missed day: `missedRun + 1`, streak 0, hearts as now. On an active day after `missedRun ≥ 3`, `comebackLeft` is set to 3 before the multiplier is chosen, and decremented after. `DayResult` gains `parts` and `bonuses` (`Bonus(key, type, xp)`); `xpGained` is the daily XP only, as `xp_days` documents it.
5. **Events.** Per day, in this order: `XP_BONUS` (weekly, streak, monthly), `LEVEL_UP`s, `LIFE_GAINED` (the existing order test already has `LEVEL_UP` before `LIFE_GAINED`). `XP_BONUS` details are `{type, xp}` with `type` `WEEKLY`, `MONTHLY`, `STREAK_7` … `STREAK_100`, and `ref` the period key. A day's first `LEVEL_UP` keeps `ref ''`, the next ones get `to:<level>`. **Fix for spec 001's boost path:** the `LEVEL_UP` events an award causes were all `bonus:<award>`, which could never collide while one boost crossed at most one level; with cheaper levels they can, so their refs become `bonus:<award>` for the first and `bonus:<award>:to:<level>` for the rest.
6. **Persistence.** `HeroWriter.apply` also writes `hero_days.parts` (JSONB, stored not exposed) and one `xp_awards` row per bonus (`ON CONFLICT DO NOTHING`; the version compare-and-set already stops a day being settled twice, the ledger key is the second guard). `HeroRepository` reads and writes the `Progress` columns.
7. **Seed.** `HeroRules.seed` keeps flat 10 XP per day on the new curve and now initialises `Progress`: `welcomeLeft = max(0, 7 − seeded active days)`, and week/month counters from the seeded days of `lastDay`'s week and month.
8. **Inputs.** `HeroService.heroDays` already passes `DayCounts.kinds()` (spec 001); `HeroDay` is unchanged. The sign-up day and rest-day inputs stay.
9. **Migration `V12`.** Adds the `Progress` columns and `hero_days.parts`; rescales XP (`xp × (15 + 12·level) / (50·level)`, integer division, which keeps `xp < new cost`); rebuilds `week_start/week_active` and `month_start/month_active` from `hero_days` rows with `xp_gained > 0` in the same Monday-week or month as `last_evaluated_on`; replaces the XP CHECK. Existing heroes get `welcome_left = 0`.

## Changes by area

| Area | Change |
|---|---|
| Schema (`db/migration/`) | `V12__xp_v3_rules.sql`: `hero_state` + `welcome_left`, `comeback_left`, `missed_run` (INT NOT NULL DEFAULT 0, `>= 0`), `week_start`, `month_start` (DATE), `week_active`, `month_active` (INT NOT NULL DEFAULT 0, `>= 0`); `hero_days` + `parts JSONB`; the XP rescale; the XP CHECK swapped (the unnamed table CHECK of V5, found by name `hero_state_check` and asserted in the schema test). Applied migrations are not edited. |
| Backend (`src/main/`) | `hero/HeroRules` (cost, `dailyXp`, `evaluateDay`, `seed`, `addXp` refs), `hero/HeroState` (+`Progress`), `hero/HeroEvent` (no change; refs built by the rules), `hero/HeroWriter.apply` and `award` (parts, ledger rows, refs), `hero/HeroService` (seed progress; heroDays unchanged), `repository/HeroRepository` (Progress columns, `parts`, `SettledDay` + parts), `user/HeroResponse`/`HeroQueryService` (no change: they call `xpForNext`). |
| API contract (`docs/api/`, `web/lib/api/types.ts`, fixtures) | See below. |
| Web (`web/`) | `lib/hero.ts`: `activeDaysToLevel` → `xpToLevel` (exact XP left); `components/home/HomeCards.tsx` copy; `components/landing/data.ts` blurb; `lib/api/fixtures.test.ts` invariants (`xp_for_next = 15 + 12 × level`, `xp < xp_for_next`, `xp_days[].xp ≥ 0` no longer 0 or 10); `lib/hero.ts` `eventText` for the new `XP_BONUS` types (labels for `WEEKLY`, `MONTHLY`, `STREAK_n`). |
| Config / infra / CI | none |
| Docs (`AGENTS.md` index, `docs/`) | Index: rules, V12, tests; `docs/api/contract.md`. |

### Contract diff

- `GET /api/user/hero`: `xp_for_next` is `15 + 12 × level` (was `50 × level`); `xp` stays progress inside the level, `0 ≤ xp < xp_for_next`. No field added.
- `GET /api/user/hero/events`: `xp_days[].xp` is the day's real daily XP (an integer ≥ 0, no longer only 0 or 10) and **excludes** bonuses and awards; `XP_BONUS` gains the `type` values `WEEKLY`, `MONTHLY`, `STREAK_7`, `STREAK_14`, `STREAK_30`, `STREAK_60`, `STREAK_100` (xp 20, 100, 25, 50, 100, 200, 300); a day can have several `LEVEL_UP` events (one per level, oldest level first).
- `GET /api/leaderboard`: `xp` is still progress inside the level; only the numbers in the fixture change.
- Fixtures: `hero.json` (`xp_for_next 99`, `xp` 140 → 39), `hero-variants.json` (`xp_for_next` per variant: 111, 27, 51, 147, 207), `hero-events.json` (daily XP values such as 11 and 21, plus a weekly and a streak bonus), `leaderboard.json` (xp rescaled with the same formula: 500 → 130, 300 → 82, 140 → 39, 120 → 37, 10 → 5), all mirrored into `web/public/fixtures/`.

## Alternatives considered

| Option | Why not |
|---|---|
| Compute weekly/monthly counts from `daily_contributions` while settling | Catch-up over several days would need the counts as of each day and the rest-day masks per day; counters in the state make the pure rules self-contained and `evaluateDays` trivially equal to one-by-one. |
| A table of per-period flags instead of counters | More rows for the same facts; the ledger already holds "paid once per period". |
| Reset existing XP to 0 | Rejected by the developer: everyone loses partial progress and Arena ties appear. |
| Replay `hero_days` through the new rules for existing heroes | Past kinds and contribution counts are not stored, so the replay would be wrong; and it would burst-level every user. |
| Expose the breakdown in `xp_days` now | It belongs with the UI that shows it (#95) and is an additive contract change of its own; storing it now loses nothing. |
| A fixed "typical day XP" for the Home estimate | A guess that drifts with the streak; the exact XP to go is always true. |

## Risks

- **Migration on the live Neon DB.** One transaction on a small table. The XP rescale is **not reversible** (integer division loses at most one XP per hero). Mitigation: take a Neon branch or restore point before the release (the PR says so); no other column is dropped.
- **Behaviour change for everyone.** XP per day roughly doubles to quadruples and levels get much cheaper: heroes will level quickly, and the Arena ranks by level then XP, so early on the board reshuffles. Accepted by the design (#80); announce it in the release notes.
- **A big first night.** Heroes pending several due days settle them in one catch-up with the new rules; multiple level-ups at once are expected and each has its own event.
- **Level-up events collide** on `(user, type, day, ref)` if refs repeat: covered by the ref scheme and a test with a three-level day.
- **Web build skew.** The old web build's `activeDaysToLevel` divides by 10 and `hero.test`/fixtures assume `50 × level`; the new web and backend ship together (web first, as before: the new `XP_BONUS` type labels fall back to a generic line, the Journal does not break).
- **Rate limits and GitHub cost:** none added (the kinds were fetched in spec 001).
- **Performance:** the rules stay O(days); the migration touches one row per hero.

## Test strategy

| AC | Test |
|---|---|
| AC1 | `HeroRulesTest` (daily XP: worked examples, multiplier table, cap, depth, variety) |
| AC2 | `HeroRulesTest` (welcome 1–7, multiplied, seeded days, rest day) |
| AC3 | `HeroRulesTest` (comeback: exactly 3 boosted days, rest days neutral) |
| AC4 | `HeroRulesTest` (week boundary, rest days in the week, month 19 vs 20, a zone ahead of UTC, milestones 6/7/8 and a rebuilt streak, bonuses unmultiplied) |
| AC5 | `HeroRulesTest` (three-level day, a boost crossing levels), `HeroAwardIT` (distinct event refs) |
| AC6 | `HeroRulesTest` (cost, cumulative table, `seed` for 0, 3, 90 days), `HeroSchemaIT` (the new CHECK accepts exactly what `HeroState` accepts) |
| AC7 | `HeroRulesTest` (`evaluateDays` equals one-by-one over a month with a rest day, a missed run and a milestone), `HeroServiceTest` |
| AC8 | `HeroMigrationIT` (rows inserted with the old shape, V12 applied by the test's own migration step or by replaying its SQL, XP fractions, counters, CHECK) |
| AC9 | `HeroSettleIT` on Postgres (a catch-up writes parts, ledger rows and events once; a second run writes nothing) |
| AC10 | `PaceTest` (pure simulation) |
| AC11 | `HeroApiTest` (strict against the fixtures), `ApiContractIT`, web `fixtures.test.ts`, `hero.test.ts`, `npm run build` |
