# 006 · Plan

## Approach

Pending is a **display** state computed when `GET /hero` is answered, from what the endpoint already reads: `hero_state.last_evaluated_on`, the activity counts and the rest days. Nothing is stored and no job changes behaviour. The only new data on the wire is one more value of `week[].status`.

### Backend (`src/main/java/com/tushar27x/insightshub/`)

- `hero/WeekStatus.java`: add `PENDING` (JSON `pending`).
- `hero/HeroView.java`: `week(today, lastEvaluatedOn, active, restDay)`. For a past date: `active` → `ACTIVE`; else rest → `REST`; else `date.isAfter(lastEvaluatedOn)` → `PENDING`; else `MISSED`. Today and later are unchanged. The old three-argument signature goes away (its callers are `HeroQueryService` and `HeroViewTest`).
- `user/HeroQueryService.java`: pass `state.lastEvaluatedOn()`.
- `hero/HeroJob.java`: `settle` returns a per-hero outcome instead of only bumping counters, so `run` can collect the heroes skipped for a rejected token with their `firstDue`. The warning becomes one line: `Hero job: N of M heroes are waiting for a re-login: user 123 (since 2026-12-03), ...`. Ids only, never a token. A small pure helper builds the message, so it is unit tested.
- No schema change, no new endpoint.

### Contract

| File | Change |
|---|---|
| `docs/api/contract.md` | `week[].status`: add `pending` ("a past day after `last_evaluated_on` with no activity and not a rest day: not settled yet, no heart taken"); the `missed` row now says "settled with no activity, a heart was lost"; the `needs_reauth` row mentions the waiting days |
| `docs/api/fixtures/hero.json`, `hero-variants.json` | a variant `pending_days` (a hero settled up to Wednesday, today Friday, Wed `missed`, Thu `pending`); `hero.json` keeps its week |
| `web/public/fixtures/` | same files, mirrored |
| `web/lib/api/types.ts` | `WEEK_STATUSES` gains `"pending"` |
| contract tests | `HeroApiTest` (strict against `hero.json`) and `ApiContractIT` (enum check) learn the new value; a new case reads the `pending_days` variant |

The change is additive for the web (the only client). An older web build would not know `pending`; it is deployed from the same repo, so both ship together.

### Web (`web/`)

- `lib/hero.ts`: `WEEK_MARK.pending = "…"`, `WEEK_LABEL.pending = "waiting to be settled"`; `daysWaiting(hero)` returns the dates after `last_evaluated_on` up to yesterday (local, from `hero.today.date`), used by the banner.
- `components/home/HomeCards.tsx`: a cell style for `pending` (a neutral stone fill with a dashed outline, clearly not the red of `missed`).
- `components/game/StateCards.tsx`: `ReconnectBanner({ waiting })` adds the sentence when `waiting` has dates; `components/game/Screen.tsx` computes it from `hero.data` and passes it. Without `hero.data` (the 409-on-save path) the banner keeps its present text.
- `lib/hero.test.ts`: `weekCells` with `pending`; `daysWaiting` cases (none, one, several, across a month end).
- Mock mode: `?mock=pending_days`, and `?mock=needs_reauth` shows the new sentence.

## Alternatives considered

| Option | Why not |
|---|---|
| Compute pending in the web from `last_evaluated_on` | Two places would know the rule; the backend already owns `week` and its tests |
| Make `missed` mean "settled missed" and leave unsettled days as `future`/blank | A day that is over would look like it has not happened |
| Settle the day immediately for display (predict the heart loss) | Shows a heart loss the rules may still reverse when late GitHub data arrives within the 6-hour grace |
| Email or push the user when the hero pauses | Needs SMTP (not live) and a notification design; a separate spec |
| Settle in the login sync | Open question in the spec; widens the change |

## Risks

- **Enum growth:** any other reader of `week[].status` breaks on an unknown value. Only the web reads it; the OpenAPI schema (`OpenApiDocsTest`) is checked against the fixtures, so it must list `pending` (the enum is generated from `WeekStatus`).
- **Journal and Home disagree:** the Journal derives its own labels from events, not from `week`; no change there.
- **Spec wording on "waiting days"** counts days after `last_evaluated_on` up to yesterday, whether or not they are past the 6-hour grace. While the hero is paused that is the honest count; the text only shows when `needs_reauth` is true.
- Rollback: revert the commits; no data is touched.

## Test strategy

| AC | Test |
|---|---|
| AC1, AC2 | `HeroViewTest` (pure, no clock) |
| AC3 | `HeroApiTest`, `ApiContractIT`, `OpenApiDocsTest`, `web/lib/fixtures.test.ts` |
| AC4 | `web/lib/hero.test.ts` (mark and label) plus a screenshot |
| AC5 | `web/lib/hero.test.ts` (`daysWaiting`) plus screenshots of `?mock=needs_reauth` |
| AC6 | `HeroJobTest` (the message for two skipped heroes) |
| AC7 | Manual, screenshots at 375 and 1280 px (`?mock=pending_days`, `?mock=needs_reauth`) |
| AC8 | `./mvnw verify`, `cd web && npm run lint && npm test && npm run build` |
