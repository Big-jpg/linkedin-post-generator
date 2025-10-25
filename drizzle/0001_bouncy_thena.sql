CREATE TABLE `jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`repoUrl` varchar(512) NOT NULL,
	`repoBranch` varchar(128) NOT NULL DEFAULT 'main',
	`maxCommits` int NOT NULL DEFAULT 300,
	`style` enum('technical','executive') NOT NULL DEFAULT 'technical',
	`status` enum('pending','processing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`piiDetected` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	CONSTRAINT `jobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` int NOT NULL,
	`variant` enum('short','long','thread') NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `posts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `provenance` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` int NOT NULL,
	`headCommit` varchar(64),
	`monolithHash` varchar(64),
	`treeHash` varchar(64),
	`commitsHash` varchar(64),
	`readmeHash` varchar(64),
	`redactionStats` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `provenance_id` PRIMARY KEY(`id`),
	CONSTRAINT `provenance_jobId_unique` UNIQUE(`jobId`)
);
