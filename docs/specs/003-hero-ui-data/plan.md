# 003 · Plan

## Approach

Two additive read-side changes and an audit; no schema change, no rule change.

**`parts` on `xp_days`.** `HeroRepository.findDays` already reads `hero_days.parts` into `SettledDay.parts` (`Map<String, Object>`, null when absent), and `HeroWriter.partsOf` defines its stored shape: `base, depth, variety, welcome, multiplier, comeback, total`. `HeroQueryService.events` builds `HeroEventsResponse.XpDay(onDate, xp, streak)` from `SettledDay` and drops `parts`. The change adds a typed nested record `Parts` to `XpDay`, mapped from that stored map, and null stays null. A typed record (not a raw map) gives the OpenAPI schema and the strict fixture test real field types. Seeded days have `parts` null already (`HeroRules.seed` pays flat 10, no `XpParts`); pre-V12 rows have a null column.

**`claimed_awards` on `GET /hero`.** `XpAwardsRepository.findTypes(userId)` returns every ledger type for the user, which also holds recurring period keys. `HeroQueryService` gets the repository injected, intersects the result with the six `XpAwards.Award` names and returns them in enum order. No new SQL, no new method on the repository. `HeroQueryService.hero` is already `@Transactional(readOnly = true)`, one extra indexed read by `(user_id, type)`.

**Fixtures.** `HeroQueryServiceTest` replays the fixture story through the real rules and expects the exact fixture JSON, so the new `parts` values in `hero-events.json` are produced by the code, not typed by hand: run the test, review the diff against the rules (welcome 10 on the first 7 days, multiplier by streak), copy the result into `docs/api/fixtures/` and `web/public/fixtures/` (identical folders today).

**#89.** Audit only: read `HeroRulesTest`, `PaceTest`, `XpAwardsTest`, `HeroSettleIT` and `HeroAwardIT`, map the 13 cases, add tests for gaps. A first pass over the test names shows cases 1 to 12 covered (the worked examples, cap and depth, welcome, multiplier edges and the rest-day pause, comeback, weekly, monthly and streak bonuses, one-time awards staying paid, multi-level days, the level-cost table, `peak_level` on a level-down, the three seed sizes, catch-up equals one-by-one) and case 13 covered by `PaceTest` (Lv5 within 10 days, Lv15 in 60 to 80 for a 5-days-a-week user). The audit confirms this or finds the gaps; I won't claim it before reading the assertions.

## Changes by area

| Area | Change |
|---|---|
| Schema (`db/migration/`) | None |
| Backend (`src/main/`) | `user/HeroEventsResponse`: `XpDay` gets `Parts parts` (nested record, snake_case, nullable) with `@Schema` text. `user/HeroResponse`: new last field `List<String> claimedAwards`. `user/HeroQueryService`: inject `XpAwardsRepository`; map `SettledDay.parts` to `Parts`; compute `claimed_awards` from the ledger. No change to `HeroWriter`, `HeroRules`, repositories |
| API contract | See the diff below |
| Web (`web/`) | `lib/api/types.ts` only: `XpDay.parts: XpParts \| null` and `Hero.claimed_awards: OneTimeAward[]`. `web/public/fixtures/` copies. No UI |
| Config / infra / CI | None |
| Docs | `docs/api/contract.md` (hero and events sections). `AGENTS.md` index line for `GET /api/user/hero` and `/hero/events`. Tick #89 in the PR |

### Contract diff

`GET /api/user/hero` gains, after `needs_reauth`:

```json
"claimed_awards": ["ARENA_ON", "CLASS_CONFIRMED"]
```

`GET /api/user/hero/events`, each `xp_days` row gains `parts`:

```json
{ "on_date": "2026-09-16", "xp": 21, "streak": 4,
  "parts": { "base": 10, "depth": 3, "variety": 3, "welcome": 10, "multiplier": 1.0, "comeback": false, "total": 26 } }
```

(illustrative values; the real ones come from the replayed story). `parts` is `null` for zero-XP days, seeded days and days before spec 002. Both changes are additive: older clients ignore them.

## Alternatives considered

| Option | Why not |
|---|---|
| `claimed_awards` on `GET /preferences` | The data is hero progress, and Settings already loads the hero. A second source for the same ledger fact adds a query to a screen that doesn't need it |
| Return unclaimed awards with their XP amounts | Repeats the amounts the contract already documents, and the web needs a title per type anyway. A list of claimed types is a plain fact |
| Derive "claimed" in the web from `XP_BONUS` events | Wrong: events are windowed (`?days=`), and the old event may be out of it |
| Expose `parts` as a free-form map | The strict fixture test and the OpenAPI schema can't check it, and a future shape change would go unnoticed |
| Backfill `parts` for old days from `daily_contributions` | The kinds are only known for the last days (spec 001), so it would be partly invented. Null is honest |
| A server-side "last seen level-up" field | Needs a column and a write path for a cosmetic replay; the browser can remember it. Revisit if replays across devices annoy |

## Risks

- **Fixture drift:** the fixture, the web copy and the tests must change together; `ApiContractIT` and `HeroQueryServiceTest` catch a mismatch, and `fixtures.test.ts` in the web checks the copy.
- **Strict clients:** a client that rejects unknown fields would break. The only client is our web app, updated in the same PR; the contract says new fields are additive.
- **Ledger read on every hero fetch:** one small indexed query on a screen polled by the web. Acceptable; the ledger is at most 6 + recurring rows per user, and the query is already used by evaluation.
- **Data:** none written, nothing migrated, no change to the live DB. Rollback is redeploying the previous image.

## Test strategy

| AC | Test |
|---|---|
| AC1, AC2 | `HeroQueryServiceTest` (replays the story; the fixture holds a welcome day, a multiplier day, a comeback day if the story has one, and a day with `parts: null`); a unit case for the `Parts` mapping with a null map |
| AC3 | `HeroQueryServiceTest` with `InMemoryXpAwardsRepository` (none, one paid, a recurring key present, setting off after payment); `HeroAwardIT` gets one assertion through the real ledger and the real endpoint |
| AC4 | `HeroApiTest` (strict against both fixtures), `ApiContractIT` shape rules for `$.xp_days[].parts` (nullable) and `$.claimed_awards`, `OpenApiDocsTest` |
| AC5 | `cd web && npm run lint && npm test && npm run build` (`fixtures.test.ts` reads the copies) |
| AC6 | The mapping table in the PR, with a new test for any gap |

Checks before the PR: `./mvnw verify` (Docker) and the web commands above. No UI changes, so no screenshots or e2e run beyond a quick `npm run test:mock` in `e2e/` to confirm the fixtures still load.
