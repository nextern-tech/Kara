import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, applications, inquiries, rateLimits, users } from "@/db/schema";

const makePassword = () => `${randomBytes(16).toString("hex")}A9!`;

test.beforeAll(async () => {
  if (
    process.env.RUN_WRITE_TESTS === "1" &&
    ["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL || "http://x").hostname)
  ) {
    await db.delete(rateLimits);
  }
});

test("landing diagram, service navigation and accessible consultation dialog", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator(".service-card")).toHaveCount(4);
  await expect(page.locator(".commitment-card")).toHaveCount(3);
  await page.getByRole("button", { name: "معرفی هسته فناوری" }).click();
  await expect(page.locator(".layer-note")).toContainText("هسته فناوری");
  await page.getByRole("button", { name: "بستن توضیح لایه" }).click();
  await page.locator(".nb-desktop").getByRole("button", { name: "خدمات" }).click();
  await page.locator("#nb-services a[href='/services/software']").click();
  await expect(page.locator("h1")).toHaveText("توسعه نرم‌افزار");
  await page.getByRole("button", { name: "مشاوره توسعه نرم‌افزار" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator("dialog select")).toHaveValue("software");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("reference architecture filters, search, empty state and detail page", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.locator(".project-card")).toHaveCount(4);
  await page.getByRole("button", { name: "هوش مصنوعی", exact: true }).click();
  await expect(page.locator(".project-card")).toHaveCount(1);
  await page.getByLabel("جستجوی پروژه", { exact: true }).fill("پروژه ناموجود");
  await expect(page.locator(".empty-state")).toBeVisible();
  await page.getByRole("button", { name: "نمایش همه پروژه‌ها" }).click();
  await expect(page.locator(".project-card")).toHaveCount(4);
  await page.locator(".project-card").first().click();
  await expect(page.locator("h1")).toHaveText("معماری مرجع زیرساخت ابری و استقرار خودکار");
  await expect(page.locator(".case-highlight-cell")).toHaveCount(3);
  await expect(page.locator(".blueprint-note")).toBeVisible();
});

test("mobile navigation and overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  await page.getByRole("button", { name: "باز کردن منو" }).click();
  await expect(page.locator("#nb-drawer")).toBeVisible();
  await page.locator("#nb-drawer").getByRole("link", { name: "تماس با ما", exact: true }).click();
  await expect(page.locator("#nb-drawer")).toBeHidden();
  await page.locator(".faq-list summary").first().click();
  await expect(page.locator(".faq-list details").first()).toHaveAttribute("open", "");
  await page.locator(".contact-card").first().getByRole("button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("member submission, tracking, state machine and authorized admin workflow", async ({ page, request, baseURL }) => {
  const connection = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL || "";
  test.skip(
    process.env.RUN_WRITE_TESTS !== "1" ||
      !["localhost", "127.0.0.1"].includes(new URL(connection).hostname) ||
      !["localhost", "127.0.0.1"].includes(new URL(baseURL!).hostname) ||
      !!process.env.RESEND_API_KEY,
    "Write tests require explicit opt-in, local DB/preview, and disabled outbound mail.",
  );
  const email = `onyx-e2e-${randomBytes(6).toString("hex")}@example.invalid`;
  const password = makePassword();
  try {
    await page.goto("/account");
    await page.getByRole("button", { name: "ساخت حساب", exact: true }).click();
    await page.locator('.auth-form input[name="name"]').fill("کاربر آزمون");
    await page.locator('.auth-form input[name="email"]').fill(email);
    await page.locator('.auth-form input[name="password"]').fill(password);
    const callback = page.waitForResponse((r) => r.url().includes("/api/auth/callback/credentials"), {
      timeout: 60000,
    });
    await page.getByRole("button", { name: "ساخت حساب و ورود" }).click();
    await callback;
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.locator(".dashboard")).toBeVisible();

    await page.getByRole("button", { name: "درخواست جدید", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('[name="name"]').fill("کاربر آزمون");
    await dialog.locator('[name="email"]').fill(email);
    await dialog.locator("select").selectOption("infrastructure");
    await dialog.locator("textarea").fill("درخواست آزمایشی برای بررسی عملکرد کامل ثبت و پیگیری پروژه.");
    await dialog.locator("input[type=checkbox]").check();
    await dialog.getByRole("button", { name: "ثبت درخواست مشاوره", exact: true }).click();
    await expect(dialog.locator(".success-panel")).toBeVisible();
    const reference = (await dialog.locator(".reference-box code").textContent())!;
    expect(reference).toMatch(/^OX-[A-F0-9]{16}$/);

    await dialog.getByRole("button", { name: "مشاهده وضعیت درخواست" }).click();
    await dialog.getByRole("button", { name: "بررسی وضعیت" }).click();
    await expect(dialog.locator(".tracking-result .status-tag")).toHaveText("ثبت‌شده");
    await page.keyboard.press("Escape");
    await expect(page.locator(".inquiry-row")).toHaveCount(1);

    const [record] = await db.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.reference, reference));
    // Anonymous caller gets 401; signed-in member attempting admin transition gets 403.
    const anonPatch = await request.patch(`/api/inquiries/${record.id}`, {
      data: { status: "reviewing", previous: "received" },
    });
    expect(anonPatch.status()).toBe(401);
    const memberPatch = await page.request.patch(`/api/inquiries/${record.id}`, {
      data: { status: "reviewing", previous: "received" },
    });
    expect(memberPatch.status()).toBe(403);

    await db
      .update(users)
      .set({ role: "admin", sessionVersion: sql`${users.sessionVersion}+1` })
      .where(eq(users.email, email));
    await page.reload();
    await expect(page.locator(".auth-form")).toBeVisible();

    await page.locator('.auth-form input[name="email"]').fill(email);
    await page.locator('.auth-form input[name="password"]').fill(password);
    const adminCallback = page.waitForResponse((r) => r.url().includes("/api/auth/callback/credentials"), {
      timeout: 60000,
    });
    await page.getByRole("button", { name: "ورود به پنل", exact: true }).click();
    await adminCallback;
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.locator(".dashboard-head .kicker")).toHaveText("میز مدیریت اونیکس");

    // Invalid state transition (skipping stages) is rejected by the state machine.
    const invalidJump = await page.request.patch(`/api/inquiries/${record.id}`, {
      data: { status: "completed", previous: "received" },
    });
    expect(invalidJump.status()).toBe(422);

    const row = page.locator(".inquiry-row").filter({ hasText: reference });
    await row.locator("summary").click();
    await row.getByRole("button", { name: "مرحله بعد: در حال بررسی" }).click();
    await row.getByRole("button", { name: "تأیید تغییر" }).click();
    await expect(row.locator(".status-tag").first()).toHaveText("در حال بررسی");

    const tracking = await request.post("/api/inquiries/track", { data: { email, reference } });
    expect(tracking.ok()).toBe(true);
    const body = await tracking.json();
    expect(body.kind).toBe("inquiry");
    expect(body.history).toHaveLength(2);
    expect(body.status).toBe("reviewing");
    expect(body).not.toHaveProperty("message");
    expect(body).not.toHaveProperty("email");

    // Audit log captured the status change.
    await page.goto("/admin/audit");
    await expect(page.locator("tbody")).toContainText("تغییر وضعیت درخواست");

    // Actor filter narrows the audit trail to this operator.
    await page.goto(`/admin/audit?actor=${encodeURIComponent(email)}`);
    await expect(page.locator("tbody")).toContainText("تغییر وضعیت درخواست");
    await expect(page.locator("tbody")).toContainText(email);

    // Application detail page shows the review timeline and accepted notes.
    const appEmail = `onyx-app-${randomBytes(6).toString("hex")}@example.invalid`;
    const appCreated = await page.request.post("/api/careers", {
      data: {
        name: "متقاضی آزمون",
        email: appEmail,
        jobId: "devops-engineer",
        link: "https://example.invalid/cv",
        message: "درخواست آزمایشی برای بررسی صفحه جزئیات و سابقه.",
        consent: true,
        website: "",
      },
    });
    expect(appCreated.status()).toBe(201);
    const appReference = (await appCreated.json()).reference as string;
    const [app] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.reference, appReference));
    expect(app).toBeTruthy();

    const advance = await page.request.patch(`/api/admin/applications/${app.id}`, {
      data: { status: "reviewing", previous: "received", note: "بررسی اولیه انجام شد." },
    });
    expect(advance.ok()).toBe(true);

    await page.goto(`/admin/applications/${app.id}`);
    await expect(page.locator("h1")).toHaveText("متقاضی آزمون");
    await expect(page.locator(".timeline")).toContainText("بررسی اولیه انجام شد.");
    await expect(page.locator(".timeline")).toContainText("در حال بررسی");
    await expect(page.locator("textarea")).toBeVisible();
    await db.delete(applications).where(eq(applications.id, app.id));
    await db.delete(auditLogs).where(eq(auditLogs.actorEmail, appEmail));

    await page.goto("/account");
    await page.getByRole("button", { name: "خروج", exact: true }).click();
    await expect(page.locator(".auth-form")).toBeVisible();
  } finally {
    await db.delete(inquiries).where(eq(inquiries.email, email));
    await db.delete(auditLogs).where(eq(auditLogs.actorEmail, email));
    await db.delete(users).where(eq(users.email, email));
  }
});

test("insights RSS feed and structured data", async ({ page, request }) => {
  const feed = await request.get("/insights/feed.xml");
  expect(feed.status()).toBe(200);
  expect(feed.headers()["content-type"]).toContain("application/rss+xml");
  const xml = await feed.text();
  expect(xml).toContain("<rss");
  expect(xml).toContain("/insights/cloud-migration-roadmap");
  expect(xml).toContain("<pubDate>");

  await page.goto("/insights/cloud-migration-roadmap");
  const articleLd = await page.evaluate(() =>
    Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
      .map((el) => el.textContent ?? "")
      .join("\n"),
  );
  expect(articleLd).toContain('"Article"');
  expect(articleLd).toContain("cloud-migration-roadmap");

  if (process.env.APP_ORIGIN) {
    await page.goto("/");
    const orgLd = await page.evaluate(() =>
      Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
        .map((el) => el.textContent ?? "")
        .join("\n"),
    );
    expect(orgLd).toContain('"Organization"');
  }
});
