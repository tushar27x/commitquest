# 007 · Tasks

One task per commit. Implement only after approval. Tick each box once its check passes.

## T1 · Select gains and name earned items

- [x] Implement the pure event selection and unlock calculation, with tests first.
- **Files** `web/lib/level-up.ts`, `web/lib/level-up.test.ts` (reuses `web/lib/gear.ts`)
- **Check** `cd web && npm test -- lib/level-up.test.ts lib/gear.test.ts`
- **Covers** AC1–AC3 selection and gear cases.

## T2 · Wire the one-time Home celebration

- [x] Persist the per-account cursor, reconcile the two queries and render the level and earned items as an accessible HTML announcement. Cover baseline, return, refetch, reload, class/account changes and staggered responses.
- **Files** `web/lib/use-level-up.ts`, `web/components/home/HomeView.tsx`, `HeroScene.tsx`, `LevelUpMoment.tsx`, `web/lib/auth.ts`, `e2e/specs/stubbed/level-up.spec.ts`, `e2e/specs/mock/moods.spec.ts`
- **Check** `cd e2e && npm run test:web -- --project=stubbed specs/stubbed/level-up.spec.ts`
- **Covers** AC1–AC3 through Home.

## T3 · Draw the celebration and reduced-motion variant

- [x] Add the shared sequence, gear swap and slot sparkle. Add all eight class signatures and verify the static announcement with reduced motion.
- **Files** `web/components/home/LevelUpMoment.tsx`, `HeroFigure.tsx`, `web/lib/hero-canvas/level-up-fx.ts`, `web/app/scenes.css`, `e2e/specs/stubbed/level-up.spec.ts`
- **Check** `cd web && npm test -- lib/hero-canvas`. Run the stubbed level-up test and capture the 375 px and 1280 px views.
- **Covers** AC4–AC5.

## Final task · Verify and prepare for review

- [x] Run lint, test and build in `web/` and the mock and stubbed suites in `e2e/`. Record commands and results in the PR.
- [x] Attach the two viewport screenshots and list the evidence for each criterion. Set `spec.md` to Implemented.
