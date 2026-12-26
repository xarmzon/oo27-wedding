ALTER TABLE `calculations` ADD `task_id` text REFERENCES tasks(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `expenses` ADD `task_id` text REFERENCES tasks(id) ON DELETE set null;