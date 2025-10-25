// LinkedIn-specific formatting and polish
import { invokeLLM } from './_core/llm';

const LINKEDIN_POLISH_PROMPT = `You are a LinkedIn content optimization expert. Your task is to take a generated post and polish it for maximum engagement on LinkedIn.

Apply these optimizations:
1. **Formatting**: Use proper spacing, line breaks, and emoji strategically (but sparingly - max 3-4 relevant emojis)
2. **Hook**: Ensure the first line is attention-grabbing
3. **Readability**: Break long paragraphs, use bullet points where appropriate
4. **Hashtags**: Add 5-8 relevant hashtags at the end (mix of popular and niche)
5. **Call-to-action**: Strengthen the CTA if present
6. **Professional tone**: Maintain credibility while being engaging
7. **Length**: Keep within LinkedIn's sweet spot (don't expand unnecessarily)

Return ONLY the polished post content, ready to copy-paste into LinkedIn. Do not add explanations or meta-commentary.`;

export async function polishForLinkedIn(rawPost: string): Promise<string> {
  try {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: LINKEDIN_POLISH_PROMPT },
        { 
          role: 'user', 
          content: `Polish this LinkedIn post:\n\n${rawPost}` 
        }
      ]
    });

    const polished = response.choices[0]?.message?.content;
    if (!polished || typeof polished !== 'string') {
      throw new Error('Invalid response from LLM');
    }

    return polished.trim();
  } catch (error) {
    console.error('Failed to polish post:', error);
    // Return original if polish fails
    return rawPost;
  }
}

