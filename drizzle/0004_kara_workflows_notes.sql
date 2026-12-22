CREATE TYPE "public"."kara_application_status" AS ENUM('received', 'reviewing', 'interview', 'accepted', 'archived');--> statement-breakpoint
CREATE TABLE "kara_inquiry_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" uuid NOT NULL,
	"author_id" uuid,
	"author_name" varchar(100) NOT NULL,
	"author_role" "kara_role" NOT NULL,
	"body" text NOT NULL,
	"internal" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "kara_applications" ADD COLUMN "status" "kara_application_status" DEFAULT 'received' NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_applications" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "kara_inquiry_notes" ADD CONSTRAINT "kara_inquiry_notes_inquiry_id_kara_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."kara_inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kara_inquiry_notes" ADD CONSTRAINT "kara_inquiry_notes_author_id_kara_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."kara_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kara_notes_inquiry_date_idx" ON "kara_inquiry_notes" USING btree ("inquiry_id","created_at");--> statement-breakpoint
CREATE INDEX "kara_applications_status_date_idx" ON "kara_applications" USING btree ("status","created_at");