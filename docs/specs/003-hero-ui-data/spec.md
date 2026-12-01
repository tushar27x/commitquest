# 003 · Hero API data for the gear and level-up UI

- **Status:** Implemented
- **Branch:** `spec/003-hero-ui-data`
- **Date:** 2026-12-01
- **Issues:** #95 (XP breakdown and unclaimed boosts: the data half), #89 (test matrix audit). Umbrella #80.
- **Builds on:** spec 001 (`xp_awards` ledger, `peak_level`) and spec 002 (`hero_days.parts`, recurring bonuses).
- **Followed by:** the web specs for gear (#91, #93, #94) and for the level-up moment, XP toasts and Journal breakdown (#92, #95). They need nothing else from the backend.

## Problem

The remaining gear and level-up UI is almost all web work, but two things it needs are stored and not served:

1. **Why a day was worth what it was.** The Journal is meant to show "base 10, depth +3, variety +3, welcome, ×1.33" for each day. Spec 002 stores this breakdown in `hero_days.parts`, but `GET /api/user/hero/events` returns only `{on_date, xp, streak}` per day.
2. **Which one-time boosts are already paid.** Settings is meant to show "+40 XP, one time" next to the Arena and alerts switches while that boost is unclaimed. The `xp_awards` ledger knows, but no endpoint says. The web can't infer it: a one-time award stays paid after the switch is turned off and on again, and `GET /hero/events` only covers a window of days, so an old `XP_BONUS` event may be out of it.

Also, issue #89 (the `HeroRules` test matrix) is still open, though specs 001 and 002 wrote most of its cases.

Everything else the UI needs already exists: `peak_level` (gear), `level`, `xp`, `xp_for_next` (the next-item teaser's XP left), the `LEVEL_UP` and `XP_BONUS` events. Gear is a pure function of `peak_level`, so its tables belong to the web (`web/lib/gear.ts`), not the API. Whether a level-up was already seen is tracked in the browser, not on the server (decided with the developer, 2026-12-01).

## Behaviour

**1. `xp_days[].parts`.** Each row of `xp_days` in `GET /api/user/hero/events` gets a `parts` field:

| Field | Meaning |
|---|---|
| `base` | 10 for any contribution |
| `depth` | +0, +3, +6 or +10 from the day's contribution count |
| `variety` | +3 per kind beyond the first, at most +9 |
| `welcome` | +10 on a welcome day, else 0 (added after the cap) |
| `multiplier` | the streak multiplier that applied, 1.0 to 2.0 (a comeback day shows the 1.5 that was used) |
| `comeback` | true when the 1.5× comeback multiplier was the one used |
| `total` | the day's XP; always equals `xp` on the same row |

`parts` is **null** when the day gave no XP, for days seeded at the first login (flat 10 XP, no breakdown) and for days settled before spec 002 (V12 added the column without a backfill). The UI shows only the total for those. Existing fields don't change.

**2. `claimed_awards`.** `GET /api/user/hero` gets `claimed_awards`: the one-time award types already paid to the user, a list of strings from `ARENA_ON`, `ALERTS_ON`, `CLASS_CONFIRMED`, `REST_DAYS_SET`, `FIRST_MERGED_PR`, `FIRST_REVIEW`, in that order, empty for a user with none. Recurring bonuses (`WEEKLY`, `MONTHLY`, `STREAK_n`) are never listed: they repeat per period and have no "unclaimed" state. An award stays listed when its setting is turned off again. The amounts stay documented in the contract (40, 20, 15, 10, 25, 25); the response doesn't repeat them.

**3. Test matrix (#89).** A mapping from each of the 13 cases in #89 to the test that covers it, written in the PR. A case with no test gets one. If everything is covered the PR says so, and #89 is closed with the table as evidence.

Nothing about XP, levels, the schema or any rule changes.

## Acceptance criteria

- [ ] AC1: a day settled by the current rules has `parts` with the seven fields, and `parts.total == xp`. An unrecorded `parts` (a zero-XP day, a seeded day, a day from before V12) comes back as `null`, not as an empty object or zeros.
- [ ] AC2: a comeback day shows `comeback: true` and `multiplier: 1.5`; a welcome day shows `welcome: 10`.
- [ ] AC3: `GET /hero` has `claimed_awards`; it is `[]` for a user with no awards, lists a paid award, keeps it after the setting is turned off, and leaves out `WEEKLY`, `MONTHLY` and `STREAK_n` rows of the same ledger.
- [ ] AC4: the contract (`docs/api/contract.md`), both fixture folders, `web/lib/api/types.ts` and the OpenAPI schema describe the two new fields, and `ApiContractIT`, `HeroQueryServiceTest` and `HeroApiTest` compare real responses with the fixtures strictly.
- [ ] AC5: the web still builds and its fixture tests pass with the new fields (the UI that shows them is not in this spec).
- [ ] AC6: every case of #89 maps to a named test in the PR description.

## Out of scope

- Any web UI: Journal breakdown, Settings hints, toasts, gear, level-up (the next specs).
- A server-side "seen level-ups" marker, per-slot equip fields (#96), a gear or item endpoint.
- Backfilling `parts` for old days, or reconstructing it from `daily_contributions`.
- New XP rules or a change to the stored `parts` shape.

## Open questions

None blocking. Stated assumptions:

- `claimed_awards` sits on `GET /hero`, not on `GET /preferences`: it is hero progress, and the web already loads the hero on every game screen. Settings reads it from there.
- `claimed_awards` lists claimed types rather than unclaimed ones with amounts, so the response stays a plain fact and the client decides what to promote.
