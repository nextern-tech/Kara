import { expect, test } from "@playwright/test";

const widths = [320, 375, 414, 768, 1024, 1280, 1440];
const routes = [
  "/",
  "/services/software",
  "/projects",
  "/projects/multi-region-cloud",
  "/insights",
  "/insights/product-discovery",
  "/careers",
  "/careers/devops-engineer",
  "/team",
  "/engagement",
  "/consultation",
  "/search?q=" + encodeURIComponent("ابری"),
  "/faq",
  "/login",
  "/contact",
];

test("no route overflows horizontally and text stays readable at any width", async ({ page }) => {
  test.setTimeout(180_000);
  const problems: string[] = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: "load" });
      const r = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > innerWidth;
        // Visible Persian body text smaller than 11px is hard to read on phones.
        const tiny = [...document.querySelectorAll("p, a, button, li, label, small, span")]
          .filter(
            (e) =>
              (e as HTMLElement).offsetParent && /[\u0600-\u06FF]/.test(e.textContent || "") && e.children.length === 0,
          )
          .filter((e) => parseFloat(getComputedStyle(e).fontSize) < 10.5)
          .map((e) => `${e.tagName}.${e.className}:${parseFloat(getComputedStyle(e).fontSize)}px`);
        return { overflow, tiny: [...new Set(tiny)].slice(0, 3) };
      });
      if (r.overflow) problems.push(`${width}px ${route}: horizontal overflow`);
      if (r.tiny.length) problems.push(`${width}px ${route}: tiny text ${r.tiny.join(", ")}`);
    }
  }
  expect(problems).toEqual([]);
});

test("navbar: drawer below 1100px, dropdowns on desktop, sticky on scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator(".nb-desktop")).toBeHidden();
  await page.getByRole("button", { name: "باز کردن منو" }).click();
  await expect(page.locator("#nb-drawer")).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await page.locator("#nb-drawer").getByRole("button", { name: "خدمات و راهکارها" }).click();
  await expect(page.locator("#nb-drawer .nb-d-sub a")).toHaveCount(5);
  await page.keyboard.press("Escape");
  await expect(page.locator("#nb-drawer")).toBeHidden();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".nb-desktop").getByRole("button", { name: "خدمات" }).click();
  await expect(page.locator("#nb-services .nb-mega-item")).toHaveCount(4);
  await page.mouse.click(700, 600); // outside click closes
  await expect(page.locator("#nb-services")).toBeHidden();
  await page.mouse.wheel(0, 1500);
  await expect(page.locator(".nb")).toHaveClass(/nb-scrolled/);
  expect(await page.locator(".nb").evaluate((e) => e.getBoundingClientRect().top)).toBe(0);
});
