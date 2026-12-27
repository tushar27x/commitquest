import { expect, test, type Page } from "@playwright/test";
import { fixtures } from "../../support/fixtures";
import { BROWSER_ZONE } from "../../support/env";
import { fakeJwt, login, stubApi } from "../../support/stub-api";

const bonus = (type: string, xp: number, on_date = "2026-10-16") => ({
  type: "XP_BONUS", on_date, details: { type, xp },
});
const gain = { type: "LEVEL_UP", on_date: "2026-10-16", details: { from: 4, to: 5 } };
const toast = (page: Page) => page.getByRole("status", { name: "XP bonus" });
const levelUp = (page: Page) => page.getByRole("region", { name: "Your hero" }).getByRole("status");

async function setupFeedback(page: Page) {
  let story: { level: number; events: Array<ReturnType<typeof bonus> | typeof gain> } = {
    level: 4,
    events: [bonus("FIRST_REVIEW", 25, "2026-10-12")],
  };
  const api = await stubApi(page, {
    "GET /api/user/preferences": { body: { ...fixtures.preferences, timezone: BROWSER_ZONE } },
    "GET /api/user/hero": () => ({
      body: { ...fixtures.hero, level: story.level, peak_level: story.level, xp: 0, xp_for_next: 15 + 12 * story.level },
    }),
    "GET /api/user/hero/events": () => ({ body: { ...fixtures.heroEvents, events: story.events } }),
  });
  return { api, setStory: (next: typeof story) => { story = next; } };
}

function seen(page: Page, sub = "9000902") {
  return page.evaluate((id) => {
    const stored = localStorage.getItem(`ih.xp-bonuses.v1.${id}`);
    return stored ? JSON.parse(stored) : null;
  }, sub);
}

test("bonus toast uses a baseline, stays static under reduced motion and isolates accounts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const story = await setupFeedback(page);
  await login(page);
  await expect.poll(() => seen(page)).toEqual(["2026-10-12:FIRST_REVIEW"]);
  await expect(toast(page)).toBeEmpty();

  story.setStory({ level: 4, events: [bonus("WEEKLY", 20)] });
  await page.goto("/journal");
  await expect(toast(page)).toContainText("+20 XP");
  await expect(toast(page)).toContainText("a steady week");
  await expect(toast(page).locator("p")).toHaveCSS("animation-name", "none");

  await login(page, fakeJwt({ sub: "9000103" }));
  await expect.poll(() => seen(page, "9000103")).toEqual(["2026-10-16:WEEKLY"]);
  await expect(toast(page)).toBeEmpty();
  await login(page, fakeJwt());
  await expect.poll(() => seen(page)).toContain("2026-10-16:WEEKLY");
  await expect(toast(page)).toBeEmpty();
});

test("bonuses wait for Home's level-up and reload resumes the queue", async ({ page }) => {
  const story = await setupFeedback(page);
  await login(page);
  await expect.poll(() => seen(page)).toEqual(["2026-10-12:FIRST_REVIEW"]);
  story.setStory({ level: 5, events: [bonus("WEEKLY", 20), bonus("STREAK_7", 25), gain] });

  await page.goto("/settings");
  await expect.poll(() => story.api.of("GET /api/user/hero/events").length).toBeGreaterThan(1);
  await expect(toast(page)).toBeEmpty();
  await expect.poll(() => seen(page)).toEqual(["2026-10-12:FIRST_REVIEW"]);

  await page.getByRole("link", { name: "HOME", exact: true }).filter({ visible: true }).click();
  await expect(levelUp(page)).toContainText("LEVEL UP! · LV 5");
  await expect(toast(page)).toBeEmpty();
  await expect(toast(page)).toContainText("+20 XP");
  await expect(levelUp(page)).toBeEmpty();

  await page.reload();
  await expect(toast(page)).toContainText("+25 XP");
  await expect(toast(page)).toContainText("a 7 day streak");
  await expect(levelUp(page)).toBeEmpty();

  await page.reload();
  await expect.poll(() => seen(page)).toContain("2026-10-16:STREAK_7");
  await expect(toast(page)).toBeEmpty();
});

test("Journal shows settled daily totals and expands the exact XP parts with a keyboard", async ({ page }) => {
  await stubApi(page, {
    "GET /api/user/hero/events": {
      body: {
        events: [bonus("WEEKLY", 20)],
        xp_days: [
          { on_date: "2026-10-14", xp: 10, streak: 1, parts: null },
          { on_date: "2026-10-15", xp: 0, streak: 0, parts: null },
          { on_date: "2026-10-16", xp: 24, streak: 1,
            parts: { base: 10, depth: 3, variety: 3, welcome: 0, multiplier: 1.5, comeback: true, total: 24 } },
        ],
      },
    },
  });
  await login(page);
  await page.goto("/journal");
  const history = page.getByRole("region", { name: "RECENT XP" });
  const rows = history.getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("+24 XP");
  await expect(rows.nth(1)).toContainText("0 XP");
  await expect(rows.nth(2)).toContainText("+10 XP");
  await expect(history.locator("summary")).toHaveCount(1);
  const disclosure = history.locator("summary");
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(history.getByText("Comeback multiplier")).toBeVisible();
  await expect(history.getByText("×1.5")).toBeVisible();
  await expect(history.getByText("Base")).toBeVisible();
  await expect(history.getByText("+3 XP", { exact: true })).toHaveCount(2);
  await expect(history.getByText("+0 XP", { exact: true })).toBeVisible();
  await expect(history.getByText("24 XP", { exact: true })).toBeVisible();
  await expect(history).not.toContainText("+20 XP");
});

test("Journal stays usable when XP history fails and can retry just that section", async ({ page }) => {
  let available = false;
  await stubApi(page, {
    "GET /api/user/hero/events": () => available ? { body: fixtures.heroEvents } : { status: 502 },
  });
  await login(page);
  await page.goto("/journal");
  const history = page.getByRole("region", { name: "RECENT XP" });
  const retry = history.getByRole("button", { name: "RETRY", exact: true });
  await expect(retry).toBeVisible();
  await expect(page.getByRole("heading", { name: "YEAR IN REVIEW" })).toBeVisible();
  available = true;
  await retry.click();
  await expect(history.getByRole("listitem").first()).toBeVisible();
});
