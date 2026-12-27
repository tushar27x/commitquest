# 007 · Plan

## Approach

Use `useHero()` and `useHeroEvents(30)` from Home. Treat a valid `LEVEL_UP` as a local date plus its integer destination level. Order by date then destination level, using the destination to distinguish gains on the same date. Derive new items by intersecting unseen gains with the unlock thresholds above the previously recorded peak and at or below the current `peak_level`. Use the existing gear name table for the class shown on Home.

Keep the cursor and observed peak in a small per-account browser record, keyed by the authenticated session's GitHub ID from the existing JWT decoder. Use a guarded in-memory fallback when storage is unavailable and keep the fixture account separate. Initialize only after both queries succeed. Read the saved cursor again before starting the moment and write when it starts. Do not advance the peak on a hero-only refresh or the cursor on an events-only refresh that is ahead of the hero. Use the existing paired query refresh path to reconcile them. A stable Home mount can defer the moment until visible. If Home is already showing a celebration, consider new data after it ends. The cursor is a browser convenience, not an API identity or a cross-device record.

Replace the mood-triggered level label and rays on Home with a bounded celebration in `HeroScene` and `HeroFigure`. Reuse the gear renderer's existing level input for the before/after gear frames. Use CSS for the hero hop and HTML announcement. Draw the visual effects in a short-lived decorative layer at the sprite's scale, with a single effect clock and modest foreground opacity. Keep all effects out of the persistent canvas render path and skip mounting them in reduced-motion mode. Preserve the current fallback for fainted heroes and the canvas parity tests.

## Changes by area

| Area | Change |
|---|---|
| Web data and state | `web/lib/gear.ts` exposes named unlocks from the existing table. `web/lib/level-up.ts` and `web/lib/use-level-up.ts` select, persist and schedule the Home celebration. |
| Home presentation | `HomeView.tsx`, `HeroScene.tsx`, `HeroFigure.tsx`, new `LevelUpMoment.tsx`, `web/lib/hero-canvas/level-up-fx.ts` and `web/app/scenes.css`. Update the mock mood assertion to match the event-driven behaviour. |
| Backend, schema, HTTP contract and fixtures | No changes. Reuse event `on_date` and `details.to`, plus hero `level`, `peak_level` and current class. Stub new events in Playwright. |
| CI and infrastructure | No changes. Use the existing local UI suites. |

## Alternatives considered

| Option | Why it was rejected |
|---|---|
| Trigger from `mood === "LEVEL_UP"` | A view mood can persist across visits and cannot identify multiple gains or reliably distinguish a seen gain. |
| Store a server-side seen flag | Spec 003 chose browser-local tracking. A shared flag adds persistence and a write endpoint for a cosmetic moment. |
| Add a second gear table for the toast | The item reveal and Next Item would drift. Both can read the same unlock schedule and names. |

## Risks

Hero and event queries can land in either order. Test staggered responses as well as a failed fetch, a cached response and a gain followed by a level-down. The event window is 30 days. Older events outside that window are ineligible, and storage blocked by browser settings limits deduplication to the page session. Simultaneous tabs have no transactional lock. The timestamp-free event shape identifies a gain by date and destination level, and the selection tests must pin that assumption. Use a single localized flash and a reduced-motion path. Build the effect for one Home hero and stop its frames when it is dismissed or Home unmounts.

## Test strategy

| Criterion | Evidence |
|---|---|
| AC1 | Vitest for cursor selection and scope. Stubbed Playwright for first baseline, new event after return, duplicate fetch and reload. |
| AC2 | Vitest for named unlocks and re-earning a level. Stubbed Playwright for the Lv5 weapon text and the Lv6 level-only state. |
| AC3 | Vitest for ordering and combined unlocks. Stubbed Playwright with staggered data and a gain followed by a level-down. |
| AC4 | Visual review against #92 for all eight classes. Capture screenshots at 375 px and 1280 px and run canvas parity tests. |
| AC5 | Stubbed Playwright with reduced motion, verifying static content, absent decorative layer and preserved focus. |
