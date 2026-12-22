import { boolean, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

export const roleEnum = pgEnum("kara_role", ["member", "admin"]);
export const userStatusEnum = pgEnum("kara_user_status", ["active", "suspended"]);
export const statusEnum = pgEnum("kara_request_status", [
  "received",
  "reviewing",
  "contacted",
  "completed",
  "cancelled",
]);
export const priorityEnum = pgEnum("kara_priority", ["low", "normal", "high"]);
export const applicationStatusEnum = pgEnum("kara_application_status", [
  "received",
  "reviewing",
  "interview",
  "accepted",
  "archived",
]);
export const subscriberStatusEnum = pgEnum("kara_subscriber_status", ["active", "unsubscribed"]);

export const users = pgTable(
  "kara_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 254 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    // Incremented on password change, role change, suspension, or manual session revocation.
    sessionVersion: integer("session_version").default(0).notNull(),
    role: roleEnum("role").default("member").notNull(),
    status: userStatusEnum("status").default("active").notNull(),
    failedLoginCount: integer("failed_login_count").default(0).notNull(),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("kara_users_date_idx").on(t.createdAt), index("kara_users_role_status_idx").on(t.role, t.status)],
);

export const inquiries = pgTable(
  "kara_inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: varchar("reference", { length: 24 }).notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    assigneeId: uuid("assignee_id").references(() => users.id, { onDelete: "set null" }),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    company: varchar("company", { length: 160 }).notNull().default(""),
    service: varchar("service", { length: 50 }).notNull(),
    message: text("message").notNull(),
    status: statusEnum("status").default("received").notNull(),
    priority: priorityEnum("priority").default("normal").notNull(),
    mailStatus: varchar("mail_status", { length: 16 }).default("pending").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("kara_inquiries_owner_date_idx").on(t.userId, t.createdAt),
    index("kara_inquiries_status_date_idx").on(t.status, t.createdAt),
    index("kara_inquiries_assignee_idx").on(t.assigneeId),
    index("kara_inquiries_date_idx").on(t.createdAt),
  ],
);

export const inquiryHistory = pgTable(
  "kara_inquiry_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    fromStatus: statusEnum("from_status"),
    status: statusEnum("status").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    note: varchar("note", { length: 500 }).notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("kara_history_request_date_idx").on(t.inquiryId, t.createdAt)],
);

export const inquiryNotes = pgTable(
  "kara_inquiry_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inquiryId: uuid("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    authorName: varchar("author_name", { length: 100 }).notNull(),
    authorRole: roleEnum("author_role").notNull(),
    body: text("body").notNull(),
    // Internal notes are visible only to admins and stripped before rendering member views.
    internal: boolean("internal").default(false).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("kara_notes_inquiry_date_idx").on(t.inquiryId, t.createdAt)],
);

export const applications = pgTable(
  "kara_applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: varchar("reference", { length: 24 }).notNull().unique(),
    jobId: varchar("job_id", { length: 60 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    link: varchar("link", { length: 300 }).notNull().default(""),
    message: text("message").notNull(),
    status: applicationStatusEnum("status").default("received").notNull(),
    mailStatus: varchar("mail_status", { length: 16 }).default("pending").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("kara_applications_date_idx").on(t.createdAt),
    index("kara_applications_job_date_idx").on(t.jobId, t.createdAt),
    index("kara_applications_status_date_idx").on(t.status, t.createdAt),
  ],
);

export const applicationHistory = pgTable(
  "kara_application_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    fromStatus: applicationStatusEnum("from_status"),
    status: applicationStatusEnum("status").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    note: varchar("note", { length: 500 }).notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("kara_app_history_date_idx").on(t.applicationId, t.createdAt)],
);

export const subscribers = pgTable(
  "kara_subscribers",
  {
    email: varchar("email", { length: 254 }).primaryKey(),
    status: subscriberStatusEnum("status").default("active").notNull(),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("kara_subscribers_status_date_idx").on(t.status, t.createdAt)],
);

export const auditLogs = pgTable(
  "kara_audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: varchar("actor_email", { length: 254 }).notNull().default(""),
    action: varchar("action", { length: 64 }).notNull(),
    targetType: varchar("target_type", { length: 40 }).notNull(),
    targetId: varchar("target_id", { length: 120 }).notNull().default(""),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ipHash: varchar("ip_hash", { length: 64 }).notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [
    index("kara_audit_date_idx").on(t.createdAt),
    index("kara_audit_action_date_idx").on(t.action, t.createdAt),
    index("kara_audit_target_idx").on(t.targetType, t.targetId),
  ],
);

export const rateLimits = pgTable(
  "kara_rate_limits",
  {
    key: varchar("key", { length: 64 }).primaryKey(),
    hits: integer("hits").notNull().default(1),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("kara_rate_limits_expiry_idx").on(t.expiresAt)],
);

export const resetTokens = pgTable(
  "kara_reset_tokens",
  {
    digest: varchar("digest", { length: 64 }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("kara_reset_tokens_user_idx").on(t.userId)],
);
