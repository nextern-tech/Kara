import { expect, test } from "@playwright/test";

// The page must be styled on the first paint, not repaired after hydration.
// Reproduce an unavailable CSS chunk while preserving the actual page response.
for (const screen of [
  { name: "desktop", width: 1440, height: 960, layout: "grid" },
  { name: "mobile", width: 390, height: 844, layout: "flex" },
]) {
  test(`server-rendered ${screen.name} design survives unavailable stylesheets`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: screen.width, height: screen.height },
      javaScriptEnabled: false,
    });
    try {
      await context.route("**/*", (route) =>
        route.request().resourceType() === "stylesheet" ? route.abort() : route.continue(),
      );
      const page = await context.newPage();
      const response = await page.goto("/", { waitUntil: "load" });
      expect(response?.ok()).toBe(true);
      await expect(page.locator(".hero-shell")).toHaveCSS("display", screen.layout);
      await expect(page.locator(".hero-actions .primary")).toHaveCSS("background-color", "rgb(41, 87, 221)");
      await expect(page.locator(".service-grid")).toHaveCSS("display", "grid");
      expect(
        await page.locator("h1").evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
      ).toBeGreaterThan(40);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const hasFont = await page.evaluate(async () => {
        await document.fonts.ready;
        return Array.from(document.fonts).some((face) => face.family.includes("Vazirmatn") && face.status === "loaded");
      });
      expect(hasFont).toBe(true);
      // A direct visit to a nested route must not depend on visiting the homepage first.
      await page.goto("/projects", { waitUntil: "load" });
      await expect(page.locator(".project-grid")).toHaveCSS("display", "grid");
      await expect(page.locator(".project-card").first()).toHaveCSS("border-top-style", "solid");
    } finally {
      await context.close();
    }
  });
}
