# 008 · Tasks

One task per commit. Implement only after approval. Tick each box once its checks pass.

## T1 · Model XP feedback from the API

- [x] Extract shared award reasons and add pure award identity, ordering, eligibility and XP breakdown formatting with focused tests.
- **Files** `web/lib/hero.ts`, `web/lib/xp-feedback.ts`, `web/lib/xp-feedback.test.ts`
- **Check** `cd web && npm test -- lib/xp-feedback.test.ts lib/hero.test.ts`
- **Covers** AC1–AC2 data cases.

## T2 · Show the bonus queue after the level-up

- [x] Place feedback in the game shell, link it to the Home celebration and verify replay, ordering, reduced motion and focus behaviour.
- **Files** `web/components/game/GameShell.tsx`, `web/components/game/HeroFeedback.tsx`, `web/components/home/HomeView.tsx`, `web/lib/use-hero-feedback.ts`, `e2e/specs/stubbed/xp-feedback.spec.ts`
- **Check** `cd e2e && npm run test:web -- --project=stubbed specs/stubbed/{xp-feedback,level-up}.spec.ts`
- **Covers** AC2, AC3 and the toast portion of AC5.

## T3 · Explain recent XP in the Journal

- [ ] Show settled daily XP and its optional details with an independent query status.
- **Files** `web/components/journal/JournalScreen.tsx`, `web/components/journal/XpHistory.tsx`, `e2e/specs/stubbed/xp-feedback.spec.ts`
- **Check** `cd e2e && npm run test:web -- --project=stubbed specs/stubbed/xp-feedback.spec.ts -g Journal`
- **Covers** AC1 and the disclosure portion of AC5.

## T4 · Show unclaimed Settings rewards

- [ ] Label remaining Arena and email-alert rewards and refresh events after successful preferences writes.
- **Files** `web/components/settings/Settings.tsx`, `web/lib/queries.ts`, `e2e/specs/stubbed/xp-feedback.spec.ts`
- **Check** `cd e2e && npm run test:web -- --project=stubbed specs/stubbed/xp-feedback.spec.ts -g Settings`
- **Covers** AC4.

## Final task · Verify and prepare for review

- [ ] Run web lint, tests and build, plus the mock and stubbed browser suites.
- [ ] Attach 375 px and 1280 px captures of the changed UI, list evidence in the PR, and set the spec status to Implemented.
