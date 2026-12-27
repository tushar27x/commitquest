# 007 · Level-up celebration and gear reveal

- **Status:** Implemented
- **Branch:** `spec/007-level-up-reveal`
- **Date:** 2026-12-27
- **Issue:** [#92](https://github.com/tushar27x/commitquest/issues/92), tracked under [#80](https://github.com/tushar27x/commitquest/issues/80)

## Problem

Home can show a level-up mood and the hero's new gear, but it does not give the gain a distinct moment or tell the player which item they earned. Give players a short celebration the first time they see their new level, including the payoff promised by the next-item teaser.

## Behaviour

- On Home, a newly observed level-up plays once in the same browser for that account. It can appear when Home receives fresh data, including after the player returns. Reloads, repeated fetches and navigation back to Home do not replay it. On the first visit with no browser history for that account, use the current event history as a baseline. Browser history clearing starts a new baseline.
- The standard moment lasts about 2.7 seconds. The hero hops, a single brief flash covers the gear change, gold rings expand, light pillars rise and particles scatter. An HTML overlay shows “LEVEL UP!” and the new level, with a short celebratory line. Each class has its signature effect from #92: Paladin cross and feathers, Barbarian cracks and embers, Wizard arcane spiral, Artificer gears and sparks, Cleric healing crosses, Bard music notes, Monk chi rings, Rogue smoke and shuriken.
- A new peak that crosses an item threshold equips the new gear, highlights the changed slot, and shows the item by name. Several unseen gains in one update play a single moment for the latest gain and list all genuinely new items, in unlock order. A gain with no new item has a shorter celebration and no item callout. Regaining a level below or at an old peak never awards its gear again.
- With reduced motion, show the level and item names in a static announcement. All players can read the announcement independently of the artwork. Home remains usable during the moment and ordinary hero moods resume afterward.

## Acceptance criteria

- [x] AC1. Existing history is silent on first use. A later gain plays once, including after an overnight return. Refetch, reload and account switching cannot replay a seen event or suppress another account's gain.
- [x] AC2. For a Paladin reaching a new peak from 4 to 5, show the level and Iron sword with the weapon sparkle. From 5 to 6, show only the level. Returning to 5 below an old peak does not show Iron sword again.
- [x] AC3. Multiple unseen gains show one celebration for the latest gain, with all new item names in unlock order. Catch-up that includes a subsequent level-down still displays the latest gain while leaving the hero at its authoritative current level once the moment ends.
- [ ] AC4. The standard moment and all eight class effects match the sequence and silhouettes in #92. The full moment fits on Home at 375 px and 1280 px, including with tall hats and multiple item names. All eight effects rendered in Chromium and the 375 px and 1280 px captures are under `review/`. Direct comparison against the Claude artifact is pending because the reference did not render in this session.
- [x] AC5. Reduced motion keeps the readable level and item announcement with no flash, hop, particles or flourish. The announcement does not steal focus or intercept input.

## Out of scope

Journal XP explanations and bonus feedback (#95), loadout and equipping controls (#93 and #96), changes to XP or unlock thresholds, audio, and an account-wide seen marker shared between devices.
