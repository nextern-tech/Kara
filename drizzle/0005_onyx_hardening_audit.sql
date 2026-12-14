CREATE TYPE "public"."onyx_priority" AS ENUM('low', 'normal', 'high');--> statement-breakpoint
CREATE TYPE "public"."onyx_subscriber_status" AS ENUM('active', 'unsubscribed');--> statement-breakpoint
CREATE TYPE "public"."onyx_user_status" AS ENUM('active', 'suspended');--> statement-breakpoint
ALTER TYPE "public"."onyx_request_status" ADD VALUE 'cancelled';--> statement-breakpoint
CREATE TABLE "onyx_application_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"from_status" "onyx_application_status",
	"status" "onyx_application_status" NOT NULL,
	"actor_id" uuid,
	"note" varchar(500) DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "onyx_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"actor_email" varchar(254) DEFAULT '' NOT NULL,
	"action" varchar(64) NOT NULL,
	"target_type" varchar(40) NOT NULL,
	"target_id" varchar(120) DEFAULT '' NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ip_hash" varchar(64) DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "onyx_applications" ADD COLUMN "mail_status" varchar(16) DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_inquiries" ADD COLUMN "assignee_id" uuid;--> statement-breakpoint
ALTER TABLE "onyx_inquiries" ADD COLUMN "priority" "onyx_priority" DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_inquiry_history" ADD COLUMN "from_status" "onyx_request_status";--> statement-breakpoint
ALTER TABLE "onyx_inquiry_history" ADD COLUMN "note" varchar(500) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_subscribers" ADD COLUMN "status" "onyx_subscriber_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_subscribers" ADD COLUMN "unsubscribed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "onyx_users" ADD COLUMN "status" "onyx_user_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_users" ADD COLUMN "failed_login_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_users" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "onyx_users" ADD COLUMN "last_login_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "onyx_users" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_application_history" ADD CONSTRAINT "onyx_application_history_application_id_onyx_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."onyx_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "onyx_application_history" ADD CONSTRAINT "onyx_application_history_actor_id_onyx_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."onyx_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "onyx_audit_logs" ADD CONSTRAINT "onyx_audit_logs_actor_id_onyx_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."onyx_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "onyx_app_history_date_idx" ON "onyx_application_history" USING btree ("application_id","created_at");--> statement-breakpoint
CREATE INDEX "onyx_audit_date_idx" ON "onyx_audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "onyx_audit_action_date_idx" ON "onyx_audit_logs" USING btree ("action","created_at");--> statement-breakpoint
CREATE INDEX "onyx_audit_target_idx" ON "onyx_audit_logs" USING btree ("target_type","target_id");--> statement-breakpoint
ALTER TABLE "onyx_inquiries" ADD CONSTRAINT "onyx_inquiries_assignee_id_onyx_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."onyx_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "onyx_inquiries_assignee_idx" ON "onyx_inquiries" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "onyx_subscribers_status_date_idx" ON "onyx_subscribers" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "onyx_users_role_status_idx" ON "onyx_users" USING btree ("role","status");