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

test("Settings shows each remaining hint and announces only the server's first payout", async ({ page }) => {
  let saved = { ...fixtures.preferences, timezone: BROWSER_ZONE, alerts_enabled: false, public_profile: false };
  const awarded: Array<ReturnType<typeof bonus>> = [];
  await stubApi(page, {
    "GET /api/user/preferences": () => ({ body: saved }),
    "GET /api/user/hero": () => ({
      body: { ...fixtures.hero, claimed_awards: awarded.map(({ details }) => details.type) },
    }),
    "GET /api/user/hero/events": () => ({ body: { ...fixtures.heroEvents, events: awarded } }),
    "PUT /api/user/preferences": (request) => {
      saved = request.postDataJSON();
      if (saved.public_profile && !awarded.some(({ details }) => details.type === "ARENA_ON")) {
        awarded.push(bonus("ARENA_ON", 40));
      }
      if (saved.alerts_enabled && !awarded.some(({ details }) => details.type === "ALERTS_ON")) {
        awarded.push(bonus("ALERTS_ON", 20));
      }
      return { body: saved };
    },
  });
  await login(page);
  await expect.poll(() => seen(page)).toEqual([]);
  await page.goto("/settings");
  const arena = page.getByRole("switch", { name: "SHOW ME IN THE ARENA" });
  const alerts = page.getByRole("switch", { name: "EMAIL ALERTS" });
  await expect(arena).toHaveAccessibleDescription(/\+40 XP, one time/);
  await expect(alerts).toHaveAccessibleDescription(/\+20 XP, one time/);

  await arena.click();
  await expect(toast(page)).toContainText("+40 XP");
  await expect(toast(page)).toContainText("you joined the Arena");
  await expect(page.getByText("+40 XP, one time", { exact: true })).toHaveCount(0);
  await expect(arena).toBeFocused();

  await alerts.click();
  await expect(page.getByText("+20 XP, one time", { exact: true })).toHaveCount(0);
  await expect(toast(page)).toContainText("+20 XP");
  await expect(toast(page)).toContainText("email alerts are on");
  await page.reload();
  await expect.poll(() => seen(page)).toEqual(["2026-10-16:ARENA_ON", "2026-10-16:ALERTS_ON"]);
  await expect(toast(page)).toBeEmpty();

  for (const enabled of [false, true]) {
    const response = page.waitForResponse((response) => response.url().endsWith("/api/user/preferences")
      && response.request().method() === "PUT");
    await arena.click();
    expect((await (await response).json()).public_profile).toBe(enabled);
    await expect(page.getByRole("status").filter({ hasText: "SAVED" })).toBeVisible();
    await expect(arena).toBeChecked({ checked: enabled });
  }
  await expect(toast(page)).toBeEmpty();
  await expect(page.getByText("+40 XP, one time", { exact: true })).toHaveCount(0);
});

test("Settings retains the reward hint and stays quiet on a rejected save", async ({ page }) => {
  const api = await stubApi(page, {
    "GET /api/user/preferences": { body: { ...fixtures.preferences, timezone: BROWSER_ZONE } },
    "GET /api/user/hero": { body: { ...fixtures.hero, claimed_awards: [] } },
    "GET /api/user/hero/events": { body: { ...fixtures.heroEvents, events: [] } },
    "PUT /api/user/preferences": { status: 502 },
  });
  await login(page);
  await expect.poll(() => seen(page)).toEqual([]);
  await page.goto("/settings");
  const arena = page.getByRole("switch", { name: "SHOW ME IN THE ARENA" });
  await expect(arena).toHaveAccessibleDescription(/\+40 XP, one time/);
  await arena.click();
  await expect.poll(() => api.of("PUT /api/user/preferences")).toHaveLength(1);
  await expect(page.getByText("THE ROAD IS BLOCKED", { exact: true })).toBeVisible();
  await expect(arena).toHaveAccessibleDescription(/\+40 XP, one time/);
  await expect(toast(page)).toBeEmpty();
});
