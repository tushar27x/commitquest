# 003 · Tasks

One task = one commit. Do them in order. Tick the box when the check passes.

## T1 · Audit the test matrix (#89)

- [x] **Goal:** map the 13 cases of #89 to existing tests by reading their assertions; add a test for any case with none.
- **Files:** `src/test/java/com/tushar27x/insightshub/hero/HeroRulesTest.java`, `PaceTest.java`, `XpAwardsTest.java` (only if a gap is found); the mapping goes in the PR text, not in the repo
- **Check:** `./mvnw -q test -Dtest='HeroRulesTest,PaceTest,XpAwardsTest'`
- **Covers:** AC6

## T2 · `parts` on `xp_days` (tests first)

- [x] **Goal:** `xp_days[].parts` is a typed record from the stored map, null when absent; `HeroQueryServiceTest` expects it for a welcome day, a multiplier day and a null day.
- **Files:** `src/main/java/com/tushar27x/insightshub/user/HeroEventsResponse.java`, `user/HeroQueryService.java`, `src/test/java/com/tushar27x/insightshub/user/HeroQueryServiceTest.java`
- **Check:** `./mvnw -q test -Dtest=HeroQueryServiceTest`
- **Covers:** AC1, AC2

## T3 · `claimed_awards` on `GET /hero` (tests first)

- [x] **Goal:** `HeroQueryService` reads the ledger, keeps the six one-time types in enum order and drops recurring keys; `HeroResponse` has the new field; callers and test constructors updated.
- **Files:** `user/HeroResponse.java`, `user/HeroQueryService.java`, `src/test/java/com/tushar27x/insightshub/user/HeroQueryServiceTest.java`, `HeroClassServiceTest.java` (constructor), `hero/XpAwards.java` (`claimed`), `hero.json` in both fixture folders (needed to keep the fixture-story test green); the `HeroAwardIT` assertion moves to T4 with the other contract checks
- **Check:** `./mvnw -q test -Dtest='HeroQueryServiceTest,HeroClassServiceTest'`
- **Covers:** AC3

## T4 · Contract, fixtures and types

- [x] **Goal:** the contract text, `hero.json` and `hero-events.json` in both fixture folders (events from the replayed story, reviewed against the rules), `hero-variants.json` if it lists hero shapes, `web/lib/api/types.ts` (`XpParts`, `OneTimeAward`, the two fields), and the contract tests.
- **Files:** `docs/api/contract.md`, `docs/api/fixtures/hero.json`, `docs/api/fixtures/hero-events.json`, `web/public/fixtures/` (same two), `web/lib/api/types.ts`, `src/test/java/com/tushar27x/insightshub/user/HeroApiTest.java`, `src/test/java/com/tushar27x/insightshub/it/ApiContractIT.java`, `src/test/java/com/tushar27x/insightshub/config/OpenApiDocsTest.java`
- **Check:** `./mvnw -q test -Dtest='HeroQueryServiceTest,HeroApiTest,OpenApiDocsTest'` then `cd web && npm run lint && npm test`
- **Covers:** AC4, AC5

## Final task · Index and PR

- [x] `./mvnw verify` passes (Docker running)
- [x] `cd web && npm run lint && npm test && npm run build` passes; `npm run test:mock` in `e2e/` still loads the fixtures
- [x] `AGENTS.md` index updated: the `GET /api/user/hero` and `/hero/events` lines mention `claimed_awards` and `xp_days[].parts`; "Last indexed" line extended for spec 003
- [x] `spec.md` status set to `Implemented`
- [x] PR from `spec/003-hero-ui-data` using `.github/pull_request_template.md`: criteria with evidence, commands and results, the contract diff, the #89 mapping table; no merge
