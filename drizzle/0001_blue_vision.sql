CREATE TABLE `processing_jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`jobType` varchar(50) NOT NULL,
	`status` enum('pending','processing','completed','failed','cancelled') NOT NULL DEFAULT 'pending',
	`priority` int NOT NULL DEFAULT 5,
	`attempts` int NOT NULL DEFAULT 0,
	`maxAttempts` int NOT NULL DEFAULT 3,
	`currentStep` varchar(100),
	`errorMessage` text,
	`processingData` text,
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `processing_jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `processing_jobs_projectId_unique` UNIQUE(`projectId`)
);
--> statement-breakpoint
CREATE TABLE `user_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`defaultDuration` int NOT NULL DEFAULT 300,
	`defaultContentStyle` varchar(100) NOT NULL DEFAULT 'educational',
	`defaultVoice` varchar(100) NOT NULL DEFAULT 'default',
	`emailNotifications` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_settings_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `video_projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`topic` text NOT NULL,
	`duration` int NOT NULL,
	`contentStyle` varchar(100) NOT NULL DEFAULT 'educational',
	`status` enum('draft','generating_script','generating_audio','generating_visuals','rendering','completed','failed') NOT NULL DEFAULT 'draft',
	`progress` int NOT NULL DEFAULT 0,
	`errorMessage` text,
	`scriptContent` text,
	`audioFileKey` varchar(500),
	`audioUrl` varchar(1000),
	`videoFileKey` varchar(500),
	`videoUrl` varchar(1000),
	`thumbnailUrl` varchar(1000),
	`videoDurationActual` int,
	`fileSize` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`completedAt` timestamp,
	CONSTRAINT `video_projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `video_scenes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`sceneNumber` int NOT NULL,
	`scriptText` text NOT NULL,
	`duration` int NOT NULL,
	`visualType` varchar(50) NOT NULL,
	`visualData` text,
	`imageUrl` varchar(1000),
	`audioStartTime` int NOT NULL,
	`audioEndTime` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `video_scenes_id` PRIMARY KEY(`id`)
);
