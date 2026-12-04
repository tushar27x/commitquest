# 004 · Next item teaser

- **Status:** Implemented
- **Branch:** `spec/004-next-item-teaser`
- **Date:** 2026-12-01

## Problem

Heroes will earn a piece of gear every few levels (#90), but the app gives no hint of what is coming or how far away it is. Issue #94 asks for a short teaser next to the XP bar, so the user has a near goal.

## Behaviour

- On Home (phone and desktop) and on the Hero page the user sees the next item for their current class, for example "Next: Iron sword at Lv5" and "23 XP left", with a small icon for its slot (head, body, back, weapon or trinket).
- Items unlock at levels 2, 3, 4, 5, 7, 10, 12, 15, 20, 25, 30, 40 and 50. Names are the ones in #90.
- The next item is the first one above the hero's **peak** level, so an item already earned is never shown as next. This follows the #81 decision that gear follows the peak level; it differs from the text of #94, which says current level.
- "XP left" is what the hero must still earn from where it is **now** to reach that level. After a level-down it includes climbing back.
- At peak level 50 or above nothing is shown.

## Acceptance criteria

- [x] AC1: a level 4 Paladin sees the Iron sword at Lv5.
- [x] AC2: with no item at the very next level, XP left covers every level in between (level 5 with 20 XP: Lv7, 142 XP).
- [x] AC3: a hero below its peak (level 5, peak 7) is teased the Lv10 item.
- [x] AC4: at peak 50 or above there is no teaser.
- [x] AC5: each of the 8 classes shows its own item name at every unlock level.
- [ ] AC6: the teaser appears on Home and Hero at 375 px and 1280 px, with no horizontal scroll or overlap.

## Out of scope

- Gear artwork on the hero (#91), the loadout panel (#93), the level-up item reveal (#92).
- Any backend or API change.
- A "prestige" message at Lv50 and above.

## Notes for the maintainer

- The teaser names items the hero cannot show until #91 ships.
- #94 mentions the XP bar on the Hero page; that page has none, so the teaser sits under the character.
