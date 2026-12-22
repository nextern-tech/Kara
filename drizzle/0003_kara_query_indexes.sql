DROP INDEX "kara_inquiries_owner_idx";--> statement-breakpoint
DROP INDEX "kara_history_request_idx";--> statement-breakpoint
CREATE INDEX "kara_applications_job_date_idx" ON "kara_applications" USING btree ("job_id","created_at");--> statement-breakpoint
CREATE INDEX "kara_inquiries_owner_date_idx" ON "kara_inquiries" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "kara_inquiries_status_date_idx" ON "kara_inquiries" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "kara_history_request_date_idx" ON "kara_inquiry_history" USING btree ("inquiry_id","created_at");--> statement-breakpoint
CREATE INDEX "kara_rate_limits_expiry_idx" ON "kara_rate_limits" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "kara_reset_tokens_user_idx" ON "kara_reset_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "kara_users_date_idx" ON "kara_users" USING btree ("created_at");