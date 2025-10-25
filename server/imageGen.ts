// Image generation for LinkedIn posts
import { generateImage } from './_core/imageGeneration';
import { PostGenerationResponse } from './prompts';

export async function generateTitleImage(
  postData: PostGenerationResponse,
  repoName: string
): Promise<string> {
  const prompt = `Create a professional LinkedIn post title image with a modern tech aesthetic. 
The image should feature:
- Main title: "${extractMainTitle(postData.summary.short, repoName)}"
- Dark blue/navy background with subtle gradient
- Clean, modern typography
- Tech-themed iconography or abstract geometric patterns
- Professional business style suitable for LinkedIn
- Aspect ratio suitable for social media (16:9 or similar)

Style: Modern, professional, tech-focused, clean design with good contrast for readability.`;

  const result = await generateImage({ prompt });
  if (!result.url) {
    throw new Error('Failed to generate image');
  }
  return result.url;
}

export async function generateTechnicalImage(
  postData: PostGenerationResponse,
  techStack: string[]
): Promise<string> {
  const stackList = techStack.slice(0, 6).join(', ');
  
  const prompt = `Create a technical architecture diagram or infographic for a software project.
The image should visualize:
- Technology stack: ${stackList}
- Key components and their relationships
- Data flow or system architecture
- Modern, clean diagram style with icons
- Dark theme with blue/cyan accents
- Professional technical documentation aesthetic

Style: Technical diagram, clean lines, modern icons, dark background, blue/cyan color scheme, professional and informative.`;

  const result = await generateImage({ prompt });
  if (!result.url) {
    throw new Error('Failed to generate image');
  }
  return result.url;
}

function extractMainTitle(summary: string, repoName: string): string {
  // Try to extract a concise title from the summary
  const firstSentence = summary.split(/[.!?]/)[0];
  if (firstSentence && firstSentence.length < 80) {
    return firstSentence.trim();
  }
  
  // Fallback to repo name
  const cleanName = repoName
    .replace(/[-_]/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  
  return `Building ${cleanName}`;
}

