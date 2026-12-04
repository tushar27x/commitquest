# 006 · Tasks

One task = one commit. Do them in order. Tick the box when the check passes.

## T1 · `pending` in the week strip (backend)

- [x] **Goal:** `WeekStatus.PENDING` and `HeroView.week(today, lastEvaluatedOn, active, restDay)`; `HeroQueryService` passes `last_evaluated_on`. Tests first.
- **Files:** `src/test/java/.../hero/HeroViewTest.java`, `src/main/java/.../hero/WeekStatus.java`, `HeroView.java`, `user/HeroQueryService.java`
- **Check:** `./mvnw test -Dtest=HeroViewTest,HeroQueryServiceTest`
- **Covers:** AC1, AC2

## T2 · Contract, fixtures and types

- [ ] **Goal:** `pending` in `docs/api/contract.md`, the `pending_days` variant in both fixture folders, `WEEK_STATUSES` in `types.ts`, and the contract tests.
- **Files:** `docs/api/contract.md`, `docs/api/fixtures/hero-variants.json`, `web/public/fixtures/hero-variants.json`, `web/lib/api/types.ts`, `HeroApiTest`, `ApiContractIT`, `OpenApiDocsTest`
- **Check:** `./mvnw verify` and `cd web && npm test`
- **Covers:** AC3

## T3 · Hero job names the heroes it skips

- [ ] **Goal:** one warning line with user ids and each hero's oldest waiting day; a pure message builder with a test.
- **Files:** `src/main/java/.../hero/HeroJob.java`, `src/test/java/.../hero/HeroJobTest.java`
- **Check:** `./mvnw test -Dtest=HeroJobTest`
- **Covers:** AC6

## T4 · Pending cell and waiting days in the web

- [ ] **Goal:** mark, label and style for `pending`; `daysWaiting`; the Reconnect banner sentence.
- **Files:** `web/lib/hero.ts`, `web/lib/hero.test.ts`, `web/components/home/HomeCards.tsx`, `web/components/game/StateCards.tsx`, `web/components/game/Screen.tsx`
- **Check:** `cd web && npm run lint && npm test && npm run build`, then `/home?mock=pending_days` and `/home?mock=needs_reauth` at 375 and 1280 px
- **Covers:** AC4, AC5, AC7

## Final task · Index and PR

- [ ] `AGENTS.md` index: `WeekStatus` has `pending`; the hero job's warning names its heroes
- [ ] `spec.md` status set to `Implemented`
- [ ] Checks from the README run and listed in the PR (`./mvnw verify`, web lint, test, build)
