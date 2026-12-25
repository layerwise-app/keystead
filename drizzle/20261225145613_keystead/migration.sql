CREATE TABLE `counters` (
	`key` text PRIMARY KEY,
	`count` integer DEFAULT 0 NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `days_off` (
	`id` text PRIMARY KEY,
	`listing_id` text,
	`date` text NOT NULL,
	`reason` text DEFAULT '' NOT NULL,
	CONSTRAINT `fk_days_off_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `email_days` (
	`day` text PRIMARY KEY,
	`count` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` text PRIMARY KEY,
	`listing_id` text,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`message` text DEFAULT '' NOT NULL,
	`details` text NOT NULL,
	`stage` text DEFAULT 'new' NOT NULL,
	`next_step` text DEFAULT '' NOT NULL,
	`next_step_on` text DEFAULT '' NOT NULL,
	`email_state` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_inquiries_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE TABLE `listing_views` (
	`listing_id` text NOT NULL,
	`day` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	CONSTRAINT `listing_views_pk` PRIMARY KEY(`listing_id`, `day`),
	CONSTRAINT `fk_listing_views_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `listings` (
	`id` text PRIMARY KEY,
	`slug` text NOT NULL UNIQUE,
	`status` text DEFAULT 'draft' NOT NULL,
	`deal` text DEFAULT 'sale' NOT NULL,
	`type` text DEFAULT 'apartment' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`price` integer,
	`street` text DEFAULT '' NOT NULL,
	`number` text DEFAULT '' NOT NULL,
	`postcode` text DEFAULT '' NOT NULL,
	`hide_address` integer DEFAULT false NOT NULL,
	`x` real,
	`y` real,
	`public_x` real,
	`public_y` real,
	`neighborhood_id` text,
	`bedrooms` integer,
	`bathrooms` integer,
	`area` real,
	`plot_area` real,
	`year_built` integer,
	`level` text DEFAULT '' NOT NULL,
	`energy` text,
	`available_from` text DEFAULT '' NOT NULL,
	`features` text NOT NULL,
	`costs` text NOT NULL,
	`nearby` text NOT NULL,
	`plan` text NOT NULL,
	`pictures` text NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`changes` text,
	`share_image` text,
	`share_signature` text,
	`published_at` integer,
	`closed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_listings_neighborhood_id_neighborhoods_id_fk` FOREIGN KEY (`neighborhood_id`) REFERENCES `neighborhoods`(`id`)
);
--> statement-breakpoint
CREATE TABLE `meta` (
	`key` text PRIMARY KEY,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `neighborhoods` (
	`id` text PRIMARY KEY,
	`slug` text NOT NULL UNIQUE,
	`name` text NOT NULL,
	`has_guide` integer DEFAULT false NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`body` text NOT NULL,
	`facts` text NOT NULL,
	`good_for` text DEFAULT '' NOT NULL,
	`think_twice` text DEFAULT '' NOT NULL,
	`pictures` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY,
	`inquiry_id` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_notes_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `pictures` (
	`id` text PRIMARY KEY,
	`listing_id` text NOT NULL,
	`source` text NOT NULL,
	`base` text NOT NULL,
	`content_type` text DEFAULT 'image/webp' NOT NULL,
	`w` integer NOT NULL,
	`h` integer NOT NULL,
	`widths` text NOT NULL,
	`uploads` text,
	`ready` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_pictures_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `preview_links` (
	`id` text PRIMARY KEY,
	`listing_id` text NOT NULL,
	`token_hash` text NOT NULL UNIQUE,
	`created_at` integer NOT NULL,
	`revoked_at` integer,
	CONSTRAINT `fk_preview_links_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `viewing_hours` (
	`id` text PRIMARY KEY,
	`listing_id` text,
	`weekday` integer NOT NULL,
	`from_time` text NOT NULL,
	`to_time` text NOT NULL,
	CONSTRAINT `fk_viewing_hours_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `viewings` (
	`id` text PRIMARY KEY,
	`inquiry_id` text NOT NULL,
	`listing_id` text NOT NULL,
	`starts_at` text NOT NULL,
	`status` text DEFAULT 'requested' NOT NULL,
	`reply` text DEFAULT '' NOT NULL,
	`token` text NOT NULL UNIQUE,
	`sequence` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_viewings_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_viewings_listing_id_listings_id_fk` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `counters_expires_idx` ON `counters` (`expires_at`);--> statement-breakpoint
CREATE INDEX `inquiries_email_idx` ON `inquiries` (`email`);--> statement-breakpoint
CREATE INDEX `inquiries_listing_idx` ON `inquiries` (`listing_id`);--> statement-breakpoint
CREATE INDEX `listings_status_idx` ON `listings` (`status`,`published_at`);--> statement-breakpoint
CREATE INDEX `listings_neighborhood_idx` ON `listings` (`neighborhood_id`);--> statement-breakpoint
CREATE INDEX `notes_inquiry_idx` ON `notes` (`inquiry_id`);--> statement-breakpoint
CREATE INDEX `pictures_listing_idx` ON `pictures` (`listing_id`);--> statement-breakpoint
CREATE INDEX `preview_links_listing_idx` ON `preview_links` (`listing_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `viewings_slot_idx` ON `viewings` (`starts_at`) WHERE status in ('requested', 'confirmed');--> statement-breakpoint
CREATE INDEX `viewings_inquiry_idx` ON `viewings` (`inquiry_id`);