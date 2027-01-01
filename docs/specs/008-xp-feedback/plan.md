# 008 · Plan

## Approach

Reuse TanStack Query's shared `useHero()` and `useHeroEvents(30)` cache. The authoritative reads stay `claimed_awards`, `xp_days` with nullable `parts`, and `XP_BONUS` events. Settings saves currently invalidate the hero query exactly, so update `afterPreferencesSaved` to invalidate hero events after a successful preferences edit as well. Keep SAVE and class changes on their existing refresh paths.

Place a small feedback provider under the signed-in `GameShell`. Have it coordinate the existing `useLevelUp` logic and the bonus queue from the same settled query snapshot. Home consumes its current celebration. Keep spec 007's browser key and first-Home baseline for existing users. Expose whether a gain is pending so the provider can defer a bonus discovered off Home, without marking the gain seen until the Home moment starts. Gate the toast on one in-flight level-up or toast. A toast already on screen may finish if a new gain arrives later.

Extract reusable bonus reasons from `web/lib/hero.ts` so Home's recent log and the toast describe the same award. Store displayed bonus IDs separately under the existing browser account ID. Use the event's local date and award type as the ID, and the response's stable order for awards sharing a date. Keep the seen list bounded to the query window and save each ID when its toast starts, never when it is queued. Seed history only after a successful read. Reuse guarded browser storage and a session-memory fallback. Validate the event type and a positive integer XP value before display; the generic fallback covers otherwise valid unknown bonus types.

Add an XP history section in `JournalScreen.tsx` with a native disclosure for available breakdowns. Treat `on_date` as a local calendar date, format the supplied multiplier for display, and use the recorded total. Keep loading, empty and retry states within the XP section. In `Settings.tsx`, derive the two hints from the last loaded hero and the existing award amounts documented in the contract. The hints respond to the next authoritative hero read after save.

## Changes by area

| Area | Change |
|---|---|
| Shared web logic | `web/lib/hero.ts`, new `web/lib/xp-feedback.ts`, `web/lib/use-hero-feedback.ts`, and preferences query invalidation in `web/lib/queries.ts`. |
| Signed-in UI | `web/components/game/GameShell.tsx`, new `HeroFeedback.tsx` provider and toast, and `web/components/home/HomeView.tsx` consumption. |
| Journal and Settings | `web/components/journal/JournalScreen.tsx`, new `XpHistory.tsx` panel, and `web/components/settings/Settings.tsx`. |
| Backend, schema, API contract, fixtures and CI | No changes proposed. Override the existing responses in browser tests to exercise timing and award variants. |

## Alternatives considered

| Option | Reason |
|---|---|
| Infer awards from toggles or the XP difference | Would announce failed settings changes and misattribute XP that came from a different award or from settlement. |
| Queue toasts independently of the level-up moment | Two asynchronous UI paths could announce in the wrong order or overlap. |
| Add XP markers to the yearly contribution chart | The XP endpoint provides a recent window of settled game days. Keep it readable as its own short history in Stats. |

## Risks

A settings PUT can succeed while the refresh fails. Keep old hints until the authoritative hero arrives and show no inferred toast. Read events and hero together when deciding priority to avoid racing a fresh bonus against its gain. Deduplication is per account and browser, with a session-only fallback when storage is blocked. A pending off-Home level-up delays related bonus feedback until the player visits Home. Very old events outside the query window and pending unsettled days are outside the Journal breakdown.

## Test strategy

| Criterion | Evidence |
|---|---|
| AC1 | Stubbed Journal with a scored day, a comeback, null parts and an independent XP history error. Assert dates, exact totals, parts and retry. |
| AC2 | Vitest for the reason map, IDs, validation and date/window behaviour. Stubbed refresh, reload and account switching. |
| AC3 | Stubbed Playwright with a no-bonus baseline then paired new events. Check Home ordering, off-Home deferral, multi-award queue and reload partway through. Run the spec 007 suite as a regression check. |
| AC4 | Stubbed Settings with unclaimed, claimed, rejected-save and accepted-save states. Verify the hero and event refresh paths. |
| AC5 | Keyboard disclosure and polite live-region checks, reduced-motion test, and visual captures at 375 and 1280 px. |
