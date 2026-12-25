CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`scope` text NOT NULL,
	`amount_kobo` integer NOT NULL,
	`is_sample` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `budgets_scope_unique` ON `budgets` (`scope`);--> statement-breakpoint
CREATE TABLE `expense_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`expense_id` text NOT NULL,
	`amount_kobo` integer NOT NULL,
	`paid_on` text NOT NULL,
	`paid_by` text NOT NULL,
	`reference` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`expense_id`) REFERENCES `expenses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `expense_payments_expense_idx` ON `expense_payments` (`expense_id`);--> statement-breakpoint
CREATE TABLE `expenses` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`name` text NOT NULL,
	`side` text NOT NULL,
	`category` text NOT NULL,
	`vendor` text,
	`phone_e164` text,
	`qty` integer NOT NULL,
	`unit_price_kobo` integer NOT NULL,
	`due_on` text,
	`bought` integer DEFAULT false NOT NULL,
	`note` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`deleted_at` text
);
