import { expect, test, type Page } from "@playwright/test";
import { fixtures } from "../../support/fixtures";
import { BROWSER_ZONE } from "../../support/env";
import { fakeJwt, login, stubApi } from "../../support/stub-api";

function gain(to: number, on_date = "2026-10-16") {
  return { type: "LEVEL_UP", on_date, details: { from: to - 1, to } };
}

const announcement = (page: Page) => page.getByRole("region", { name: "Your hero" }).getByRole("status");

async function setup(page: Page) {
  let story = { level: 4, peak: 4, events: [gain(4, "2026-10-15")] };
  let waitForHero: Promise<void> | undefined;
  const api = await stubApi(page, {
    "GET /api/user/preferences": { body: { ...fixtures.preferences, timezone: BROWSER_ZONE } },
    "GET /api/user/hero": async () => {
      await waitForHero;
      return {
        body: {
          ...fixtures.hero,
          level: story.level,
          peak_level: story.peak,
          xp: 0,
          xp_for_next: 15 + 12 * story.level,
          class: { ...fixtures.hero.class, current: "PALADIN" },
        },
      };
    },
    "GET /api/user/hero/events": () => ({ body: { ...fixtures.heroEvents, events: story.events } }),
  });
  return {
    api,
    setStory(level: number, peak: number, events: ReturnType<typeof gain>[]) {
      story = { level, peak, events };
    },
    delayHero(until: Promise<void>) { waitForHero = until; },
  };
}

function readCursor(page: Page, sub = "9000902") {
  return page.evaluate((id) => {
    const stored = localStorage.getItem(`ih.level-up.v1.${id}`);
    return stored ? JSON.parse(stored) : null;
  }, sub);
}

test("records history, shows an unseen weapon reveal on return and does not replay", async ({ page }) => {
  const story = await setup(page);
  await login(page);
  await expect.poll(() => readCursor(page)).toMatchObject({ peak: 4, latest: { level: 4 } });
  await expect(announcement(page)).toBeEmpty();

  story.setStory(5, 5, [gain(5)]);
  await page.reload();
  await expect(announcement(page)).toContainText("LEVEL UP! · LV 5");
  await expect(announcement(page)).toContainText("NEW: Iron sword");
  const effects = page.locator('[data-level-up-effects="PALADIN"]');
  await expect(effects).toBeVisible();
  await expect.poll(() => effects.evaluate((canvas: HTMLCanvasElement) =>
    canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data
      .some((value, index) => index % 4 === 3 && value > 0),
  )).toBe(true);
  await page.reload();
  await expect.poll(() => readCursor(page)).toMatchObject({ peak: 5, latest: { level: 5 } });
  await expect(announcement(page)).toBeEmpty();

  story.setStory(6, 6, [gain(6, "2026-10-17")]);
  await page.getByRole("button", { name: "SAVE", exact: true }).filter({ visible: true }).click();
  await expect(announcement(page)).toContainText("LEVEL UP! · LV 6");
  await expect(announcement(page)).not.toContainText("NEW:");
});

test("waits for the paired hero response and groups the new gear after a level-down", async ({ page }) => {
  const story = await setup(page);
  await login(page);
  await expect.poll(() => readCursor(page)).toMatchObject({ peak: 4 });

  story.setStory(6, 7, [gain(6), gain(7), gain(5)]);
  let releaseHero!: () => void;
  story.delayHero(new Promise<void>((resolve) => { releaseHero = resolve; }));
  const eventsResponse = page.waitForResponse((response) => response.url().includes("/api/user/hero/events?"));
  await page.getByRole("button", { name: "SAVE", exact: true }).filter({ visible: true }).click();
  await eventsResponse;
  await expect(announcement(page)).toBeEmpty();
  releaseHero();
  await expect(announcement(page)).toContainText("LEVEL UP! · LV 7");
  await expect(announcement(page)).toContainText("Iron sword · Round wooden shield, blue paint");
  await expect(announcement(page)).toBeEmpty();
  await expect(page.getByRole("region", { name: "Your hero" })).toContainText("Paladin, level 6,");
});

test("accounts in the same browser keep separate baselines", async ({ page }) => {
  const story = await setup(page);
  const first = fakeJwt({ sub: "9000101" });
  const second = fakeJwt({ sub: "9000102" });
  await login(page, first);
  await expect.poll(() => readCursor(page, "9000101")).toMatchObject({ peak: 4 });
  story.setStory(5, 5, [gain(5)]);
  await login(page, second);
  await expect.poll(() => readCursor(page, "9000102")).toMatchObject({ peak: 5 });
  await expect(announcement(page)).toBeEmpty();
  await login(page, first);
  await expect(announcement(page)).toContainText("LEVEL UP! · LV 5");
});

test("reduced motion keeps the item announcement static and leaves focus alone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const story = await setup(page);
  await login(page);
  await expect.poll(() => readCursor(page)).toMatchObject({ peak: 4 });

  story.setStory(5, 5, [gain(5)]);
  let releaseHero!: () => void;
  story.delayHero(new Promise<void>((resolve) => { releaseHero = resolve; }));
  await page.reload();
  const journal = page.getByRole("link", { name: "JOURNAL", exact: true }).filter({ visible: true });
  await journal.focus();
  releaseHero();
  await expect(announcement(page)).toContainText("LEVEL UP! · LV 5");
  await expect(announcement(page)).toContainText("NEW: Iron sword");
  await expect(page.locator("[data-level-up-effects], .level-up-hop")).toHaveCount(0);
  await expect(journal).toBeFocused();
});
