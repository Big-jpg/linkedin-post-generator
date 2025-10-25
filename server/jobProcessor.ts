// Job processor - orchestrates the entire pipeline
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  createPost,
  createProvenance,
  getJobById,
  updateJobPiiDetected,
  updateJobStatus,
  createImage,
  updateJobCommitGraph,
  getJobPosts,
  updatePostPolished
} from './db';
import { generatePosts, POST_LONG_TEMPLATE, POST_SHORT_TEMPLATE, POST_THREAD_TEMPLATE, renderPostTemplate } from './postgen';
import { redactSnapshot } from './redaction';
import { cloneRepository, expandCommitHistory, getRepoSnapshot } from './snapshot';

export async function processJob(jobId: number): Promise<void> {
  let tempDir: string | null = null;

  try {
    // Update status to processing
    await updateJobStatus(jobId, 'processing');

    // Get job details
    const job = await getJobById(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    // Create temporary directory for cloning
    tempDir = mkdtempSync(join(tmpdir(), 'repo-'));

    console.log(`[Job ${jobId}] Cloning repository: ${job.repoUrl}`);
    await cloneRepository(job.repoUrl, tempDir, job.repoBranch);

    // Expand commit history if needed
    if (job.maxCommits > 1) {
      console.log(`[Job ${jobId}] Expanding commit history to ${job.maxCommits} commits`);
      await expandCommitHistory(tempDir, job.maxCommits);
    }

    // Create snapshot
    console.log(`[Job ${jobId}] Creating repository snapshot`);
    const snapshot = await getRepoSnapshot(tempDir, job.maxCommits);

    // Redact snapshot
    console.log(`[Job ${jobId}] Redacting sensitive information`);
    const redacted = await redactSnapshot(snapshot, false); // Don't fail on PII, just flag it

    // Update PII detection status
    await updateJobPiiDetected(jobId, redacted.pii_detected);

    // Generate posts using AI
    console.log(`[Job ${jobId}] Generating LinkedIn posts`);
    const postData = await generatePosts(redacted, job.style);

    // Render and save posts
    console.log(`[Job ${jobId}] Rendering post templates`);
    const shortPost = renderPostTemplate(POST_SHORT_TEMPLATE, postData);
    const longPost = renderPostTemplate(POST_LONG_TEMPLATE, postData);
    const threadPost = renderPostTemplate(POST_THREAD_TEMPLATE, postData);

    await createPost({
      jobId,
      variant: 'short',
      content: shortPost
    });

    await createPost({
      jobId,
      variant: 'long',
      content: longPost
    });

    await createPost({
      jobId,
      variant: 'thread',
      content: threadPost
    });

    // Save provenance
    console.log(`[Job ${jobId}] Saving provenance data`);
    await createProvenance({
      jobId,
      headCommit: snapshot.head,
      monolithHash: redacted.hashes.monolith,
      treeHash: redacted.hashes.tree,
      commitsHash: redacted.hashes.commits,
      readmeHash: redacted.hashes.readme,
      redactionStats: JSON.stringify(redacted.stats)
    });

    // Generate commit graph visualization
    console.log(`[Job ${jobId}] Generating commit graph`);
    try {
      const { generateCommitGraph } = await import('./commitGraph');
      const commitGraphUrl = await generateCommitGraph(snapshot.commits, jobId);
      await updateJobCommitGraph(jobId, commitGraphUrl);
    } catch (error) {
      console.warn(`[Job ${jobId}] Failed to generate commit graph:`, error);
    }

    // Generate images
    console.log(`[Job ${jobId}] Generating images`);
    try {
      const { generateTitleImage, generateTechnicalImage } = await import('./imageGen');
      const repoName = job.repoUrl.split('/').pop() || 'repository';
      
      const [titleImageUrl, techImageUrl] = await Promise.all([
        generateTitleImage(postData, repoName),
        generateTechnicalImage(postData, postData.tech_stack)
      ]);

      await createImage({
        jobId,
        imageType: 'title',
        imageUrl: titleImageUrl,
        prompt: `Title image for ${repoName}`
      });

      await createImage({
        jobId,
        imageType: 'technical',
        imageUrl: techImageUrl,
        prompt: `Technical diagram for ${postData.tech_stack.join(', ')}`
      });
    } catch (error) {
      console.warn(`[Job ${jobId}] Failed to generate images:`, error);
    }

    // Polish posts for LinkedIn
    console.log(`[Job ${jobId}] Polishing posts for LinkedIn`);
    try {
      const { polishForLinkedIn } = await import('./linkedinPolish');
      const allPosts = await getJobPosts(jobId);
      
      for (const post of allPosts) {
        const polished = await polishForLinkedIn(post.content);
        await updatePostPolished(post.id, polished);
      }
    } catch (error) {
      console.warn(`[Job ${jobId}] Failed to polish posts:`, error);
    }

    // Mark job as completed
    await updateJobStatus(jobId, 'completed');
    console.log(`[Job ${jobId}] Completed successfully`);

  } catch (error) {
    console.error(`[Job ${jobId}] Failed:`, error);
    await updateJobStatus(jobId, 'failed', String(error));
  } finally {
    // Clean up temporary directory
    if (tempDir) {
      try {
        rmSync(tempDir, { recursive: true, force: true });
      } catch (error) {
        console.warn(`[Job ${jobId}] Failed to clean up temp directory:`, error);
      }
    }
  }
}

