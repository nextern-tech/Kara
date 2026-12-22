import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { applications, auditLogs, inquiries, rateLimits, subscribers, users } from "@/db/schema";
import { hmacToken } from "@/lib/security";

const makePassword = () => `${randomBytes(16).toString("hex")}A9!`;

// Local write tests register several accounts; reset throttling so reruns stay deterministic.
test.beforeAll(async () => {
  if (
    process.env.RUN_WRITE_TESTS === "1" &&
    ["localhost", "127.0.0.1"].includes(new URL(process.env.DATABASE_URL || "http://x").hostname)
  ) {
    await db.delete(rateLimits);
  }
});

const routes = [
  "/",
  "/services",
  "/services/software",
  "/projects",
  "/projects/multi-region-cloud",
  "/insights",
  "/insights/product-discovery",
  "/careers",
  "/careers/devops-engineer",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/account",
  "/login",
  "/register",
  "/forgot-password",
  "/track",
  "/consultation",
  "/consultation?service=software",
  "/team",
  "/faq",
  "/engagement",
  "/search",
  "/search?q=" + encodeURIComponent("زیرساخت"),
];

test("protected routes redirect anonymous visitors to /login with safe next param", async ({ page }) => {
  for (const p of [
    "/admin",
    "/admin/users",
    "/admin/applications",
    "/admin/subscribers",
    "/admin/audit",
    "/account/settings",
    "/account/inquiries/00000000-0000-4000-8000-000000000000",
  ]) {
    await page.goto(p);
    await expect(page, p).toHaveURL(/\/login(\?next=|$)/);
  }
});

test("no internal link on the site points to a missing page", async ({ request }) => {
  const seen = new Set(["/"]);
  const queue = ["/"];
  const broken: string[] = [];
  while (queue.length) {
    const path = queue.shift()!;
    const res = await request.get(path);
    if (res.status() !== 200) {
      broken.push(`${path} → ${res.status()}`);
      continue;
    }
    for (const m of (await res.text()).matchAll(/href="(\/[^"#?]*)/g)) {
      const u = m[1];
      if (u.startsWith("/_next") || /\.(svg|png|jpe?g|webp|woff2|ico|xml|txt)$/.test(u) || seen.has(u)) continue;
      seen.add(u);
      queue.push(u);
    }
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThanOrEqual(25);
});

test("every public route renders with a heading, no overflow, and no fabricated claims", async ({ page }) => {
  const forbidden = ["hello@kara.group", "گروه فناوری اطلس", "فرهاد کریمی", "آرش کاظمی", "پروژه موفق"];
  for (const path of routes) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator("h1").first(), path).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    const text = await page.locator("body").innerText();
    for (const bad of forbidden) expect(text, `${path} should not contain ${bad}`).not.toContain(bad);
  }
  expect((await page.goto("/insights/missing"))?.status()).toBe(404);
});

test("navigation reaches insights and careers; filters and article details work", async ({ page }) => {
  await page.goto("/");
  await page.locator(".nb-desktop").getByRole("link", { name: "بینش‌ها" }).click();
  await expect(page.locator(".project-card")).toHaveCount(4);
  await page.getByRole("button", { name: "زیرساخت", exact: true }).click();
  await expect(page.locator(".project-card")).toHaveCount(1);
  await page.locator(".project-card").first().click();
  await expect(page.locator(".toc-box li")).toHaveCount(3);
  await expect(page.locator(".author-box")).toBeVisible();
  await page.locator(".related-link").first().click();
  await expect(page).toHaveURL(/\/insights\//);
  await page.locator(".nb-desktop").getByRole("button", { name: "شرکت" }).click();
  await page
    .locator("#nb-company")
    .getByRole("link", { name: /فرصت‌های شغلی/ })
    .click();
  await expect(page.locator(".job-row")).toHaveCount(4);
  await page.getByRole("button", { name: "زیرساخت", exact: true }).click();
  await expect(page.locator(".job-row")).toHaveCount(1);
});

test("scope estimator calculates indicative plan and pre-fills consultation form", async ({ page }) => {
  await page.goto("/engagement");
  await page.getByRole("button", { name: "مهندسی زیرساخت" }).click();
  await page.getByRole("button", { name: "مقیاس گسترده" }).click();
  await expect(page.locator(".estimator-result")).toContainText("۵ تا ۷ متخصص");
  await page.getByRole("link", { name: "ثبت درخواست با این مشخصات" }).click();
  await expect(page).toHaveURL(/\/consultation\?service=infrastructure/);
  await expect(page.locator("select[name='service']")).toHaveValue("infrastructure");
  await expect(page.locator("textarea[name='message']")).toHaveValue(/مهندسی زیرساخت/);
});

test("consultation dialog chunk loads lazily on first open", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.locator(".nb-cta").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("security guards: malformed Origin, weak password, honeypot, and health check", async ({ request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  const h = await health.json();
  expect(h.ok).toBe(true);
  // Detailed checks are only returned when HEALTH_TOKEN is presented.
  expect(h.checks).toBeUndefined();

  // Malformed Origin must yield 403, not 503.
  const badOrigin = await request.post("/api/newsletter", {
    headers: { Origin: "not-a-valid-url", "Content-Type": "application/json" },
    data: { email: "test@example.invalid" },
  });
  expect(badOrigin.status()).toBe(403);

  const nullOrigin = await request.post("/api/newsletter", {
    headers: { Origin: "null", "Content-Type": "application/json" },
    data: { email: "test@example.invalid" },
  });
  expect(nullOrigin.status()).toBe(403);

  // Weak passwords rejected with 422.
  const weak = await request.post("/api/register", {
    data: { name: "کاربر تست", email: "weak-pw@example.invalid", password: "password123" },
  });
  expect(weak.status()).toBe(422);

  // Honeypot silently returns 201 without persisting.
  const botEmail = `bot-${randomBytes(5).toString("hex")}@example.invalid`;
  const hp = await request.post("/api/inquiries", {
    data: {
      name: "ربات",
      email: botEmail,
      company: "",
      service: "software",
      message: "پیام اسپم خودکار برای بررسی فیلد تله ربات.",
      consent: true,
      website: "https://spam.example",
    },
  });
  expect(hp.status()).toBe(201);
  expect(await db.select().from(inquiries).where(eq(inquiries.email, botEmail))).toHaveLength(0);
});

test("careers application validates URLs, persists, and supports OXJ tracking", async ({ page, request }) => {
  const connection = process.env.DATABASE_URL || "";
  test.skip(
    process.env.RUN_WRITE_TESTS !== "1" ||
      !["localhost", "127.0.0.1"].includes(new URL(connection).hostname) ||
      !!process.env.RESEND_API_KEY,
    "Write tests require explicit local opt-in.",
  );
  const email = `kara-job-${randomBytes(5).toString("hex")}@example.invalid`;
  try {
    await page.goto("/careers/data-scientist");
    const form = page.locator("#apply form");
    await form.locator('[name="name"]').fill("متقاضی آزمون");
    await form.locator('[name="email"]').fill(email);
    await form.locator('[name="link"]').fill("http://insecure.example");
    await form.locator("textarea").fill("تجربه عملی در تحلیل داده و ساخت خطوط پردازش و مدل‌های پیش‌بینی.");
    await form.locator("input[type=checkbox]").check();
    await form.getByRole("button", { name: "ارسال درخواست" }).click();
    await expect(form.locator(".form-error")).toContainText("https");

    // Localhost/private URLs are also rejected.
    await form.locator('[name="link"]').fill("https://localhost/cv");
    await form.getByRole("button", { name: "ارسال درخواست" }).click();
    await expect(form.locator(".form-error")).toContainText("https");

    await form.locator('[name="link"]').fill("https://portfolio.example/me");
    await form.getByRole("button", { name: "ارسال درخواست" }).click();
    await expect(page.locator("#apply .success-panel")).toBeVisible();
    const reference = (await page.locator("#apply .reference-box code").textContent())!;
    expect(reference).toMatch(/^OXJ-[A-F0-9]{12}$/);

    const rows = await db.select().from(applications).where(eq(applications.email, email));
    expect(rows).toHaveLength(1);
    expect(rows[0].jobId).toBe("data-scientist");
    expect(rows[0].status).toBe("received");

    // Applicant can track OXJ reference without leaking message or email.
    const tracked = await request.post("/api/inquiries/track", { data: { email, reference } });
    expect(tracked.status()).toBe(200);
    const body = await tracked.json();
    expect(body.kind).toBe("application");
    expect(body.status).toBe("received");
    expect(body).not.toHaveProperty("message");
    expect(body).not.toHaveProperty("email");

    // Anonymous users receive 401.
    const guarded = await page.request.patch(`/api/admin/applications/${rows[0].id}`, {
      data: { status: "reviewing", previous: "received" },
    });
    expect(guarded.status()).toBe(401);
  } finally {
    await db.delete(applications).where(eq(applications.email, email));
    await db.delete(auditLogs).where(eq(auditLogs.actorEmail, email));
  }
});

test("site search ranks matching content and handles no results", async ({ page }) => {
  await page.goto("/search");
  await page.getByLabel("عبارت جستجو").fill("ابری");
  await page.getByRole("button", { name: "جستجو", exact: true }).click();
  await expect(page.locator(".insight-row").first()).toBeVisible();
  await expect(page.locator(".insight-row").first()).toContainText("ابری");
  await page.goto("/search?q=" + encodeURIComponent("واژه‌ای-که-وجود-ندارد"));
  await expect(page.locator(".empty-state")).toBeVisible();
});

test("newsletter validates and accepts subscription idempotently", async ({ page }) => {
  test.skip(process.env.RUN_WRITE_TESTS !== "1", "Write test requires opt-in.");
  const email = `kara-nl-${Date.now()}@example.invalid`;
  try {
    await page.goto("/about");
    const form = page.locator(".newsletter");
    await form.locator('input[name="newsletter_email"]').fill("not-an-email");
    await form.locator("button").click();
    await expect(form.locator(".nl-err")).toBeVisible();
    for (let i = 0; i < 2; i++) {
      await form.locator('input[name="newsletter_email"]').fill(email);
      await form.locator("button").click();
      await expect(form.locator(".nl-ok")).toBeVisible();
    }
    expect(await db.select().from(subscribers).where(eq(subscribers.email, email))).toHaveLength(1);
  } finally {
    await db.delete(subscribers).where(eq(subscribers.email, email));
  }
});

test("newsletter unsubscribe stays inert on GET and only mutates on POST", async ({ request }) => {
  test.skip(process.env.RUN_WRITE_TESTS !== "1", "Write test requires opt-in.");
  const email = `kara-unsub-${Date.now()}@example.invalid`;
  try {
    await db
      .insert(subscribers)
      .values({ email, status: "active" })
      .onConflictDoUpdate({ target: subscribers.email, set: { status: "active", unsubscribedAt: null } });
    const token = hmacToken("unsubscribe", email);
    const query = `email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;

    // GET only renders a confirmation page: no state change.
    const getRes = await request.get(`/api/newsletter/unsubscribe?${query}`);
    expect(getRes.status()).toBe(200);
    let [row] = await db.select().from(subscribers).where(eq(subscribers.email, email));
    expect(row.status).toBe("active");

    // POST performs the unsubscribe.
    const postRes = await request.post("/api/newsletter/unsubscribe", { form: { email, token } });
    expect(postRes.status()).toBe(200);
    [row] = await db.select().from(subscribers).where(eq(subscribers.email, email));
    expect(row.status).toBe("unsubscribed");

    // Forged token is rejected without mutating.
    const badPost = await request.post("/api/newsletter/unsubscribe", {
      form: { email, token: "x".repeat(43) },
    });
    expect(badPost.status()).toBe(400);
  } finally {
    await db.delete(subscribers).where(eq(subscribers.email, email));
  }
});

test("inquiry detail privacy, member cancel, admin role/suspension, and notes", async ({ browser, request }) => {
  test.skip(process.env.RUN_WRITE_TESTS !== "1" || !!process.env.RESEND_API_KEY, "Write test requires opt-in.");
  const mk = () => ({
    email: `kara-r-${randomBytes(5).toString("hex")}@example.invalid`,
    password: makePassword(),
  });
  const owner = mk(),
    other = mk();
  try {
    for (const u of [owner, other])
      expect((await request.post("/api/register", { data: { name: "کاربر آزمون", ...u } })).status()).toBe(201);

    const login = async (u: typeof owner, path = "/login") => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto(path);
      await page.locator('.auth-form input[name="email"]').fill(u.email);
      await page.locator('.auth-form input[name="password"]').fill(u.password);
      await page.getByRole("button", { name: "ورود به پنل" }).click();
      await expect(page.locator(".dashboard")).toBeVisible();
      return { ctx, page };
    };

    // Open-redirect attempt must fall back to /account.
    const a = await login(owner, "/login?next=//evil.example");
    await expect(a.page).toHaveURL(/\/account$/);

    // Profile name update refreshes immediately on /account.
    await a.page.goto("/account/settings");
    await a.page.locator('input[name="name"]').fill("نام تازه آزمون");
    await a.page.getByRole("button", { name: "ذخیره تغییرات" }).click();
    await expect(a.page.locator(".form-notice")).toContainText("به‌روزرسانی");
    await a.page.goto("/account");
    await expect(a.page.locator(".dashboard-head h1")).toContainText("نام تازه آزمون");

    const created = await a.page.request.post("/api/inquiries", {
      data: {
        name: "نام تازه آزمون",
        email: owner.email,
        company: "",
        service: "software",
        message: "درخواست آزمایشی برای بررسی صفحه جزئیات.",
        consent: true,
      },
    });
    expect(created.status()).toBe(201);
    const { reference } = await created.json();
    const [row] = await db.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.reference, reference));

    await a.page.goto(`/account/inquiries/${row.id}`);
    await expect(a.page.locator(".timeline li.done")).toHaveCount(1);
    await a.page.locator('.thread-form textarea[name="note"]').fill("توضیح تکمیلی از طرف متقاضی برای بررسی تیم.");
    await a.page.getByRole("button", { name: "ارسال پیام" }).click();
    await expect(a.page.locator(".thread-item")).toHaveCount(1);

    // Members cannot export CSV (403).
    expect((await a.page.request.get("/api/admin/export?type=inquiries")).status()).toBe(403);

    const b = await login(other);
    await b.page.goto(`/account/inquiries/${row.id}`);
    await expect(b.page.locator("h1")).toHaveText("این مسیر پیدا نشد.");
    expect(await b.page.content()).not.toContain("صفحه جزئیات");
    expect(await b.page.content()).not.toContain(reference);
    await b.page.goto("/admin/users");
    await expect(b.page).toHaveURL(/\/account$/);

    await db.update(users).set({ role: "admin" }).where(eq(users.email, owner.email));
    await a.ctx.close();
    const admin = await login(owner);
    await admin.page.goto(`/admin/users?q=${encodeURIComponent(other.email)}`);
    const tr = admin.page.locator("tbody tr").filter({ hasText: other.email });
    await tr.getByRole("button", { name: "ارتقا به مدیر" }).click();
    await tr.getByRole("button", { name: "تأیید" }).click();
    await expect(tr.locator(".status-tag").first()).toHaveText("مدیر");

    // Role change revoked the old session.
    await b.page.goto("/admin");
    await expect(b.page).toHaveURL(/\/login/);

    // Verify CSV export works for admins, and subscribers page renders cleanly (no server-component onClick crash).
    const csvRes = await admin.page.request.get("/api/admin/export?type=inquiries");
    expect(csvRes.status()).toBe(200);
    expect(await csvRes.text()).toContain(reference);
    await admin.page.goto("/admin/subscribers");
    await expect(admin.page.locator("h1")).toHaveText("مشترکین خبرنامه");

    // Internal notes stay hidden from members.
    await admin.page.goto(`/account/inquiries/${row.id}`);
    await admin.page.locator('.thread-form input[type="checkbox"]').check();
    await admin.page.locator('.thread-form textarea[name="note"]').fill("یادداشت محرمانه تیم بررسی داخلی.");
    await admin.page.getByRole("button", { name: "ثبت یادداشت داخلی" }).click();
    await expect(admin.page.locator(".internal-tag")).toBeVisible();

    await admin.page.locator('.thread-form input[type="checkbox"]').uncheck();
    await admin.page.locator('.thread-form textarea[name="note"]').fill("پاسخ عمومی برای متقاضی.");
    await admin.page.getByRole("button", { name: "ارسال پیام" }).click();
    await expect(admin.page.locator(".thread-item")).toHaveCount(3);

    // Demote owner back to member and confirm internal note is stripped + member can cancel received inquiry.
    await db.update(users).set({ role: "member" }).where(eq(users.email, owner.email));
    await admin.ctx.close();
    const memberCheck = await login(owner);
    await memberCheck.page.goto(`/account/inquiries/${row.id}`);
    await expect(memberCheck.page.locator(".thread-item")).toHaveCount(2);
    expect(await memberCheck.page.content()).toContain("پاسخ عمومی برای متقاضی.");
    expect(await memberCheck.page.content()).not.toContain("یادداشت محرمانه تیم بررسی داخلی.");

    await memberCheck.page.getByRole("button", { name: "لغو درخواست" }).click();
    await memberCheck.page.getByRole("button", { name: "تأیید لغو" }).click();
    await expect(memberCheck.page.locator(".timeline li.cancelled")).toBeVisible();

    // Closed inquiry rejects new member notes.
    const closedNote = await memberCheck.page.request.post(`/api/inquiries/${row.id}/notes`, {
      data: { body: "پیام بعد از لغو", internal: false },
    });
    expect(closedNote.status()).toBe(422);

    await memberCheck.ctx.close();
    await b.ctx.close();
  } finally {
    for (const u of [owner, other]) {
      await db.delete(inquiries).where(eq(inquiries.email, u.email));
      await db.delete(auditLogs).where(eq(auditLogs.actorEmail, u.email));
      await db.delete(users).where(eq(users.email, u.email));
    }
  }
});
