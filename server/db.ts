import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, jobs, posts, provenance, images, InsertJob, InsertPost, InsertProvenance, InsertImage, Job } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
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

// Job management functions
export async function createJob(job: InsertJob) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(jobs).values(job);
  return result[0].insertId;
}

export async function getJobById(jobId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getUserJobs(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(jobs).where(eq(jobs.userId, userId)).orderBy(desc(jobs.createdAt));
}

export async function updateJobStatus(jobId: number, status: Job['status'], errorMessage?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: { status: Job['status']; errorMessage?: string; completedAt?: Date } = { status };
  if (errorMessage !== undefined) {
    updateData.errorMessage = errorMessage;
  }
  if (status === 'completed' || status === 'failed') {
    updateData.completedAt = new Date();
  }

  await db.update(jobs).set(updateData).where(eq(jobs.id, jobId));
}

export async function updateJobPiiDetected(jobId: number, piiDetected: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(jobs).set({ piiDetected }).where(eq(jobs.id, jobId));
}

// Post management functions
export async function createPost(post: InsertPost) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(posts).values(post);
}

export async function getJobPosts(jobId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(posts).where(eq(posts.jobId, jobId));
}

// Provenance management functions
export async function createProvenance(prov: InsertProvenance) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(provenance).values(prov);
}

export async function getJobProvenance(jobId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(provenance).where(eq(provenance.jobId, jobId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// Image management functions
export async function createImage(image: InsertImage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(images).values(image);
}

export async function getJobImages(jobId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.select().from(images).where(eq(images.jobId, jobId));
}

export async function updateJobCommitGraph(jobId: number, commitGraphUrl: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(jobs).set({ commitGraphUrl }).where(eq(jobs.id, jobId));
}

export async function updatePostPolished(postId: number, polishedContent: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(posts).set({ polishedContent }).where(eq(posts.id, postId));
}

