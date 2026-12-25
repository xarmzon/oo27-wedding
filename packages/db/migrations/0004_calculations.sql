CREATE TABLE `calculations` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`side` text NOT NULL,
	`category` text NOT NULL,
	`guests` integer,
	`lines` text NOT NULL,
	`adjust_bps` integer DEFAULT 0 NOT NULL,
	`note` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
ALTER TABLE `expenses` ADD `estimate_kobo` integer;--> statement-breakpoint
ALTER TABLE `expenses` ADD `calculation_id` text REFERENCES calculations(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `expenses` ADD `calculation_line_id` text;