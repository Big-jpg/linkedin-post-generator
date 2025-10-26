// Commit graph visualization using D2 diagram language
import { execSync } from 'child_process';
import { writeFileSync, readFileSync, unlinkSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { storagePut } from './vercelStorage';

interface CommitInfo {
  hash: string;
  date: string;
  author: string;
  message: string;
}

function parseCommits(commitsText: string): CommitInfo[] {
  const lines = commitsText.split('\n').filter(l => l.trim());
  return lines.map(line => {
    const [hash, date, author, ...messageParts] = line.split('|');
    return {
      hash: hash || '',
      date: date || '',
      author: author || '',
      message: messageParts.join('|') || ''
    };
  }).filter(c => c.hash);
}

export async function generateCommitGraph(commitsText: string, jobId: number): Promise<string> {
  try {
    const commits = parseCommits(commitsText);
    if (commits.length === 0) {
      throw new Error('No commits found');
    }

    // Take up to 20 most recent commits for visualization
    const recentCommits = commits.slice(0, 20);

    // Generate D2 diagram
    const d2Content = generateD2Diagram(recentCommits);

    // Write D2 file to temp location
    const tempD2Path = join(tmpdir(), `commit-graph-${jobId}.d2`);
    const tempPngPath = join(tmpdir(), `commit-graph-${jobId}.png`);
    
    writeFileSync(tempD2Path, d2Content, 'utf8');

    // Render D2 to PNG using manus-render-diagram
    execSync(`manus-render-diagram ${tempD2Path} ${tempPngPath}`, {
      encoding: 'utf8',
      stdio: 'pipe'
    });

    // Upload to S3
    const imageBuffer = readFileSync(tempPngPath);
    const { url } = await storagePut(
      `commit-graphs/job-${jobId}-${Date.now()}.png`,
      imageBuffer,
      'image/png'
    );

    // Clean up temp files
    try {
      unlinkSync(tempD2Path);
      unlinkSync(tempPngPath);
    } catch (e) {
      // Ignore cleanup errors
    }

    return url;
  } catch (error) {
    console.error('Failed to generate commit graph:', error);
    throw error;
  }
}

function generateD2Diagram(commits: CommitInfo[]): string {
  const lines: string[] = [];
  
  lines.push('direction: down');
  lines.push('');
  lines.push('title: Commit History {');
  lines.push('  near: top-center');
  lines.push('  shape: text');
  lines.push('  style: {');
  lines.push('    font-size: 24');
  lines.push('    bold: true');
  lines.push('  }');
  lines.push('}');
  lines.push('');

  // Create nodes for each commit
  commits.forEach((commit, index) => {
    const shortHash = commit.hash.substring(0, 8);
    const shortMsg = commit.message.length > 40 
      ? commit.message.substring(0, 37) + '...' 
      : commit.message;
    const date = new Date(commit.date).toLocaleDateString();
    
    lines.push(`commit_${index}: {`);
    lines.push(`  label: "${shortHash}\\n${shortMsg}\\n${date}"`);
    lines.push('  shape: rectangle');
    lines.push('  style: {');
    lines.push('    fill: "#e3f2fd"');
    lines.push('    stroke: "#1976d2"');
    lines.push('    font-size: 12');
    lines.push('  }');
    lines.push('}');
    lines.push('');
  });

  // Create connections between commits
  for (let i = 0; i < commits.length - 1; i++) {
    lines.push(`commit_${i} -> commit_${i + 1}`);
  }

  return lines.join('\n');
}

