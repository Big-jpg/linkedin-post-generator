// Repository snapshot utilities
import { execSync } from 'child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';
import crypto from 'crypto';

export interface RepoSnapshot {
  head: string;
  readme: string;
  tree: string;
  commits: string;
  monolith: string;
}

export function getStringHash(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export async function getRepoSnapshot(repoPath: string, maxCommits: number = 300): Promise<RepoSnapshot> {
  try {
    // Get HEAD commit hash
    const head = execSync('git rev-parse --short=12 HEAD', {
      cwd: repoPath,
      encoding: 'utf8'
    }).trim();

    // Get README content
    let readme = '';
    const readmeFiles = ['README.md', 'README.MD', 'readme.md', 'README', 'README.txt'];
    for (const readmeFile of readmeFiles) {
      const readmePath = join(repoPath, readmeFile);
      if (existsSync(readmePath)) {
        readme = readFileSync(readmePath, 'utf8');
        break;
      }
    }

    // Get file tree
    const tree = execSync('git ls-files', {
      cwd: repoPath,
      encoding: 'utf8'
    }).trim();

    // Get commit history
    const commits = execSync(
      `git log -n ${maxCommits} --date=iso --pretty=format:"%H|%ad|%an|%s"`,
      {
        cwd: repoPath,
        encoding: 'utf8'
      }
    ).trim();

    // Build monolith: concatenate source files
    const monolith = buildMonolith(repoPath);

    return {
      head,
      readme,
      tree,
      commits,
      monolith
    };
  } catch (error) {
    throw new Error(`Failed to create repository snapshot: ${error}`);
  }
}

function buildMonolith(repoPath: string): string {
  const includeExtensions = ['.ps1', '.psm1', '.py', '.ts', '.tsx', '.js', '.jsx', '.cs', '.sql', '.md', '.yaml', '.yml', '.json'];
  const excludeDirs = ['node_modules', 'dist', 'build', '.git', '.venv', '.vscode', 'bin', 'obj', '.next', 'out', 'coverage'];

  const files: string[] = [];

  function walkDir(dir: string) {
    if (!existsSync(dir)) return;

    const entries = readdirSync(dir);
    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const relativePath = relative(repoPath, fullPath);

      // Skip excluded directories
      if (excludeDirs.some(excluded => relativePath.includes(excluded))) {
        continue;
      }

      const stat = statSync(fullPath);
      if (stat.isDirectory()) {
        walkDir(fullPath);
      } else if (stat.isFile()) {
        // Check if file extension is included
        const hasIncludedExt = includeExtensions.some(ext => entry.endsWith(ext));
        if (hasIncludedExt && stat.size < 500000) { // Skip files larger than 500KB
          files.push(fullPath);
        }
      }
    }
  }

  walkDir(repoPath);

  // Concatenate file contents
  const parts: string[] = [];
  for (const file of files) {
    try {
      const content = readFileSync(file, 'utf8');
      const relativePath = relative(repoPath, file);
      parts.push(`\n\n--- FILE: ${relativePath} ---\n${content}`);
    } catch (error) {
      // Skip files that can't be read
      continue;
    }
  }

  return parts.join('');
}

export async function cloneRepository(repoUrl: string, targetPath: string, branch: string = 'main'): Promise<void> {
  try {
    // Clone with depth 1 first
    execSync(`git clone --no-tags --depth 1 --branch ${branch} ${repoUrl} ${targetPath}`, {
      encoding: 'utf8',
      stdio: 'pipe'
    });
  } catch (error) {
    throw new Error(`Failed to clone repository: ${error}`);
  }
}

export async function expandCommitHistory(repoPath: string, maxCommits: number): Promise<void> {
  if (maxCommits <= 1) return;

  try {
    execSync(`git fetch --deepen ${maxCommits}`, {
      cwd: repoPath,
      encoding: 'utf8',
      stdio: 'pipe'
    });
  } catch (error) {
    // Ignore errors - might already have full history
  }
}

