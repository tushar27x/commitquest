# 001 · Plan

## Approach

Three small pieces on the existing hero pipeline, in dependency order.

1. **`peak_level`** lives on `hero_state` next to `level`. `HeroState` gets the field; `HeroRules.evaluateDay` sets `peak = max(peak, level)` where it changes the level; `seed` sets `peak = level`. `HeroRepository` reads and writes it; `HeroResponse` and `HeroQueryService` expose it.
2. **Per-kind counts** extend `daily_contributions` (four INT columns, default 0, written by a new upsert like `upsertBranchCounts`, never touching the other columns). A new `graphql/day-contributions.graphql` asks `contributionsCollection(from, to)` for the four `total*Contributions` counters of one `DayWindow` (the helper `BranchScanner` uses). A new `sync/KindScanner` (same shape as `BranchScanner`: per-day call, a failed day is skipped and logged) runs for the last `insightshub.sync.kind-days` days (default 2) from `SyncService.writeActivity`, the one place both `sync` and `refreshActivity` already pass through. `HeroDay` gains the four counts; `HeroService.heroDays` fills them from `DayCounts`. `evaluateDay` is not changed beyond reading no new input: variety and depth arrive with #84, so this spec only carries the data.
3. **Awards.** A pure `hero/XpAwards` (like `ClassSwitch`): `due(Facts, alreadyPaid)` returns the awards to pay, and `HeroRules.addXp(state, xp, date)` applies XP with the multi-level loop and returns the new state, `LEVEL_UP` events and the new peak. `HeroWriter.award(...)` is one transaction: `INSERT INTO xp_awards ... ON CONFLICT DO NOTHING`; only if a row was inserted, update `hero_state` and insert the `XP_BONUS` / `LEVEL_UP` events. Callers read facts and call it: `PreferencesService.update`/`PreferencesWriter.save` (Arena, alerts, rest days), `HeroClassService.change` (class, every success path including `Unchanged`), `SyncService` (merged PR and review facts), and `HeroService.evaluate`/`seedIfMissing` (the backfill: it checks the stored facts every evaluation, which is a cheap read and idempotent through the ledger).

**Concurrency.** Awards change `level`/`xp` without moving `last_evaluated_on`, so the existing compare-and-set on `last_evaluated_on` would not see an award that lands between the job's read and write, and the job would overwrite it. `hero_state` gets `version BIGINT NOT NULL DEFAULT 0`, incremented by every state update; `updateState` (settle) and the award update both compare-and-set on it. A lost race in settle writes nothing and the next run retries (the existing behaviour for `last_evaluated_on`); a lost race in an award rolls back the ledger row too (same transaction), so the award is paid on the next call or evaluation.

**Events key.** `hero_events` is unique on `(user_id, type, on_date)`, so two `XP_BONUS` on one day, or a boost `LEVEL_UP` next to the day's own, would drop the second. A new `ref VARCHAR(64) NOT NULL DEFAULT ''` joins the key: `XP_BONUS` uses the award type, a boost's `LEVEL_UP` uses `bonus:<award type>`, every existing event type keeps `''`. `HeroRepository.INSERT_EVENT`'s `ON CONFLICT` target becomes the four columns.

## Changes by area

| Area | Change |
|---|---|
| Schema (`db/migration/`) | `V11__xp_v3_data.sql`: `hero_state.peak_level INT NOT NULL`, backfilled `= level`, `CHECK (peak_level >= level)`; `hero_state.version BIGINT NOT NULL DEFAULT 0`; `daily_contributions` + `commit_count`, `pull_request_count`, `review_count`, `issue_count` (INT NOT NULL DEFAULT 0, `>= 0`); `xp_awards` (`id`, `user_id` → `users(github_id)` ON DELETE CASCADE like `hero_events`, `type VARCHAR(64)`, `xp INT CHECK (xp > 0)`, `awarded_at`, `UNIQUE (user_id, type)`); `hero_events`: `ref` column, drop `hero_events_user_id_type_on_date_key`, new unique `(user_id, type, on_date, ref)`, replace `hero_events_type_check` to add `XP_BONUS`. |
| Backend (`src/main/`) | `hero/HeroState` (+`peakLevel`), `hero/HeroRules` (`evaluateDay` peak, `seed` peak, new `addXp`), `hero/HeroDay` (+4 counts), new `hero/XpAwards`, `hero/HeroEventType` (+`XP_BONUS`), `hero/HeroEvent` (+`ref`), `hero/HeroWriter.award`, `hero/HeroService` (counts into `HeroDay`; backfill), `repository/HeroRepository` (peak, version, award insert, `ref`), new `repository/XpAwardsRepository` (JdbcTemplate, schema-qualified, like `HeroRepository`), `repository/DailyContributionsRepository` (`upsertKindCounts`, `findCounts` returns kinds), `github/GitHubGraphQlClient.countKinds` + `graphql/day-contributions.graphql` + model record, `graphql/user-insights.graphql` (+`totalPullRequestReviewContributions`, `mergedPullRequests: pullRequests(states: MERGED) { totalCount }`, no extra call), `sync/KindScanner`, `sync/SyncService.writeActivity` and the fact hand-off, `sync/SyncProperties` (+`kindDays`), `user/PreferencesService`+`PreferencesWriter`, `user/HeroClassService`, `user/HeroResponse` (+`peakLevel`), `user/HeroQueryService`. |
| API contract (`docs/api/`, `web/lib/api/types.ts`, fixtures) | See below. |
| Web (`web/`) | `lib/api/types.ts`, `public/fixtures/`, and `lib/hero.ts` `eventText` (an `XP_BONUS` line and a default branch). No component reads `peak_level` yet (that is #91). |
| Config / infra / CI | `insightshub.sync.kind-days` (default 2). No new env, secret or job. |
| Docs (`AGENTS.md` index, `docs/`) | Index: schema list (V11), `hero/`, `sync/`, `repository/`, config facts, tests. |

### Contract diff

- `GET /api/user/hero`: **add** `peak_level` (int, after `level`). `peak_level >= level`. Additive; the web ignores unknown fields, and the field is required in the fixtures. `docs/api/fixtures/hero.json` (`level: 7` → `peak_level: 7`), every entry of `hero-variants.json` that sets `level` also sets a `peak_level` that is at least it (the level-down variant `fainted` gets a higher peak), mirrored into `web/public/fixtures/`.
- `GET /api/user/hero/events`: **add** event type `XP_BONUS` with `details {type: string, xp: int}`. `LEVEL_UP` from a boost has the same `{from, to}` details. One `XP_BONUS` and the `LEVEL_UP` it causes are added to the 30-day fixture story; `lib/api/fixtures.test.ts` replays that story against the rules and is updated to count boost XP, so the story still ends exactly in `hero.json`.
- `types.ts`: `Hero.peak_level: number`; event `type` union gains `"XP_BONUS"` and its details type.
- No other endpoint changes. `GET /hero`'s `xp_for_next` is untouched (still `50 × level`; #85 changes it).

## Alternatives considered

| Option | Why not |
|---|---|
| Derive the peak from `hero_events` (`LEVEL_UP`/`LEVEL_DOWN`) | Events are a log with a 30-day window in the API and seeding writes none, so it can't be computed cheaply or for seeded heroes. A column is one read. |
| Store per-kind counts as JSONB on `daily_contributions` | Not queryable by the rules without parsing, and the four counters are fixed by GitHub's API. Columns match the table's style. |
| Fetch the kinds in the year query for all 365 days | One year-wide call gives totals, not per day. 365 calls per user is not affordable; two per refresh matches the branch scan. |
| Pay awards from the hero job only (no hooks in the settings services) | The user would wait up to an hour for the toast after turning the Arena on. The hooks pay at once; the job's backfill is the safety net, which makes both paths idempotent through the ledger. |
| Lock the hero row (`SELECT ... FOR UPDATE`) in settle | The settle read happens outside its transaction by design (slow reads outside, short write). A version column keeps that shape. |
| Skip `XP_BONUS` events and read the ledger | Rejected by the developer: the Journal and the digest read `hero_events`; one source is simpler. |

## Risks

- **Migrations on the live DB (Neon).** `V11` adds columns with defaults, a table, and swaps a unique constraint on `hero_events` and a CHECK. All run in one transaction on a small table; the application release and the migration go out together, and the old build would break on the new constraint name only if it ran against the new schema (it doesn't run alongside). Rollback is a forward migration; nothing destructive. Never edit V5 or V6.
- **`peak_level` backfill** is `level` for live heroes, as decided (grandfathered); it can only understate a past peak, which is harmless.
- **GraphQL cost.** Two extra calls per user per refresh (today, yesterday). The hourly job refreshes only due users, and `GitHubGraphQlClient` already logs the remaining rate limit; the log line for the new query is added so a spike shows. If it turns out costly, `kind-days: 1` is a config change.
- **Privacy.** Only four counts are stored; no names, titles or repo data. `contributionsCollection` has no privacy filter, same known limit as the calendar (AGENTS.md "Private repos"); the counts feed only the owner's hero.
- **Double payment.** Guarded by `UNIQUE (user_id, type)` plus `ON CONFLICT DO NOTHING` and by doing ledger and hero update in one transaction.
- **Backfill burst.** Existing users may gain up to 115 XP at once (40+20+15+10+25+25 minus what they lack) and a few level-ups with events. Accepted: decided in this spec. The events are dated the user's local day of the evaluation.
- **Unknown event type in clients.** `eventText` in `web/lib/hero.ts` is an exhaustive switch without a default, so an `XP_BONUS` reaching an old web build breaks the Journal. Mitigation: T9 adds the `XP_BONUS` case and a default branch; release order is web first, then the backend image (the PR says so).
- **Rate limits and cooldowns** (`PUT /preferences` 20/min) are unchanged; the award adds two small reads and one conditional write to a save.

## Test strategy

| AC | Test |
|---|---|
| AC1 | `HeroRulesTest`: level-up, level-down, level-up again; peak never falls; `addXp` raises the peak across levels |
| AC2 | `HeroRulesTest` (`seed`); `HeroSchemaIT` (V11 backfill and `peak_level >= level` CHECK); `HeroRepositoryIT` (round trip) |
| AC3 | `HeroApiTest` (strict against `hero.json`), `ApiContractIT` (shape), `HeroQueryServiceTest` (fixture story), `web` `fixtures.test.ts` and `npm run build` |
| AC4 | `GitHubGraphQlClientTest` (`MockRestServiceServer`, the 4 counters), `KindScannerTest` (a failed day is skipped), `DailyContributionsRepositoryIT` (upsert, columns independent, a calendar upsert doesn't zero them) |
| AC5 | `HeroRulesTest` (existing results unchanged with zero kinds), `HeroServiceTest` (`heroDays` fills counts; a day without a row is zeros) |
| AC6 | `XpAwardsTest` (pure `due`), `HeroAwardIT`: once, second call no-op, toggle off/on, two threads pay once |
| AC7 | `HeroAwardIT`: XP, ledger row and events in one transaction; a boost crossing a level; a settle racing an award loses nothing (version CAS); a failure mid-way rolls back the ledger row |
| AC8 | `HeroRepositoryIT`: two `XP_BONUS` one day both stored; old types still dedupe on a re-run |
| AC9 | `HeroServiceTest` + `HeroAwardIT`: backfill pays what is already true, once |
| AC10 | `./mvnw verify`; `cd web && npm run lint && npm test && npm run build` |
