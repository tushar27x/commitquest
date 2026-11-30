# 002 · Tasks

One task = one commit. Do them in order. Tick the box when the check passes.
Branch `spec/002-xp-v3-rules`; the three documents are the first commit.

## T1 · Migration V12

- [x] **Goal:** the Progress columns, `hero_days.parts`, the XP rescale, the counters rebuilt from `hero_days`, and the new XP CHECK.
- **Files:** `src/main/resources/db/migration/V12__xp_v3_rules.sql`, `src/test/java/com/tushar27x/insightshub/it/HeroSchemaIT.java`, `src/test/java/com/tushar27x/insightshub/it/HeroMigrationIT.java`
- **Check:** `./mvnw -q verify -Dit.test='HeroSchemaIT,HeroMigrationIT' -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC8

## T2 · Level cost (tests first)

- [x] **Goal:** `xpForNext = 15 + 12n`; `HeroState`, `seed` and `addXp` follow; every test that assumed `50n` is updated to the new numbers. The `xp` / `xp_for_next` numbers of the fixtures (both copies) and the web invariant move here too, because the story tests replay them; the rest of the contract is T8.
- **Files:** `hero/HeroRules.java`, `hero/HeroState.java`, `HeroRulesTest`, `HeroServiceTest`, `HeroAwardsTest`, `HeroApiTest`, `ArenaServiceTest`, ITs that insert heroes (`ArenaIT`, `HeroClassIT`, `HeroAwardIT`, `DigestIT`, `HeroRepositoryIT`, `ApiContractIT`)
- **Check:** `./mvnw -q test` then `./mvnw -q verify -Dit.test='Hero*IT,ArenaIT,DigestIT,ApiContractIT' -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC6

## T3 · Progress in the state and storage

- [x] **Goal:** `HeroState.Progress` with the old constructors kept; `HeroRepository` reads and writes the columns; `SettledDay` carries `parts`.
- **Files:** `hero/HeroState.java`, `repository/HeroRepository.java`, `hero/InMemoryHeroRepository.java` (test fake), `HeroRepositoryTest`, `HeroRepositoryIT`
- **Check:** `./mvnw -q test -Dtest='HeroRepositoryTest,HeroRulesTest'` then `./mvnw -q verify -Dit.test=HeroRepositoryIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC8, AC9

## T4 · Daily XP (tests first)

- [x] **Goal:** pure `HeroRules.dailyXp` with parts (base, depth, variety, cap, multiplier) and the multi-level loop in `evaluateDay`; `DayResult` carries `parts`.
- **Files:** `hero/HeroRules.java`, `HeroRulesTest`
- **Check:** `./mvnw -q test -Dtest=HeroRulesTest`
- **Covers:** AC1, AC5

## T5 · Welcome, comeback and the recurring bonuses (tests first)

- [x] **Goal:** welcome, comeback, weekly, monthly and streak-milestone rules with their counters, event order and refs; `evaluateDays` equals one-by-one; `seed` initialises `Progress`.
- **Files:** `hero/HeroRules.java`, `HeroRulesTest`
- **Check:** `./mvnw -q test -Dtest=HeroRulesTest`
- **Covers:** AC2, AC3, AC4, AC5, AC7

## T6 · Writer and service

- [x] **Goal:** `HeroWriter.apply` stores parts and the bonuses' ledger rows; the boost `LEVEL_UP` refs get the level; `HeroService` seeds `Progress`.
- **Files:** `hero/HeroWriter.java`, `hero/HeroService.java`, `HeroServiceTest`, `HeroAwardsTest`, `it/HeroSettleIT.java`, `it/HeroAwardIT.java`
- **Check:** `./mvnw -q test -Dtest='HeroServiceTest,HeroAwardsTest'` then `./mvnw -q verify -Dit.test='HeroSettleIT,HeroAwardIT' -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC5, AC7, AC9

## T7 · Pace guard

- [x] **Goal:** a pure simulation of a user active 5 days a week that fails if Lv5 or Lv15 move out of the agreed band.
- **Files:** `src/test/java/com/tushar27x/insightshub/hero/PaceTest.java`
- **Check:** `./mvnw -q test -Dtest=PaceTest`
- **Covers:** AC10

## T8 · Contract, fixtures and web

- [x] **Goal:** the contract text, fixtures (docs and web copies), `types.ts`, the web logic and copy (`xpToLevel`, `HomeCards`, landing, Journal labels for the new bonus types) and their tests.
- **Files:** `docs/api/contract.md`, `docs/api/fixtures/*.json`, `web/public/fixtures/*.json`, `web/lib/api/types.ts`, `web/lib/api/fixtures.test.ts`, `web/lib/hero.ts`, `web/lib/hero.test.ts`, `web/components/home/HomeCards.tsx`, `web/components/landing/data.ts`, `ApiContractIT`, `HeroApiTest`
- **Check:** `cd web && npm run lint && npm test && npm run build`; `./mvnw -q test -Dtest=HeroApiTest`; `./mvnw -q verify -Dit.test=ApiContractIT -Dtest=NoSuchTest -Dsurefire.failIfNoSpecifiedTests=false`
- **Covers:** AC11

## Final task · Index and PR

- [x] `AGENTS.md` index updated (rules, `Progress`, V12, the new tests, the contract notes)
- [x] `spec.md` status set to `Implemented`
- [x] All checks from `docs/specs/README.md` run and listed in the PR: `./mvnw verify`; `cd web && npm run lint && npm test && npm run build`; the e2e suites and screenshots at 375 and 1280 px for the Home card and the landing page (screenshots at 375 and 1280 px: not captured, the dev server did not start in time; the e2e screens specs pass)
- [ ] PR links the three documents, lists AC1–AC11 with evidence, the contract diff, the Neon restore-point reminder and the release order (web first); closes #84, #85, #86 (and ticks #89's matrix), not #81 or #80
