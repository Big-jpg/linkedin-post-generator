CREATE TABLE `images` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` int NOT NULL,
	`imageType` enum('title','technical') NOT NULL,
	`imageUrl` varchar(512) NOT NULL,
	`prompt` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `images_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `jobs` ADD `commitGraphUrl` varchar(512);--> statement-breakpoint
ALTER TABLE `posts` ADD `polishedContent` text;