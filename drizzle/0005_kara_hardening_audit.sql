CREATE TYPE "public"."kara_priority" AS ENUM('low', 'normal', 'high');--> statement-breakpoint
CREATE TYPE "public"."kara_subscriber_status" AS ENUM('active', 'unsubscribed');--> statement-breakpoint
CREATE TYPE "public"."kara_user_status" AS ENUM('active', 'suspended');--> statement-breakpoint
ALTER TYPE "public"."kara_request_status" ADD VALUE 'cancelled';--> statement-breakpoint
CREATE TABLE "kara_application_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"from_status" "kara_application_status",
	"status" "kara_application_status" NOT NULL,
	"actor_id" uuid,
	"note" varchar(500) DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kara_audit_logs" (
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
ALTER TABLE "kara_applications" ADD COLUMN "mail_status" varchar(16) DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_inquiries" ADD COLUMN "assignee_id" uuid;--> statement-breakpoint
ALTER TABLE "kara_inquiries" ADD COLUMN "priority" "kara_priority" DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_inquiry_history" ADD COLUMN "from_status" "kara_request_status";--> statement-breakpoint
ALTER TABLE "kara_inquiry_history" ADD COLUMN "note" varchar(500) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_subscribers" ADD COLUMN "status" "kara_subscriber_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_subscribers" ADD COLUMN "unsubscribed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "kara_users" ADD COLUMN "status" "kara_user_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_users" ADD COLUMN "failed_login_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_users" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "kara_users" ADD COLUMN "last_login_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "kara_users" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_application_history" ADD CONSTRAINT "kara_application_history_application_id_kara_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."kara_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kara_application_history" ADD CONSTRAINT "kara_application_history_actor_id_kara_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."kara_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kara_audit_logs" ADD CONSTRAINT "kara_audit_logs_actor_id_kara_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."kara_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kara_app_history_date_idx" ON "kara_application_history" USING btree ("application_id","created_at");--> statement-breakpoint
CREATE INDEX "kara_audit_date_idx" ON "kara_audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "kara_audit_action_date_idx" ON "kara_audit_logs" USING btree ("action","created_at");--> statement-breakpoint
CREATE INDEX "kara_audit_target_idx" ON "kara_audit_logs" USING btree ("target_type","target_id");--> statement-breakpoint
ALTER TABLE "kara_inquiries" ADD CONSTRAINT "kara_inquiries_assignee_id_kara_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."kara_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kara_inquiries_assignee_idx" ON "kara_inquiries" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "kara_subscribers_status_date_idx" ON "kara_subscribers" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "kara_users_role_status_idx" ON "kara_users" USING btree ("role","status");