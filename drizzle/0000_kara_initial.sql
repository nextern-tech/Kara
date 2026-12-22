CREATE TYPE "public"."kara_role" AS ENUM('member', 'admin');--> statement-breakpoint
CREATE TYPE "public"."kara_request_status" AS ENUM('received', 'reviewing', 'contacted', 'completed');--> statement-breakpoint
CREATE TABLE "kara_inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(24) NOT NULL,
	"user_id" uuid,
	"name" varchar(100) NOT NULL,
	"email" varchar(254) NOT NULL,
	"company" varchar(160) DEFAULT '' NOT NULL,
	"service" varchar(50) NOT NULL,
	"message" text NOT NULL,
	"status" "kara_request_status" DEFAULT 'received' NOT NULL,
	"mail_status" varchar(16) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kara_inquiries_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE TABLE "kara_inquiry_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"status" "kara_request_status" NOT NULL,
	"actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kara_rate_limits" (
	"key" varchar(64) PRIMARY KEY NOT NULL,
	"hits" integer DEFAULT 1 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kara_reset_tokens" (
	"digest" varchar(64) PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kara_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(254) NOT NULL,
	"password_hash" text NOT NULL,
	"session_version" integer DEFAULT 0 NOT NULL,
	"role" "kara_role" DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kara_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "kara_inquiries" ADD CONSTRAINT "kara_inquiries_user_id_kara_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."kara_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kara_inquiry_history" ADD CONSTRAINT "kara_inquiry_history_inquiry_id_kara_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."kara_inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kara_inquiry_history" ADD CONSTRAINT "kara_inquiry_history_actor_id_kara_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."kara_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kara_reset_tokens" ADD CONSTRAINT "kara_reset_tokens_user_id_kara_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."kara_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kara_inquiries_owner_idx" ON "kara_inquiries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "kara_inquiries_date_idx" ON "kara_inquiries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "kara_history_request_idx" ON "kara_inquiry_history" USING btree ("inquiry_id");