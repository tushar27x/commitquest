# 004 · Plan

## Approach

All of it is display logic in `web/`. A new pure module, `web/lib/gear.ts`, holds the unlock levels, their slots and the item names per `Archetype`, and `nextUnlock(hero)`. It returns `{ level, slot, name, xpLeft }` or `null`:

- `level`: the first unlock above `hero.peak_level`.
- `name`: for `hero.class.current`.
- `xpLeft`: `hero.xp_for_next - hero.xp`, plus `15 + 12 × n` for each level `n` from `hero.level + 1` to `level - 1`.

A small component, `web/components/hero/NextItem.tsx`, renders the result with a generic slot icon drawn with `PixelSprite` (like the `TICK` icon in `HomeCards.tsx`), and renders nothing for `null`.

## Changes by area

| Area | Change |
|---|---|
| Schema (`db/migration/`) | None |
| Backend (`src/main/`) | None |
| API contract (`docs/api/`, `web/lib/api/types.ts`, fixtures) | None: `level`, `peak_level`, `xp`, `xp_for_next` and `class.current` already exist |
| Web (`web/`) | New `lib/gear.ts`, `lib/gear.test.ts`, `components/hero/NextItem.tsx`. Use it in `LevelPanel` (`components/home/HomeCards.tsx`, desktop), in `components/home/HomeView.tsx` (a phone-only card, first in the list) and in `components/hero/HeroSheet.tsx` (bottom of the "Your character" section) |
| Config / infra / CI | None |
| Docs (`AGENTS.md` index, `docs/`) | This folder only: no HTTP surface, package or infra change |

## Alternatives considered

| Option | Why not |
|---|---|
| Backend returns the XP left to the next unlock | A contract change for a value the web can derive; #88 may add it later, and then `nextUnlock` is the one place to change |
| Choose the item by current level (#94 text) | After a level-down it advertises an item the user already has |
| Put the line in the phone header (`HomeHeader.tsx`) | No room beside the level, XP bar and SAVE |

## Risks

- The level cost formula now exists in the web too. If the backend curve changes, `gear.ts` must follow. `fixtures.test.ts` already asserts `15 + 12 × level` for the fixtures.
- Long item names could wrap on narrow phones; the text is allowed to wrap.
- Rollback: revert the commits; no data is touched.

## Test strategy

| AC | Test |
|---|---|
| AC1–AC5 | `web/lib/gear.test.ts` |
| AC6 | Manual, with screenshots at 375 and 1280 px in mock mode (default, `?mock=tier_citadel`, `?mock=fainted`) |
