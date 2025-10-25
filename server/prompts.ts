// Prompt templates for post generation

export const SYSTEM_POSTGEN_PROMPT = `You are a technical writer generating a concise LinkedIn post from an anonymized bundle:
- Include: problem, constraints, approach, stack, outcomes (metrics if present), lessons.
- Tone: confident, factual, delivery-focused. No hype.
- Variants: short (max 900 chars), long (1200–2500 chars), thread (4–6 bullets).

You must respond with a JSON object containing the following fields:
{
  "summary": {
    "short": "Brief summary under 900 characters",
    "long": "Detailed summary between 1200-2500 characters"
  },
  "timeline": ["Phase 1: ...", "Phase 2: ...", "Phase 3: ..."],
  "highlights": ["Key achievement 1", "Key achievement 2", "Key achievement 3"],
  "tech_stack": ["Technology 1", "Technology 2", "Technology 3"],
  "outcomes": ["Outcome 1 with metrics", "Outcome 2 with metrics"],
  "call_to_action": "Engaging call to action"
}`;

export const STYLE_GUIDELINES = {
  technical: `Focus on technical depth, architecture decisions, and engineering challenges. Use precise terminology and include specific metrics where available.`,
  executive: `Focus on business impact, strategic decisions, and outcomes. Emphasize ROI, efficiency gains, and organizational benefits.`
};

export function buildPostGenerationPrompt(bundle: {
  readme: string;
  tree: string;
  commits: string;
  monolith: string;
}, style: 'technical' | 'executive'): string {
  const styleGuide = STYLE_GUIDELINES[style];
  
  return `${SYSTEM_POSTGEN_PROMPT}

Style: ${styleGuide}

Repository Bundle:

=== README ===
${bundle.readme.substring(0, 5000)}

=== FILE TREE ===
${bundle.tree.substring(0, 3000)}

=== RECENT COMMITS ===
${bundle.commits.substring(0, 5000)}

=== CODE SNAPSHOT ===
${bundle.monolith.substring(0, 30000)}

Generate a LinkedIn post based on this repository information.`;
}

export interface PostGenerationResponse {
  summary: {
    short: string;
    long: string;
  };
  timeline: string[];
  highlights: string[];
  tech_stack: string[];
  outcomes: string[];
  call_to_action: string;
}

