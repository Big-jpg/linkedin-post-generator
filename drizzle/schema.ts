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
 * Jobs table for tracking post generation requests
 */
export const jobs = mysqlTable("jobs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  repoUrl: varchar("repoUrl", { length: 512 }).notNull(),
  repoBranch: varchar("repoBranch", { length: 128 }).default("main").notNull(),
  maxCommits: int("maxCommits").default(300).notNull(),
  style: mysqlEnum("style", ["technical", "executive"]).default("technical").notNull(),
  status: mysqlEnum("status", ["pending", "processing", "completed", "failed"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  piiDetected: boolean("piiDetected").default(false).notNull(),
  commitGraphUrl: varchar("commitGraphUrl", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

/**
 * Generated posts table
 */
export const posts = mysqlTable("posts", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("jobId").notNull(),
  variant: mysqlEnum("variant", ["short", "long", "thread"]).notNull(),
  content: text("content").notNull(),
  polishedContent: text("polishedContent"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

/**
 * Generated images table
 */
export const images = mysqlTable("images", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("jobId").notNull(),
  imageType: mysqlEnum("imageType", ["title", "technical"]).notNull(),
  imageUrl: varchar("imageUrl", { length: 512 }).notNull(),
  prompt: text("prompt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Image = typeof images.$inferSelect;
export type InsertImage = typeof images.$inferInsert;

/**
 * Provenance data for each job
 */
export const provenance = mysqlTable("provenance", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("jobId").notNull().unique(),
  headCommit: varchar("headCommit", { length: 64 }),
  monolithHash: varchar("monolithHash", { length: 64 }),
  treeHash: varchar("treeHash", { length: 64 }),
  commitsHash: varchar("commitsHash", { length: 64 }),
  readmeHash: varchar("readmeHash", { length: 64 }),
  redactionStats: text("redactionStats"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Provenance = typeof provenance.$inferSelect;
export type InsertProvenance = typeof provenance.$inferInsert;

