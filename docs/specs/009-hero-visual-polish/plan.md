# 009 · Plan

## Approach

Chromium captures from `/dev/gear` at `380dff6` show the Cleric Lv50 wedge, the Rogue Lv12 flat face, the separate Rogue Lv40 eyes, and the Wizard Lv20 teal mantle. The same review captured all eight starters. The checked-in art paths already separate class drawing from the shared level-up sequence.

1. Edit the Barbarian and Rogue entries in `web/lib/hero-canvas/level-up-fx.ts`. Use the existing crack paths and rotation. Review peak frames on both Home layouts using the existing stubbed level-up setup. Verify normal and reduced motion through `LevelUpMoment.tsx`.
2. Edit the `B === 3` shoulder geometry in `web/lib/hero-canvas/classes/cleric.ts` and the `HD === 2` face in `web/lib/hero-canvas/classes/rogue.ts`. Keep the current canvas primitives and palette. Check actual level boundaries through the normal renderer.
3. Preserve the original artifact hashes in `web/lib/hero-canvas/golden.json`. Add reviewed expectations for the affected frame keys and let `parity.test.ts` use them only within the two intended tier ranges. Verify each override maps to a known original frame and differs from it. Keep the original reference provenance and check every remaining frame against it.
4. Capture before and after frames for the changed art and review Home on Wizard and Bard at both viewport sizes. If text still overlaps a hat, record the reproduction and bring the required layout change back for approval.

## Changes by area

| Area | Change |
|---|---|
| Web | Two class renderers and two class level-up effects |
| Verification | Renderer tests, scoped frame expectations and review captures |
| Schema, API, backend, config, CI | None |

## Alternatives considered

| Option | Reason for the chosen approach |
|---|---|
| Raise the opacity of all flourishes | The issue calls out two specific effects. Editing their geometry keeps the shared effect timing and the rest of the roster consistent. |
| Replace the artifact-derived frame file with fresh app output | Scoped expectations retain the external baseline and make every deliberate deviation reviewable. |

## Test strategy

| Criterion | Evidence |
|---|---|
| AC1 | Stubbed Home level-up checks and before/after captures at 375 px and 1280 px for Barbarian and Rogue. |
| AC2–AC3 | Targeted render boundary checks and `/dev/gear` captures including closed eyes and the Lv40 Rogue. |
| AC4 | Wizard and Bard Home captures at both widths, plus a gear review sheet for the teal mantle and eight starters. |
| AC5 | Golden parity suite with scoped reviewed overrides alongside the renderer suite. |
