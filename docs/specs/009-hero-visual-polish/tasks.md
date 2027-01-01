# 009 · Tasks

One task per commit after approval.

## T1 · Clarify the Barbarian and Rogue flourishes

- [x] Adjust the two effects and capture the comparison at 375 px and 1280 px.
- **Files** `web/lib/hero-canvas/level-up-fx.ts`, `docs/specs/009-hero-visual-polish/review/`
- **Check** `cd e2e && npm run test:web -- --project=stubbed specs/stubbed/level-up.spec.ts`, plus the two class captures at both widths.
- **Covers** AC1.

## T2 · Refine Cleric shoulders and the mid-tier Rogue face

- [x] Change the two tier-specific drawings and verify the render boundaries and expected frame changes.
- **Files** `web/lib/hero-canvas/classes/cleric.ts`, `web/lib/hero-canvas/classes/rogue.ts`, `web/lib/hero-canvas/render.test.ts`, `web/lib/hero-canvas/parity.test.ts`, `web/lib/hero-canvas/polished-golden.json`, `docs/specs/009-hero-visual-polish/review/`
- **Check** `cd web && npm test -- lib/hero-canvas/render.test.ts lib/hero-canvas/parity.test.ts`, plus the Cleric, Rogue and closed-eye captures.
- **Covers** AC2, AC3 and AC5.

## Final task · Verify the full review and prepare the PR

- [x] Record Wizard and Bard Home captures at both widths and the gear review of Wizard Lv20 and all eight starters. Mark the spec Implemented and record the mobile overlap as B46.
- **Files** `docs/specs/009-hero-visual-polish/spec.md`, `docs/specs/009-hero-visual-polish/review/`
- **Check** `cd web && npm run design:check && npm run lint && npm test && npm run build`. Then run `npm run test:mock` and `npm run test:web` sequentially in `e2e/`.
- **Covers** AC4 and final regression verification for AC1–AC5.
