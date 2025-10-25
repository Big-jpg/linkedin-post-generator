// Post generation using AI
import { invokeLLM } from './_core/llm';
import { buildPostGenerationPrompt, PostGenerationResponse } from './prompts';
import { RedactedSnapshot } from './redaction';

export async function generatePosts(
  redactedSnapshot: RedactedSnapshot,
  style: 'technical' | 'executive'
): Promise<PostGenerationResponse> {
  const prompt = buildPostGenerationPrompt(
    {
      readme: redactedSnapshot.readme,
      tree: redactedSnapshot.tree,
      commits: redactedSnapshot.commits,
      monolith: redactedSnapshot.monolith
    },
    style
  );

  try {
    const response = await invokeLLM({
      messages: [
        { role: 'user', content: prompt }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'linkedin_post_generation',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'object',
                properties: {
                  short: { type: 'string', description: 'Brief summary under 900 characters' },
                  long: { type: 'string', description: 'Detailed summary between 1200-2500 characters' }
                },
                required: ['short', 'long'],
                additionalProperties: false
              },
              timeline: {
                type: 'array',
                items: { type: 'string' },
                description: 'Project timeline phases'
              },
              highlights: {
                type: 'array',
                items: { type: 'string' },
                description: 'Key achievements and highlights'
              },
              tech_stack: {
                type: 'array',
                items: { type: 'string' },
                description: 'Technologies used'
              },
              outcomes: {
                type: 'array',
                items: { type: 'string' },
                description: 'Project outcomes with metrics'
              },
              call_to_action: {
                type: 'string',
                description: 'Engaging call to action'
              }
            },
            required: ['summary', 'timeline', 'highlights', 'tech_stack', 'outcomes', 'call_to_action'],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('Invalid response from LLM');
    }

    const parsed = JSON.parse(content) as PostGenerationResponse;
    return parsed;
  } catch (error) {
    throw new Error(`Failed to generate posts: ${error}`);
  }
}

export function renderPostTemplate(
  template: string,
  data: PostGenerationResponse
): string {
  let result = template;

  const replacements: Record<string, string> = {
    '{{SUMMARY_SHORT}}': data.summary.short,
    '{{SUMMARY_LONG}}': data.summary.long,
    '{{TIMELINE}}': data.timeline.join('\n'),
    '{{HIGHLIGHTS}}': data.highlights.map(h => `- ${h}`).join('\n'),
    '{{TECHSTACK}}': data.tech_stack.join(', '),
    '{{OUTCOMES}}': data.outcomes.map(o => `• ${o}`).join('\n'),
    '{{CTA}}': data.call_to_action
  };

  for (const [key, value] of Object.entries(replacements)) {
    result = result.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
  }

  return result;
}

// Post templates
export const POST_SHORT_TEMPLATE = `{{SUMMARY_SHORT}}

Highlights:
{{HIGHLIGHTS}}

Stack: {{TECHSTACK}}

{{CTA}}`;

export const POST_LONG_TEMPLATE = `{{SUMMARY_LONG}}

Timeline:
{{TIMELINE}}

Highlights:
{{HIGHLIGHTS}}

Outcomes:
{{OUTCOMES}}

Stack: {{TECHSTACK}}

{{CTA}}`;

export const POST_THREAD_TEMPLATE = `1) {{SUMMARY_SHORT}}

2) Highlights
{{HIGHLIGHTS}}

3) Outcomes
{{OUTCOMES}}

4) Stack
{{TECHSTACK}}

5) {{CTA}}`;

