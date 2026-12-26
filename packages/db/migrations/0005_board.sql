CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`text` text NOT NULL,
	`pinned` integer DEFAULT false NOT NULL,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`title` text NOT NULL,
	`details` text,
	`side` text NOT NULL,
	`doer` text,
	`doer_name` text,
	`due_on` text,
	`priority` text DEFAULT 'normal' NOT NULL,
	`status` text DEFAULT 'todo' NOT NULL,
	`waiting_for` text,
	`checklist` text DEFAULT '[]' NOT NULL,
	`done_at` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
