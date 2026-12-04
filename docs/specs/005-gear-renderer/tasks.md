# 005 · Tasks

One task = one commit. Do them in order. Tick the box when the check passes.

## T1 · `gearFor` from the unlock table

- [x] **Goal:** `gearFor(level)` in `lib/gear.ts`, derived from `UNLOCKS`; tests first.
- **Files:** `web/lib/gear.test.ts`, `web/lib/gear.ts`
- **Check:** `cd web && npm test`
- **Covers:** AC1

## T2 · Engine core and golden hashes

- [x] **Goal:** `Renderer`, palette, primitives, rig, moods table, outline, ground shadow, `desaturate`, heads and faces; `scripts/gen-hero-golden.mjs` that runs the artifact's code in Node and writes `golden.json`. *Note (2026-12-04): the port was generated mechanically from the artifact in one pass, so T2 to T6 landed in one commit: the engine, all 8 class files, the golden hashes and the parity and smoke tests. T3 to T6 are ticked with it; their checks ran on all 8 classes.*
- **Files:** `web/lib/hero-canvas/{palette,engine,moods,render}.ts`, `web/lib/hero-canvas/engine.test.ts`, `web/scripts/gen-hero-golden.mjs`
- **Check:** `cd web && npm test`
- **Covers:** AC2 (groundwork)

## T3 · Paladin and Barbarian

- [x] **Goal:** `classes/paladin.ts`, `classes/barbarian.ts` with gear at all 14 stages; parity and smoke tests for these two classes.
- **Files:** `web/lib/hero-canvas/classes/{paladin,barbarian}.ts`, `web/lib/hero-canvas/{parity,render}.test.ts`, `golden.json`
- **Check:** `cd web && npm test`
- **Covers:** AC2, AC3

## T4 · Wizard and Artificer

- [x] Same as T3 for `classes/wizard.ts` and `classes/artificer.ts`.
- **Check:** `cd web && npm test`
- **Covers:** AC2, AC3

## T5 · Cleric and Bard

- [x] Same as T3 for `classes/cleric.ts` and `classes/bard.ts`.
- **Check:** `cd web && npm test`
- **Covers:** AC2, AC3

## T6 · Monk and Rogue

- [x] Same as T3 for `classes/monk.ts` and `classes/rogue.ts`; the parity test now covers all 8 classes.
- **Check:** `cd web && npm test`
- **Covers:** AC2, AC3

## T7 · `HeroCanvas` and `HeroArt`

- [x] **Goal:** the component (30 fps cap, visibility and reduced-motion gating, integer scales, mood map, hungry bubble off) and `HeroArt` (PNG for FAINTED).
- **Files:** `web/components/art/HeroCanvas.tsx`, `web/components/art/HeroArt.tsx`, `web/lib/hero-canvas/playback.ts` (+ test). *Note: the web tests run in plain Node (no jsdom), so the visibility and reduced-motion rules live in the pure `playback.ts` and are unit tested; the component is checked in the browser (T8, T9).*
- **Check:** `cd web && npm run lint && npm test`
- **Covers:** AC5, AC6

## T8 · Review page

- [x] **Goal:** `/dev/gear`: 8 classes x 14 stages with item names, mood switch.
- **Files:** `web/app/dev/gear/page.tsx`
- **Check:** `cd web && npm run build`, then open `/dev/gear` at 375 and 1280 px and read the console
- **Covers:** AC7

## T9 · Wire into Home, Hero and Change class

- [x] **Goal:** pass `peak_level` and use `HeroArt` on the three screens.
- **Files:** `web/components/home/{HeroFigure,HeroScene}.tsx`, `web/components/hero/{HeroSheet,ChangeClass}.tsx`
- **Check:** `cd web && npm run lint && npm test && npm run build`, then look at `/home`, `/hero`, Change class (default, `?mock=fainted`, a hungry state, level below peak) at 375 and 1280 px
- **Covers:** AC4, AC5, AC7, AC8

## Final task · Index and PR

- [ ] `AGENTS.md` index: the new `lib/hero-canvas/` modules and `HeroCanvas`
- [ ] `docs/design/README.md`: one line on the in-app hero being drawn by code
- [ ] `spec.md` status set to `Implemented`
- [ ] PR lists each criterion with its evidence and screenshots
