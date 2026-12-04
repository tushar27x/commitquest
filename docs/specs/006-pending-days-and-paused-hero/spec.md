# 006 · Pending days and a visible paused hero

- **Status:** Implemented
- **Branch:** `spec/006-pending-days-and-paused-hero`
- **Date:** 2026-12-04

## Problem

On 4 Dec the developer's Home showed 2 hearts and a week strip with Wednesday and Thursday both marked "-1" (missed, lost a heart). Only one heart had been taken. The strip was not wrong about the activity (both days really had none), but it was wrong about the **state**:

- The hero is settled by an hourly job, 6 hours after a day ends. Between a day ending and that settle, the day is **not yet** a lost heart. The strip does not know that: it marks every past day without activity as `missed`, whether the hero job has settled it or not.
- Thursday stayed unsettled for 16 hours because GitHub rejected the stored token (B43, still open), so the hero job skipped the hero: "no refresh, no settling". Every hourly run since 01:05 UTC logged "6 of 6 heroes are waiting for a re-login", and the log does not say which heroes or for how long.
- The "Reconnect GitHub" banner (#77) exists and says the hero is paused, but only shows when the app is open while the flag is set, and does not say what is waiting.

So the user saw "2 missed days, 1 heart lost" and could not tell whether that was a bug, a delay or a decision.

## Behaviour

**Before:** a past day with no activity is `missed` ("-1", "missed, lost a heart") as soon as the day is over, even right after midnight and even when the hero job has not settled it. The banner says the hero is paused but not how many days are waiting.

**After:**
1. The week strip shows a past day with no activity and no rest day as **pending** until the hero job has settled it. Pending has its own mark (`…`), its own colour and the label "waiting to be settled". A day that has been settled without activity stays `missed` ("-1", lost a heart). A past day **with** activity stays `active` (it cannot cost a heart), and rest days stay `rest`.
2. "Settled" means on or before the hero's `last_evaluated_on`. So just after midnight, yesterday shows `pending` and turns `missed` when the job settles it, instead of showing "-1" six hours early.
3. When the hero is paused (`needs_reauth`) and past days are waiting, the Reconnect banner says how many days are waiting and since which date, for example "2 days are waiting to be settled, since Thu 3 Dec. Reconnect and they are settled within the hour."
4. The hourly hero job names the heroes it skipped for a rejected token: the user ids and the oldest day each is waiting on, in one warning line, instead of only a count.

## Acceptance criteria

- [x] AC1: `HeroView.week` returns `pending` for a past day after `last_evaluated_on` that has no activity and is not a rest day; `missed` for such a day on or before `last_evaluated_on`; `active` for a past day with activity either side of `last_evaluated_on`; `rest` for an inactive rest day either side.
- [x] AC2: with the hero settled up to Wednesday and today Friday, a Thursday without activity is `pending`, and a Wednesday without activity is `missed`.
- [x] AC3: `GET /api/user/hero` returns `week[].status` that can be `pending`; the contract, the fixtures, `web/lib/api/types.ts` and the contract tests agree.
- [x] AC4: the strip draws `pending` with a mark and colour that differ from `missed`, and its accessible label never says "lost a heart".
- [x] AC5: the Reconnect banner shows the number of waiting days and the first date when the hero is paused and at least one past day is unsettled, and keeps its current text otherwise.
- [x] AC6: the hero job's skipped-hero warning lists the user ids and each one's oldest waiting day (a unit test on the message the job builds).
- [x] AC7: Home at 375 px and 1280 px, with a pending day and with the paused banner, has no overlap and no horizontal scroll.
- [x] AC8: `./mvnw verify` and `cd web && npm run lint && npm test && npm run build` pass.

## Out of scope

- Why GitHub rejects the stored token (B43): its own investigation.
- Telling the user outside the app (email or push): SMTP is not live and the digest is a separate feature.
- Settling days immediately when the user reconnects (see the open question).
- Any change to the hero rules, the 6-hour grace, rest days, XP or the heart arithmetic.
- The Journal "Recently" list.
- The kind-count oddity seen for 2 Dec (8 commits recorded where the calendar had 0): the rules do not use kind counts to decide "active", so it changes nothing here.

## Open questions

- **Settle at reconnect?** After a re-login the pending days only settle at the next hero job (up to one hour later, :05 UTC). Settling inside the login sync would show the hearts at once, but moves a second code path into settling. Assumption in this spec: no, keep one place that settles, and say "within the hour" in the banner. Say if you want it the other way.
