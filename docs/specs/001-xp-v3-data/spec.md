# 001 · XP v3 data: peak level, contribution kinds, XP awards ledger

- **Status:** Implemented
- **Branch:** `spec/001-xp-v3-data`
- **Date:** 2026-11-29
- **Issues:** #82 (peak level), #83 (per-kind counts), #87 (ledger and one-time boosts). Umbrella #80; decisions in #81.

## Problem

XP v3 and the gear progression need data the backend does not hold today. Gear must follow the highest level a hero reached, but only the current level is stored, so a level-down would strip items. The new daily score needs the kind of contribution (commit, PR, review, issue) and the calendar gives only a total per day. One-time XP for setup actions and firsts needs a record of what was already paid, or a user could earn it again by toggling a setting.

This spec adds that data and the mechanics around it. It does **not** change how a day is scored or what a level costs: those are the next specs (#84, #85, #86).

## Behaviour

**Peak level (#82).** The hero keeps `peak_level`, the highest level ever reached. It rises with a level-up and never falls with a level-down. `GET /api/user/hero` returns it. `level` still drives the badge and the Arena.
- Before: a level-down loses the information that the hero was ever higher.
- After: Lv12 → Lv11 leaves `peak_level = 12`; reaching Lv13 later makes it 13. A seeded hero has `peak_level = level`. Existing heroes get `peak_level = level` (decision 6 in #81: grandfathered).

**Contribution kinds (#83).** For today and yesterday (in the user's zone) every activity refresh and full sync also stores four counters per day: commits, pull requests, reviews, issues. Older days keep zeros, meaning "unknown" (variety 0; depth comes from the calendar total). The hero rules receive these counts as input; settling stays a pure function and never calls GitHub. A merged-PR fact and a review fact are read from the sync for the awards below. Private repos follow the existing `include_private` behaviour.

**XP awards ledger (#87).** Setup actions and firsts pay XP once per user, ever, recorded in `xp_awards` with a unique key per user and award:

| Award | XP | Paid when |
|---|---|---|
| `ARENA_ON` | 40 | "Show me in the Arena" is on |
| `ALERTS_ON` | 20 | email alerts are on |
| `CLASS_CONFIRMED` | 15 | any successful `PUT /hero/class` (picking, confirming, or going back to the top score), or a class already chosen |
| `REST_DAYS_SET` | 10 | rest days differ from the default (none) |
| `FIRST_MERGED_PR` | 25 | the user has a merged PR |
| `FIRST_REVIEW` | 25 | the user has given a review |

The streak multiplier does not apply. An award that is paid adds its XP to the hero in the same transaction (a boost can cross one or more levels), records an `XP_BONUS` event `{type, xp}`, and a `LEVEL_UP` event for each level crossed. Turning a setting off and on again pays nothing more, and nothing is ever taken back. Users who already satisfy a condition when this ships are paid once, quietly, on the next hero evaluation (decided: backfill). The ledger key also fits the recurring bonuses of #86 later (`weekly:2026-W48`, `streak:30:<run start>`), but those are not paid here.

## Acceptance criteria

- [x] AC1: A hero at Lv12 with peak 12 that drops to Lv11 has `peak_level = 12`; a later level-up beyond 12 raises it. `HeroRulesTest` covers level-up, level-down and level-up again.
- [x] AC2: Seeding gives `peak_level = level`; the migration sets `peak_level = level` for every existing hero.
- [x] AC3: `GET /api/user/hero` returns `peak_level`; contract, fixtures, `hero-variants.json` and `web/lib/api/types.ts` agree and the contract tests pass.
- [x] AC4: A refresh stores commit, PR, review and issue counts for today and yesterday from one extra GraphQL call per day; a day with 1 commit and 1 review stores `commit=1, review=1` and has 2 kinds. A failed call leaves the stored counts as they were.
- [x] AC5: `HeroDay` carries the counts; a day outside the scan window has zero kinds and still counts as active from the calendar total. `evaluateDay` stays pure and its results for existing inputs do not change.
- [x] AC6: Each award pays once: a second call is a no-op, the award survives the setting going off and on, and two concurrent calls pay once.
- [x] AC7: A paid award adds XP to the hero atomically with its ledger row and its `XP_BONUS` event; a boost that crosses a level emits `LEVEL_UP` and raises `peak_level`; a boost never overwrites a day settled at the same moment (no lost XP).
- [x] AC8: Two awards on the same day each keep their own event (`hero_events` no longer collides on type and day).
- [x] AC9: Existing users who already satisfy a condition are paid once on the next evaluation, and not again.
- [x] AC10: `./mvnw verify` passes; `ApiContractIT` and the sync tests still pass; no migration edits an applied one.

## Out of scope

- The new daily XP formula, level cost `15 + 12n`, recurring bonuses, comeback multiplier (#84, #85, #86), and the matrix of rule tests (#89). Boosts here use the current `xpForNext`.
- Any web UI: the gear renderer, toasts, the Journal breakdown (#91–#96). The web only gets the new type and field.
- Per-kind counts for days older than yesterday.
- PR size or commit-message XP.

## Open questions

Decided with the developer on 2026-11-29: backfill existing users once; add a `ref` to the event key.
Assumptions to confirm at approval (cheap to change now, costly later):
1. **First review** is read from the last year of activity (the year-wide totals already fetched), not full history.
2. **`CLASS_CONFIRMED` for existing users** is backfilled when `chosen_archetype` is set; a user following the top score with no PUT yet is not paid until they confirm.
3. **`XP_BONUS` is a new event type.** The web Journal's `eventText` (`web/lib/hero.ts`) switches on `type` with no default branch, so it must learn `XP_BONUS` in this same PR (plain text line; the toasts and the breakdown stay in #95). The Vercel web app must be deployed **before** the backend that emits the event, or the old web build meets a type it can't render.
