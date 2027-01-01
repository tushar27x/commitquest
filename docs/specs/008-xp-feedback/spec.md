# 008 · XP bonus feedback and Journal breakdown

- **Status:** Implemented
- **Branch:** `spec/008-xp-feedback`
- **Date:** 2026-12-27
- **Issue:** [#95](https://github.com/tushar27x/commitquest/issues/95), tracked under [#80](https://github.com/tushar27x/commitquest/issues/80)
- **Builds on:** Specs 003 and 007

## Problem

The game records daily XP and bonus awards, but players cannot see how their daily XP was calculated in the Journal. It is also easy to miss a bonus or to overlook that an optional setting has a one-time reward.

## Behaviour

- **Journal.** Add a recent XP section to Stats using the same 30-day hero history as Home. Show settled days newest first, with their date and daily XP. A row with a breakdown expands to show base, depth, variety, welcome, the applied multiplier, whether it was a comeback, and the recorded total. Display the total alone when the breakdown is unavailable, including seeded and zero-XP days. Do not infer values for missing days or mix separate bonuses into a daily total. Keep Stats usable when XP history is loading or unavailable.
- **Bonus feedback.** In the signed-in game, show one short toast per newly observed award, oldest first. Use the awarded amount and a plain-language reason for all one-time, weekly, monthly and streak bonuses. Show a generic bonus title for a valid award type the client does not recognize. Show each award once per browser and account. The first successful load without a saved history establishes a baseline. Refetching or reloading shows only pending awards that have yet to appear.
- **Level-up order.** If an unseen level-up and bonuses arrive together, play the Home level-up first, then show the bonus queue. If discovered on another game tab, hold those bonuses until the pending moment plays on Home. A bonus on its own can appear on any game tab, including immediately after a successful Settings save. No toast steals focus or covers game navigation. With reduced motion it appears statically.
- **Settings.** Show “+40 XP, one time” by the Arena option and “+20 XP, one time” by email alerts while the respective award is unclaimed. Use the hero's claimed awards as the authority. When that data is unavailable, omit the hints. A failed save earns no toast. Turning a setting off and on again cannot offer or announce its award a second time.

## Acceptance criteria

- [x] AC1. The Journal's newest-first XP rows match the API. A day with parts expands to the exact values and distinguishes a comeback. Older, seeded and zero-XP rows with null parts show only the total. An XP history error leaves other Stats usable and offers a retry.
- [x] AC2. All known award types have readable reasons. Repeated events, reloads, and account switches do not replay a seen toast or share another account's history. Two awards with the same type on different dates can each appear once. A valid unfamiliar type gets generic copy.
- [x] AC3. An unseen level-up appears before simultaneous bonus toasts. If it is discovered off Home, the bonuses wait until the player sees the level-up. A backlog is shown one toast at a time, including after navigating or reloading midway.
- [x] AC4. Arena and email alerts show the correct unclaimed amounts. A successful grant hides its hint and surfaces the authoritative award. A rejected save cannot award XP, and a claimed hint stays hidden after turning the setting off.
- [x] AC5. The Journal disclosure works with keyboard controls. Toasts announce without moving focus, remain clear of the navigation at 375 px and 1280 px, and have no motion with the reduced-motion preference.

## Out of scope

Recalculating XP, changing payout amounts, backfilling old breakdowns, cross-device replay state, and a new API or settings option.
