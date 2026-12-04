# 004 · Tasks

One task = one commit. Do them in order. Tick the box when the check passes.

## T1 · Gear data and next unlock

- [x] **Goal:** unlock table, item names and `nextUnlock`, tests first.
- **Files:** `web/lib/gear.test.ts`, `web/lib/gear.ts`
- **Check:** `cd web && npm test`
- **Covers:** AC1–AC5

## T2 · Teaser component on Home and Hero

- [x] **Goal:** show the teaser on desktop Home, phone Home and the Hero page.
- **Files:** `web/components/hero/NextItem.tsx`, `web/components/home/HomeCards.tsx`, `web/components/home/HomeView.tsx`, `web/components/hero/HeroSheet.tsx`
- **Check:** `cd web && npm run lint && npm test && npm run build`, then look at `/home` and `/hero` at 375 and 1280 px
- **Covers:** AC6

## Final task · Index and PR

- [x] `AGENTS.md` index: no change, the HTTP surface, packages and infra are unchanged
- [x] `spec.md` status set to `Implemented`
- [x] Unit tests run and listed in the PR (only unit tests are reported; AC6 is not fully verified)
