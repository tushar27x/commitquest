# 001 · Tasks

One task = one commit. Do them in order. Tick the box when the check passes.
Branch `spec/001-xp-v3-data`; the three documents are the first commit.

## T1 · Migration V11

- [x] **Goal:** the schema for peak level, version, kind counts, the ledger and the event key, with existing heroes backfilled.
- **Files:** `src/main/resources/db/migration/V11__xp_v3_data.sql`, `src/test/java/com/tushar27x/insightshub/it/HeroSchemaIT.java`
- **Check:** `./mvnw -q verify -Dit.test=HeroSchemaIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC2, AC8, AC10

## T2 · Peak level in the rules (tests first)

- [x] **Goal:** `HeroState.peakLevel`, `evaluateDay` and `seed` keep it, new pure `HeroRules.addXp` with the multi-level loop.
- **Files:** `hero/HeroState.java`, `hero/HeroRules.java`, `HeroRulesTest`, and the tests that build a `HeroState`
- **Check:** `./mvnw -q test -Dtest='HeroRulesTest,DueDaysTest,HeroViewTest'`
- **Covers:** AC1, AC2, AC5

## T3 · Peak level and version in storage and `GET /hero`

- [x] **Goal:** `HeroRepository` reads and writes `peak_level`; `HeroResponse` returns `peak_level`. (The `version` compare-and-set moves to T7, where the award race exists; T1 already raises `version` on every state update. The `peak_level` fixture entries are done here because `HeroApiTest` compares strictly with them; T4 does the contract text, the web copies and the types.)
- **Files:** `repository/HeroRepository.java`, `user/HeroResponse.java`, `user/HeroQueryService.java`, `HeroRepositoryIT`, `HeroApiTest`, `HeroQueryServiceTest`
- **Check:** `./mvnw -q test -Dtest='HeroApiTest,HeroQueryServiceTest'` then `./mvnw -q verify -Dit.test=HeroRepositoryIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC1, AC2, AC3

## T4 · Contract, fixtures and web types for `peak_level`

- [x] **Goal:** the contract, `docs/api/fixtures/`, `web/public/fixtures/` and `web/lib/api/types.ts` carry `peak_level`; the strict contract tests agree.
- **Files:** `docs/api/contract.md`, `docs/api/fixtures/hero.json`, `docs/api/fixtures/hero-variants.json`, `web/public/fixtures/hero.json`, `web/public/fixtures/hero-variants.json`, `web/lib/api/types.ts`, `ApiContractIT`
- **Check:** `./mvnw -q test -Dtest=HeroApiTest` and `cd web && npm run lint && npm test && npm run build`
- **Covers:** AC3

## T5 · Per-kind counts: GraphQL, storage, scanner (tests first)

- [x] **Goal:** `day-contributions.graphql`, `GitHubGraphQlClient.countKinds`, `upsertKindCounts` and reading the kinds in `findCounts`, `KindScanner`, `kind-days` property.
- **Files:** `graphql/day-contributions.graphql`, `github/GitHubGraphQlClient.java`, `github/model/*`, `repository/DailyContributionsRepository.java`, `sync/KindScanner.java`, `sync/SyncProperties.java`, `application.yml`, their tests
- **Check:** `./mvnw -q test -Dtest='GitHubGraphQlClientTest,KindScannerTest,DailyContributionsRepositoryTest'` then `./mvnw -q verify -Dit.test=DailyContributionsRepositoryIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC4

## T6 · Kinds through sync and into `HeroDay`

- [x] **Goal:** `SyncService.writeActivity` runs the kind scan (full sync, resync and refresh); `HeroDay` carries the counts; zeros outside the window.
- **Files:** `sync/SyncService.java`, `hero/HeroDay.java`, `hero/HeroService.java`, `SyncServiceTest`, `ScheduledSyncTest`, `HeroServiceTest`
- **Check:** `./mvnw -q test -Dtest='SyncServiceTest,ScheduledSyncTest,HeroServiceTest,HeroJobTest'`
- **Covers:** AC4, AC5

## T7 · Awards: pure rules and the writer (tests first)

- [x] **Goal:** the `version` compare-and-set on `updateState` and the award update; `XpAwards.due`, `XP_BONUS` event with `ref`, `XpAwardsRepository`, `HeroWriter.award` in one transaction with the version compare-and-set.
- **Files:** `hero/XpAwards.java`, `hero/HeroEvent*.java`, `repository/XpAwardsRepository.java`, `repository/HeroRepository.java` (event `ref`), `hero/HeroWriter.java`, `XpAwardsTest`, `it/HeroAwardIT.java`
- **Check:** `./mvnw -q test -Dtest=XpAwardsTest` then `./mvnw -q verify -Dit.test='HeroAwardIT,HeroRepositoryIT' -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC6, AC7, AC8

## T8 · Wire the awards: settings, class, sync facts, backfill

- [x] **Goal:** Arena, alerts, rest days, class, first PR and first review pay at the moment they happen; the hero evaluation backfills what is already true. Adds `totalPullRequestReviewContributions` and `mergedPullRequests` to `user-insights.graphql`.
- **Files:** `user/PreferencesService.java`, `user/PreferencesWriter.java`, `user/HeroClassService.java`, `sync/SyncService.java`, `hero/HeroService.java`, `graphql/user-insights.graphql`, `github/model/GitHubUser.java`, `PreferencesServiceTest`, `HeroClassServiceTest`, `HeroServiceTest`, `HeroAwardIT`
- **Check:** `./mvnw -q test -Dtest='PreferencesServiceTest,HeroClassServiceTest,HeroServiceTest,SyncServiceTest'` then `./mvnw -q verify -Dit.test=HeroAwardIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC6, AC7, AC9

## T9 · Contract for `XP_BONUS`

> Landed in the same commit as T8: once the awards are wired, `ApiContractIT`'s story emits `XP_BONUS`, so the contract, fixture and web must change with it to keep every commit green.

- [x] **Goal:** the events contract, fixture story and `types.ts` know `XP_BONUS`; `web/lib/hero.ts` `eventText` renders `XP_BONUS` and has a default branch for unknown types.
- **Files:** `docs/api/contract.md`, `docs/api/fixtures/hero-events.json`, `web/public/fixtures/hero-events.json`, `web/lib/api/types.ts`, `web/lib/api/fixtures.test.ts`, `web/lib/hero.ts` and `web/lib/hero.test.ts`, `ApiContractIT`
- **Check:** `cd web && npm run lint && npm test && npm run build`; `./mvnw -q verify -Dit.test=ApiContractIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC3, AC8

## Final task · Index and PR

- [x] `AGENTS.md` index updated: V11 in Resources, `hero/` (`XpAwards`, `peakLevel`), `sync/` (`KindScanner`), `repository/` (`XpAwardsRepository`), `insightshub.sync.kind-days`, tests
- [x] `spec.md` status set to `Implemented`; ticks above done
- [ ] Full checks run and listed in the PR: `./mvnw verify`; `cd web && npm run lint && npm test && npm run build`
- [ ] PR links the three documents, lists AC1–AC10 with evidence and the contract diff; closes #82, #83, #87 (not #81 or #80)
