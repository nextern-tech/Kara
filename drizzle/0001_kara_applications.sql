CREATE TABLE "kara_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(24) NOT NULL,
	"job_id" varchar(60) NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(254) NOT NULL,
	"link" varchar(300) DEFAULT '' NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kara_applications_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE INDEX "kara_applications_date_idx" ON "kara_applications" USING btree ("created_at");