import { pgTable, serial, varchar, text, timestamp, pgEnum, boolean, integer } from "drizzle-orm/pg-core";

/**
 * PostgreSQL schema for LinkedIn Post Generator
 */

export const roleEnum = pgEnum("role", ["user", "admin"]);
export const statusEnum = pgEnum("status", ["pending", "processing", "completed", "failed"]);
export const styleEnum = pgEnum("style", ["technical", "executive"]);
export const variantEnum = pgEnum("variant", ["short", "long", "thread"]);
export const imageTypeEnum = pgEnum("image_type", ["title", "technical"]);

/**
 * Core user table backing auth flow.
 */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("open_id", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("login_method", { length: 64 }),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  lastSignedIn: timestamp("last_signed_in").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Jobs table for tracking post generation requests
 */
export const jobs = pgTable("jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  repoUrl: varchar("repo_url", { length: 512 }).notNull(),
  repoBranch: varchar("repo_branch", { length: 128 }).default("main").notNull(),
  maxCommits: integer("max_commits").default(300).notNull(),
  style: styleEnum("style").default("technical").notNull(),
  status: statusEnum("status").default("pending").notNull(),
  errorMessage: text("error_message"),
  piiDetected: boolean("pii_detected").default(false).notNull(),
  commitGraphUrl: varchar("commit_graph_url", { length: 512 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

/**
 * Generated posts table
 */
export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id").notNull(),
  variant: variantEnum("variant").notNull(),
  content: text("content").notNull(),
  polishedContent: text("polished_content"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

/**
 * Generated images table
 */
export const images = pgTable("images", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id").notNull(),
  imageType: imageTypeEnum("image_type").notNull(),
  imageUrl: varchar("image_url", { length: 512 }).notNull(),
  prompt: text("prompt"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Image = typeof images.$inferSelect;
export type InsertImage = typeof images.$inferInsert;

/**
 * Provenance data for each job
 */
export const provenance = pgTable("provenance", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id").notNull().unique(),
  headCommit: varchar("head_commit", { length: 64 }),
  monolithHash: varchar("monolith_hash", { length: 64 }),
  treeHash: varchar("tree_hash", { length: 64 }),
  commitsHash: varchar("commits_hash", { length: 64 }),
  readmeHash: varchar("readme_hash", { length: 64 }),
  redactionStats: text("redaction_stats"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Provenance = typeof provenance.$inferSelect;
export type InsertProvenance = typeof provenance.$inferInsert;

