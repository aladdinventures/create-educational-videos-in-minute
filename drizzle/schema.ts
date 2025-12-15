// Saeed Alaediny @ 2025
import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Video projects table - stores video generation requests and metadata
 */
export const videoProjects = mysqlTable("video_projects", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Project details
  title: varchar("title", { length: 255 }).notNull(),
  topic: text("topic").notNull(),
  duration: int("duration").notNull(), // in seconds (60-1800)
  contentStyle: varchar("contentStyle", { length: 100 }).default("educational").notNull(),
  introDuration: int("introDuration").default(3).notNull(), // intro duration in seconds (1-5)
  videoRenderMode: mysqlEnum("videoRenderMode", ["slideshow", "kenburns", "remotion"]).default("slideshow").notNull(), // video rendering mode
  
  // Wizard mode: manual (step-by-step) or auto (fully automated)
  mode: mysqlEnum("mode", ["manual", "auto"]).default("manual").notNull(),
  
  // Current step in wizard (for manual mode)
  currentStep: mysqlEnum("currentStep", [
    "init",              // Initial state
    "script_generating", // Generating script
    "script_review",     // Script ready for review/edit
    "audio_generating",  // Generating audio
    "audio_review",      // Audio ready for review
    "visual_generating", // Generating visuals
    "visual_review",     // Visuals ready for review
    "rendering",         // Final video rendering
    "completed"          // All done
  ]).default("init").notNull(),
  
  // Status tracking (for auto mode and overall status)
  status: mysqlEnum("status", [
    "draft",           // Initial creation
    "generating_script", // LLM generating script
    "generating_audio",  // TTS generating audio
    "generating_visuals", // Creating animations/images
    "rendering",        // Final video rendering
    "completed",        // Successfully completed
    "failed"           // Failed with error
  ]).default("draft").notNull(),
  
  progress: int("progress").default(0).notNull(), // 0-100
  errorMessage: text("errorMessage"),
  
  // Generated content references
  scriptContent: text("scriptContent"),
  ttsProvider: mysqlEnum("ttsProvider", ["elevenlabs", "llm"]).default("elevenlabs"),
  voiceId: varchar("voiceId", { length: 100 }).default("21m00Tcm4TlvDq8ikWAM"), // ElevenLabs voice ID (default: Rachel)
  audioFileKey: varchar("audioFileKey", { length: 500 }),
  audioUrl: varchar("audioUrl", { length: 1000 }),
  videoFileKey: varchar("videoFileKey", { length: 500 }),
  videoUrl: varchar("videoUrl", { length: 1000 }),
  thumbnailUrl: varchar("thumbnailUrl", { length: 1000 }),
  
  // Metadata
  videoDurationActual: int("videoDurationActual"), // actual duration in seconds
  fileSize: int("fileSize"), // in bytes
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type VideoProject = typeof videoProjects.$inferSelect;
export type InsertVideoProject = typeof videoProjects.$inferInsert;

/**
 * Video scenes table - stores individual scenes for each video
 */
export const videoScenes = mysqlTable("video_scenes", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  
  sceneNumber: int("sceneNumber").notNull(),
  scriptText: text("scriptText").notNull(),
  duration: int("duration").notNull(), // in seconds
  
  // Visual assets
  visualType: varchar("visualType", { length: 50 }).notNull(), // "animation", "image", "text"
  visualData: text("visualData"), // JSON data for visual configuration
  imageUrl: varchar("imageUrl", { length: 1000 }),
  
  // Audio timing
  audioStartTime: int("audioStartTime").notNull(), // milliseconds
  audioEndTime: int("audioEndTime").notNull(), // milliseconds
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type VideoScene = typeof videoScenes.$inferSelect;
export type InsertVideoScene = typeof videoScenes.$inferInsert;

/**
 * Processing jobs queue - manages background video generation tasks
 */
export const processingJobs = mysqlTable("processing_jobs", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull().unique(),
  
  jobType: varchar("jobType", { length: 50 }).notNull(), // "video_generation"
  status: mysqlEnum("status", [
    "pending",
    "processing",
    "completed",
    "failed",
    "cancelled"
  ]).default("pending").notNull(),
  
  priority: int("priority").default(5).notNull(), // 1-10, higher = more priority
  attempts: int("attempts").default(0).notNull(),
  maxAttempts: int("maxAttempts").default(3).notNull(),
  
  currentStep: varchar("currentStep", { length: 100 }),
  errorMessage: text("errorMessage"),
  processingData: text("processingData"), // JSON data for job state
  
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProcessingJob = typeof processingJobs.$inferSelect;
export type InsertProcessingJob = typeof processingJobs.$inferInsert;

/**
 * User preferences and settings
 */
export const userSettings = mysqlTable("user_settings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  
  // Default preferences
  defaultDuration: int("defaultDuration").default(300).notNull(),
  defaultContentStyle: varchar("defaultContentStyle", { length: 100 }).default("educational").notNull(),
  defaultVoice: varchar("defaultVoice", { length: 100 }).default("default").notNull(),
  
  // Notifications
  emailNotifications: boolean("emailNotifications").default(true).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserSettings = typeof userSettings.$inferSelect;
export type InsertUserSettings = typeof userSettings.$inferInsert;
