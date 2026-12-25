CREATE TABLE `log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`actor` text NOT NULL,
	`time` text NOT NULL,
	`action` text NOT NULL,
	`detail` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`source` text NOT NULL,
	`name` text NOT NULL,
	`sku` text NOT NULL,
	`stock` real NOT NULL,
	`price` real,
	`unit` text NOT NULL,
	`cat` text NOT NULL,
	`sub` text NOT NULL,
	`brand` text NOT NULL,
	`size` text NOT NULL,
	`material` text NOT NULL,
	`search` text NOT NULL,
	`review` integer NOT NULL,
	`featured` integer NOT NULL,
	`status` text NOT NULL,
	`images` text NOT NULL,
	`description` text NOT NULL,
	`spec` text NOT NULL,
	`manual` integer NOT NULL,
	`origin` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_slug_unique` ON `products` (`slug`);--> statement-breakpoint
CREATE INDEX `category_idx` ON `products` (`status`,`cat`,`sub`,`stock`);--> statement-breakpoint
CREATE INDEX `price_idx` ON `products` (`price`);--> statement-breakpoint
CREATE INDEX `sku_idx` ON `products` (`sku`);--> statement-breakpoint
CREATE INDEX `feature_idx` ON `products` (`featured`,`name`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
