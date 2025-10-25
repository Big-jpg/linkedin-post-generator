import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createJob, getJobById, getJobPosts, getJobProvenance, getUserJobs, getJobImages } from "./db";
import { processJob } from "./jobProcessor";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  jobs: router({
    // Create a new job
    create: protectedProcedure
      .input(z.object({
        repoUrl: z.string().url(),
        repoBranch: z.string().default('main'),
        maxCommits: z.number().int().min(1).max(1000).default(300),
        style: z.enum(['technical', 'executive']).default('technical')
      }))
      .mutation(async ({ ctx, input }) => {
        const jobId = await createJob({
          userId: ctx.user.id,
          repoUrl: input.repoUrl,
          repoBranch: input.repoBranch,
          maxCommits: input.maxCommits,
          style: input.style,
          status: 'pending'
        });

        // Process job asynchronously (don't await)
        processJob(jobId).catch(error => {
          console.error(`Failed to process job ${jobId}:`, error);
        });

        return { jobId };
      }),

    // Get user's jobs
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserJobs(ctx.user.id);
    }),

    // Get job details
    get: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .query(async ({ ctx, input }) => {
        const job = await getJobById(input.jobId);
        if (!job) {
          throw new Error('Job not found');
        }
        if (job.userId !== ctx.user.id) {
          throw new Error('Unauthorized');
        }
        return job;
      }),

    // Get job posts
    posts: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .query(async ({ ctx, input }) => {
        const job = await getJobById(input.jobId);
        if (!job) {
          throw new Error('Job not found');
        }
        if (job.userId !== ctx.user.id) {
          throw new Error('Unauthorized');
        }
        return getJobPosts(input.jobId);
      }),

    // Get job provenance
    provenance: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .query(async ({ ctx, input }) => {
        const job = await getJobById(input.jobId);
        if (!job) {
          throw new Error('Job not found');
        }
        if (job.userId !== ctx.user.id) {
          throw new Error('Unauthorized');
        }
        return getJobProvenance(input.jobId);
      }),

    // Get job images
    images: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .query(async ({ ctx, input }) => {
        const job = await getJobById(input.jobId);
        if (!job) {
          throw new Error('Job not found');
        }
        if (job.userId !== ctx.user.id) {
          throw new Error('Unauthorized');
        }
        return getJobImages(input.jobId);
      })
  })
});

export type AppRouter = typeof appRouter;

