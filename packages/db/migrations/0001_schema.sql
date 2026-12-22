CREATE TABLE `aso_packages` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`price_kobo` integer NOT NULL,
	`swatches` text NOT NULL,
	`yards_per_unit` integer,
	`stock_limit` integer,
	`active` integer DEFAULT true NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `colours` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`role` text NOT NULL,
	`name` text NOT NULL,
	`hexes` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `faqs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`visible` integer DEFAULT true NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `likely_questions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`question` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `love_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`text` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`visible` integer DEFAULT true NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `memories` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`n` integer NOT NULL,
	`title` text NOT NULL,
	`text` text NOT NULL,
	`image_key` text,
	`image_alt` text DEFAULT '' NOT NULL,
	`unlock_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `memories_n_unique` ON `memories` (`n`);--> statement-breakpoint
CREATE TABLE `moments` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`caption` text NOT NULL,
	`image_key` text,
	`image_alt` text DEFAULT '' NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `predictions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`question` text NOT NULL,
	`options` text NOT NULL,
	`answer_index` integer,
	`revealed` integer DEFAULT false NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `puzzle_images` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`slot` integer NOT NULL,
	`image_key` text,
	`image_alt` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `puzzle_images_slot_unique` ON `puzzle_images` (`slot`);--> statement-breakpoint
CREATE TABLE `quiz_questions` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`question` text NOT NULL,
	`options` text NOT NULL,
	`correct_index` integer NOT NULL,
	`feedback` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `squad_members` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`role` text NOT NULL,
	`name` text NOT NULL,
	`line` text NOT NULL,
	`image_key` text,
	`image_alt` text DEFAULT '' NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`visible` integer DEFAULT true NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `story_milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`eyebrow` text NOT NULL,
	`title` text NOT NULL,
	`text` text NOT NULL,
	`image_key` text,
	`image_alt` text DEFAULT '' NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `travel_items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`tab_key` text NOT NULL,
	`city_key` text,
	`icon` text NOT NULL,
	`title` text NOT NULL,
	`meta` text NOT NULL,
	`text` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `travel_tabs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`key` text NOT NULL,
	`label` text NOT NULL,
	`tip` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `travel_tabs_key_unique` ON `travel_tabs` (`key`);--> statement-breakpoint
CREATE TABLE `aso_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`signup_id` text,
	`name` text NOT NULL,
	`phone_e164` text NOT NULL,
	`package_id` text NOT NULL,
	`qty` integer NOT NULL,
	`unit_price_kobo` integer NOT NULL,
	`total_kobo` integer NOT NULL,
	`status` text DEFAULT 'reserved' NOT NULL,
	`amount_paid_kobo` integer DEFAULT 0 NOT NULL,
	`payment_ref` text,
	`paid_at` text,
	`admin_note` text,
	`ip_hash` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`signup_id`) REFERENCES `signups`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`package_id`) REFERENCES `aso_packages`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `aso_orders_status_idx` ON `aso_orders` (`status`);--> statement-breakpoint
CREATE INDEX `aso_orders_package_idx` ON `aso_orders` (`package_id`);--> statement-breakpoint
CREATE TABLE `guest_uploads` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`image_key` text NOT NULL,
	`uploader_name` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`size_bytes` integer NOT NULL,
	`content_type` text NOT NULL,
	`voter_hash` text NOT NULL,
	`hidden_at` text,
	`deleted_at` text
);
--> statement-breakpoint
CREATE INDEX `guest_uploads_status_idx` ON `guest_uploads` (`status`);--> statement-breakpoint
CREATE INDEX `guest_uploads_voter_idx` ON `guest_uploads` (`voter_hash`);--> statement-breakpoint
CREATE TABLE `likely_votes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`question_id` text NOT NULL,
	`choice` integer NOT NULL,
	`voter_hash` text NOT NULL,
	`is_sample` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `likely_questions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `likely_votes_voter_unique` ON `likely_votes` (`question_id`,`voter_hash`);--> statement-breakpoint
CREATE TABLE `prediction_votes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`prediction_id` text NOT NULL,
	`option_index` integer NOT NULL,
	`voter_hash` text NOT NULL,
	`is_sample` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`prediction_id`) REFERENCES `predictions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `prediction_votes_voter_unique` ON `prediction_votes` (`prediction_id`,`voter_hash`);--> statement-breakpoint
CREATE TABLE `scores` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`game` text NOT NULL,
	`nickname` text NOT NULL,
	`value` integer NOT NULL,
	`better` text NOT NULL,
	`voter_hash` text NOT NULL,
	`hidden` integer DEFAULT false NOT NULL,
	`is_sample` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX `scores_game_value_idx` ON `scores` (`game`,`value`);--> statement-breakpoint
CREATE TABLE `signups` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`phone_e164` text,
	`party_size` integer NOT NULL,
	`from_city` text NOT NULL,
	`whatsapp_opt_in` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'interested' NOT NULL,
	`admin_note` text,
	`ip_hash` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE INDEX `signups_phone_idx` ON `signups` (`phone_e164`);--> statement-breakpoint
CREATE INDEX `signups_created_idx` ON `signups` (`created_at`);--> statement-breakpoint
CREATE INDEX `signups_city_idx` ON `signups` (`from_city`);--> statement-breakpoint
CREATE TABLE `song_votes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`song_id` text NOT NULL,
	`voter_hash` text NOT NULL,
	`is_sample` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `song_votes_voter_unique` ON `song_votes` (`song_id`,`voter_hash`);--> statement-breakpoint
CREATE TABLE `songs` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`title` text NOT NULL,
	`artist` text NOT NULL,
	`suggested_by` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`flagged` integer DEFAULT false NOT NULL,
	`votes` integer DEFAULT 0 NOT NULL,
	`ip_hash` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE INDEX `songs_status_votes_idx` ON `songs` (`status`,`votes`);--> statement-breakpoint
CREATE TABLE `wishes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`message` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`flagged` integer DEFAULT false NOT NULL,
	`ip_hash` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE INDEX `wishes_status_created_idx` ON `wishes` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`actor_email` text NOT NULL,
	`action` text NOT NULL,
	`entity` text NOT NULL,
	`entity_id` text,
	`before` text,
	`after` text
);
--> statement-breakpoint
CREATE INDEX `audit_log_created_idx` ON `audit_log` (`created_at`);--> statement-breakpoint
CREATE INDEX `audit_log_entity_idx` ON `audit_log` (`entity`,`entity_id`);--> statement-breakpoint
CREATE TABLE `banned_terms` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`term` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `banned_terms_term_unique` ON `banned_terms` (`term`);--> statement-breakpoint
CREATE TABLE `publish_log` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`actor_email` text NOT NULL,
	`triggered_at` text NOT NULL,
	`build_id` text,
	`status` text NOT NULL,
	`note` text
);
--> statement-breakpoint
CREATE INDEX `publish_log_triggered_idx` ON `publish_log` (`triggered_at`);--> statement-breakpoint
CREATE TABLE `storage_usage` (
	`share` text PRIMARY KEY NOT NULL,
	`bytes` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `stored_files` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`key` text NOT NULL,
	`share` text NOT NULL,
	`status` text DEFAULT 'reserved' NOT NULL,
	`bytes` integer NOT NULL,
	`content_type` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stored_files_key_unique` ON `stored_files` (`key`);--> statement-breakpoint
CREATE INDEX `stored_files_status_idx` ON `stored_files` (`status`,`created_at`);