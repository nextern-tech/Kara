CREATE TYPE "public"."onyx_application_status" AS ENUM('received', 'reviewing', 'interview', 'accepted', 'archived');--> statement-breakpoint
CREATE TABLE "onyx_inquiry_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"author_id" uuid,
	"author_name" varchar(100) NOT NULL,
	"author_role" "onyx_role" NOT NULL,
	"body" text NOT NULL,
	"internal" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "onyx_applications" ADD COLUMN "status" "onyx_application_status" DEFAULT 'received' NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_applications" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "onyx_inquiry_notes" ADD CONSTRAINT "onyx_inquiry_notes_inquiry_id_onyx_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."onyx_inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "onyx_inquiry_notes" ADD CONSTRAINT "onyx_inquiry_notes_author_id_onyx_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."onyx_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "onyx_notes_inquiry_date_idx" ON "onyx_inquiry_notes" USING btree ("inquiry_id","created_at");--> statement-breakpoint
CREATE INDEX "onyx_applications_status_date_idx" ON "onyx_applications" USING btree ("status","created_at");