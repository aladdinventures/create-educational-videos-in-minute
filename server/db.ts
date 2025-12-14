// Saeed Alaediny @ 2025
import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  videoProjects, 
  InsertVideoProject,
  VideoProject,
  videoScenes,
  InsertVideoScene,
  VideoScene,
  processingJobs,
  InsertProcessingJob,
  ProcessingJob,
  userSettings,
  InsertUserSettings,
  UserSettings
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ Video Projects ============

export async function createVideoProject(project: InsertVideoProject): Promise<VideoProject> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(videoProjects).values(project);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(videoProjects).where(eq(videoProjects.id, insertedId)).limit(1);
  if (!inserted[0]) throw new Error("Failed to retrieve inserted project");
  
  return inserted[0];
}

export async function getVideoProjectById(id: number): Promise<VideoProject | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(videoProjects).where(eq(videoProjects.id, id)).limit(1);
  return result[0];
}

export async function getUserVideoProjects(userId: number): Promise<VideoProject[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(videoProjects)
    .where(eq(videoProjects.userId, userId))
    .orderBy(desc(videoProjects.createdAt));
}

export async function updateVideoProject(id: number, updates: Partial<VideoProject>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(videoProjects).set(updates).where(eq(videoProjects.id, id));
}

// ============ Video Scenes ============

export async function createVideoScene(scene: InsertVideoScene): Promise<VideoScene> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(videoScenes).values(scene);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(videoScenes).where(eq(videoScenes.id, insertedId)).limit(1);
  if (!inserted[0]) throw new Error("Failed to retrieve inserted scene");
  
  return inserted[0];
}

export async function getProjectScenes(projectId: number): Promise<VideoScene[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(videoScenes)
    .where(eq(videoScenes.projectId, projectId))
    .orderBy(videoScenes.sceneNumber);
}

// ============ Processing Jobs ============

export async function createProcessingJob(job: InsertProcessingJob): Promise<ProcessingJob> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(processingJobs).values(job);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(processingJobs).where(eq(processingJobs.id, insertedId)).limit(1);
  if (!inserted[0]) throw new Error("Failed to retrieve inserted job");
  
  return inserted[0];
}

export async function getProcessingJobByProjectId(projectId: number): Promise<ProcessingJob | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(processingJobs)
    .where(eq(processingJobs.projectId, projectId))
    .limit(1);
  return result[0];
}

export async function getPendingJobs(): Promise<ProcessingJob[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(processingJobs)
    .where(eq(processingJobs.status, "pending"))
    .orderBy(desc(processingJobs.priority), processingJobs.createdAt);
}

export async function updateProcessingJob(id: number, updates: Partial<ProcessingJob>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(processingJobs).set(updates).where(eq(processingJobs.id, id));
}

// ============ User Settings ============

export async function getUserSettings(userId: number): Promise<UserSettings | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
  return result[0];
}

export async function upsertUserSettings(settings: InsertUserSettings): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(userSettings).values(settings).onDuplicateKeyUpdate({
    set: settings,
  });
}
