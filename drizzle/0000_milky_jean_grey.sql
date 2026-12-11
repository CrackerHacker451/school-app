CREATE TABLE `records` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`scope` text NOT NULL,
	`teacher` text NOT NULL,
	`stamp` text NOT NULL,
	`data` text NOT NULL,
	`version` integer NOT NULL,
	`author` text NOT NULL,
	`updated` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `record_scope` ON `records` (`scope`,`kind`);--> statement-breakpoint
CREATE INDEX `record_teacher` ON `records` (`teacher`,`kind`);--> statement-breakpoint
CREATE INDEX `record_date` ON `records` (`kind`,`stamp`);--> statement-breakpoint
CREATE TABLE `staff` (
	`email` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `staff_user_id_unique` ON `staff` (`user_id`);