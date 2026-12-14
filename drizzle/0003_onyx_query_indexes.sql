DROP INDEX "onyx_inquiries_owner_idx";--> statement-breakpoint
DROP INDEX "onyx_history_request_idx";--> statement-breakpoint
CREATE INDEX "onyx_applications_job_date_idx" ON "onyx_applications" USING btree ("job_id","created_at");--> statement-breakpoint
CREATE INDEX "onyx_inquiries_owner_date_idx" ON "onyx_inquiries" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "onyx_inquiries_status_date_idx" ON "onyx_inquiries" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "onyx_history_request_date_idx" ON "onyx_inquiry_history" USING btree ("inquiry_id","created_at");--> statement-breakpoint
CREATE INDEX "onyx_rate_limits_expiry_idx" ON "onyx_rate_limits" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "onyx_reset_tokens_user_idx" ON "onyx_reset_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "onyx_users_date_idx" ON "onyx_users" USING btree ("created_at");