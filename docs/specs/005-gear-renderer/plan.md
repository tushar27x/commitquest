# 005 · Plan

## Approach

Port the artifact's engine to TypeScript as pure modules under `web/lib/hero-canvas/` (no DOM, so it is testable in Vitest), plus one React component that owns the canvas, the clock and the visibility rules. The artifact is a single 1,681-line file with module-level mutable state (`buf`, `RENDER_LEVEL`, `RENDER_ACCENT`). The port keeps its arithmetic unchanged so frames stay pixel-identical, and wraps the state in one `Renderer` object (own buffer, own `ImageData`-compatible `Uint32Array`) so two canvases never share a buffer.

Procedural canvas rather than baked sheets, as #91 recommends: no new PNGs, a new item is a code change. Measured in the artifact at 1.4 to 2.9 ms per frame at Lv50.

Modules (all new):

| Module | Content (artifact lines, approx.) |
|---|---|
| `lib/hero-canvas/palette.ts` | `pack`, `P`, `R`, all ramps and constants (about 50 to 100) |
| `lib/hero-canvas/engine.ts` | `Renderer` class: buffer, shape primitives (`ell`, `ellR`, `cap`, `poly`, `rect`, `ring`, `ringE`, `or/and/minus`), `shape`, `flatShape`, `paint`, `dot`, `bitmap`, `spark`, `glow`, `embers`, `blendPx`, `outlinePass`, `groundShadow`, `desaturate`, `limb`, `chain`, `legs`, `drawHead`, `drawFace` (100 to 540) |
| `lib/hero-canvas/moods.ts` | `MOODS`, `makeRig`, `backFx`, `moodFx`, `moodFx2`, mood overlays, `auraBehind`/`auraFront` (540 to 790; the `levelUpFx` call and `luT` are dropped) |
| `lib/hero-canvas/gear.ts` | `GEAR_LV`, `stageIdx`, `gearFor`, `lvFlags` (chevron and glow only), `rankBadge`. `GEAR_NAMES` is **not** copied: `lib/gear.ts` already has the names; the artifact's 14th-stage list is cross-checked in a test instead |
| `lib/hero-canvas/classes/<class>.ts` | one file per class: `drawMonk`, `drawPaladin`, `drawBarbarian`, `drawWizard`, `drawArtificer`, `drawCleric`, `drawBard`, `drawRogue` (816 to 1565) |
| `lib/hero-canvas/render.ts` | `renderFrame(renderer, classId, t, mood, level)`: draw, outline, back effects, ground shadow, desaturate, post, mood effects |
| `components/art/HeroCanvas.tsx` | the component |
| `app/dev/gear/page.tsx` | review page: 8 classes x 14 stages |

`lib/gear.ts` (spec 004) gains `gearFor(level)` derived from `UNLOCKS`, so the unlock table stays the single source of truth and the artifact's `[2,10,40]`-style thresholds are asserted against it in a test.

### Component

```tsx
<HeroCanvas archetype="WIZARD" level={peakLevel} mood="HAPPY" scale={2} label="..." />
```

- Same props shape as `HeroSprite` plus `level`; `scale` is `1 | 2 | 3`; the canvas is 96x128 with CSS size `96*scale` x `128*scale`.
- One shared `requestAnimationFrame` loop is avoided: each component runs its own, throttled to about 30 fps, started only while an `IntersectionObserver` says it is visible and `document.visibilityState` is visible.
- `prefers-reduced-motion: reduce` draws a single frame (t = fixed) and starts no loop. The component re-draws on prop change.
- Mood map `Mood -> render mood` lives in `lib/hero-canvas/render.ts`. `FAINTED` is not renderable here: the callers keep `HeroSprite` for it (a small wrapper `HeroArt` picks `HeroSprite` for FAINTED and `HeroCanvas` otherwise, so each screen changes one line).
- The HUNGRY mood's bubble flag is turned off in the web mood table (Home draws it in HTML).

### Wiring

| Screen | File | Change |
|---|---|---|
| Home | `components/home/HeroFigure.tsx` | `HeroSprite` for the standing hero becomes `HeroArt` with `hero.peak_level`; the fainted branch is unchanged. `HeroFigure` gets a `level` prop from `HeroScene.tsx` |
| Hero | `components/hero/HeroSheet.tsx` | the two `HeroSprite` calls become `HeroArt` with `peak_level` |
| Change class | `components/hero/ChangeClass.tsx` | the two preview sprites become `HeroArt` with the user's `peak_level` and the previewed class |
| `StateArt.tsx`, landing, Arena | unchanged (PNG) |

## Changes by area

| Area | Change |
|---|---|
| Schema (`db/migration/`) | None |
| Backend (`src/main/`) | None |
| API contract (`docs/api/`, `web/lib/api/types.ts`, fixtures) | None |
| Web (`web/`) | New `lib/hero-canvas/*`, `components/art/HeroCanvas.tsx`, `HeroArt`, `app/dev/gear/page.tsx`; edits to `lib/gear.ts`, `HeroFigure.tsx`, `HeroScene.tsx`, `HeroSheet.tsx`, `ChangeClass.tsx` |
| Config / infra / CI | None |
| Docs | `AGENTS.md` index line for the new web modules in the final task; `docs/design/README.md` one line saying the in-app hero is drawn by code |

## Alternatives considered

| Option | Why not |
|---|---|
| Bake PNG sheets per class, stage and mood (up to 784 sheets of 5760x128) | Heavy to ship, every new item re-bakes. Revisit only if low-end phones cannot keep 30 fps |
| Paste the artifact's script into a client component as is | Global mutable state, no types, untestable, one shared buffer for all canvases |
| Level-up moment in the same spec | It is #92 and depends on this; keeps the PR reviewable |
| Draw the fainted hero with gear | Not a render mood in the artifact; needs new art. PNG kept |
| Use current level instead of peak | Contradicts #81: gear must survive a level-down |

## Risks

- **Parity drift while porting 1,500 lines.** Mitigation: golden hashes taken from the artifact's own code run in Node (AC2), so any porting slip fails a test, class by class.
- **Performance on low-end phones**, and several canvases at once (Hero page shows two sizes). Mitigation: visibility gating, 30 fps cap, one canvas per breakpoint rendered (the hidden breakpoint's component is not mounted, or its loop does not run while off screen).
- **Look change.** The coded heroes are not pixel copies of the PNG heroes, so the avatar looks different even at level 1. This is the intent of the artifact but the developer should confirm it on the review page before merge.
- **Artifact source is not in the repo** (design docs import is #98). The port reads the file from the claude.ai artifact; the golden hashes are generated once from it and committed with the script that made them (`web/scripts/gen-hero-golden.mjs`, which needs the artifact file path as an argument and is not run in CI).
- Rollback: revert the wiring commit; `HeroSprite` and the PNGs are untouched.

## Test strategy

| AC | Test |
|---|---|
| AC1 | `web/lib/gear.test.ts`: `gearFor` at the 14 stages and a boundary on each side of each unlock; agrees with `UNLOCKS` |
| AC2 | `web/lib/hero-canvas/parity.test.ts` against `golden.json` (hash of the 96x128 buffer): 8 classes x 8 levels x moods at fixed `t` |
| AC3 | `web/lib/hero-canvas/render.test.ts`: all classes x 14 stages x moods x 3 values of `t`, no throw, some pixel alpha > 0 |
| AC4 | `web/lib/hero-canvas/render.test.ts`: a peak level 7 hero's frame differs from a level 5 frame in the trinket area; the wiring passes `peak_level` (checked by reading the three call sites and manually in mock mode with a fixture where `level < peak_level`) |
| AC5 | Manual in mock mode `?mock=fainted` and a hungry state; unit test that the web mood table has the bubble off |
| AC6 | Component test (Vitest + jsdom if present, otherwise manual with the reduced-motion emulation in Playwright) |
| AC7 | Manual, screenshots at 375 and 1280 px of `/home`, `/hero`, Change class and `/dev/gear`; console checked |
| AC8 | `cd web && npm run lint && npm test && npm run build` |
