// Redaction pipeline for PII and sensitive information
import { invokeLLM } from './_core/llm';
import { DICTIONARY_REPLACEMENTS, PII_PATTERNS, SYSTEM_ANONYMIZE_PROMPT } from './redact.rules';
import { RepoSnapshot, getStringHash } from './snapshot';

export interface RedactedSnapshot {
  readme: string;
  tree: string;
  commits: string;
  monolith: string;
  pii_detected: boolean;
  stats: {
    lengths: {
      monolith: number;
    };
  };
  hashes: {
    monolith: string;
    tree: string;
    commits: string;
    readme: string;
  };
}

function applyDictionary(text: string, dictionary: Record<string, string>): string {
  let result = text;
  for (const [key, value] of Object.entries(dictionary)) {
    const regex = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    result = result.replace(regex, value);
  }
  return result;
}

function scrubPII(text: string): { text: string; piiFound: boolean } {
  let result = text;
  let piiFound = false;

  for (const pattern of PII_PATTERNS) {
    if (pattern.pattern.test(result)) {
      piiFound = true;
    }
    result = result.replace(pattern.pattern, pattern.replacement);
  }

  return { text: result, piiFound };
}

export async function redactSnapshot(
  snapshot: RepoSnapshot,
  failOnPII: boolean = false
): Promise<RedactedSnapshot> {
  let piiDetected = false;

  // Step 1: Apply dictionary replacements
  let redactedReadme = applyDictionary(snapshot.readme, DICTIONARY_REPLACEMENTS);
  let redactedTree = applyDictionary(snapshot.tree, DICTIONARY_REPLACEMENTS);
  let redactedCommits = applyDictionary(snapshot.commits, DICTIONARY_REPLACEMENTS);
  let redactedMonolith = applyDictionary(snapshot.monolith, DICTIONARY_REPLACEMENTS);

  // Step 2: Scrub PII with regex patterns
  const readmeResult = scrubPII(redactedReadme);
  redactedReadme = readmeResult.text;
  if (readmeResult.piiFound) piiDetected = true;

  const treeResult = scrubPII(redactedTree);
  redactedTree = treeResult.text;
  if (treeResult.piiFound) piiDetected = true;

  const commitsResult = scrubPII(redactedCommits);
  redactedCommits = commitsResult.text;
  if (commitsResult.piiFound) piiDetected = true;

  const monolithResult = scrubPII(redactedMonolith);
  redactedMonolith = monolithResult.text;
  if (monolithResult.piiFound) piiDetected = true;

  // Step 3: Optional semantic pass via LLM (for organization names, etc.)
  try {
    const semanticText = redactedMonolith.substring(0, Math.min(redactedMonolith.length, 150000));
    
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: SYSTEM_ANONYMIZE_PROMPT },
        { 
          role: 'user', 
          content: `Analyze this code and identify any organization names, product names, or other identifiers that should be redacted. Return only the JSON object with replacements:\n\n${semanticText.substring(0, 50000)}` 
        }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'redaction_replacements',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              replacements: {
                type: 'object',
                description: 'Key-value pairs of original text to replacement text',
                additionalProperties: { type: 'string' }
              }
            },
            required: ['replacements'],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0]?.message?.content;
    if (content && typeof content === 'string') {
      const parsed = JSON.parse(content);
      if (parsed.replacements && typeof parsed.replacements === 'object') {
        for (const [original, replacement] of Object.entries(parsed.replacements)) {
          const regex = new RegExp((original as string).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          redactedMonolith = redactedMonolith.replace(regex, replacement as string);
          redactedReadme = redactedReadme.replace(regex, replacement as string);
        }
      }
    }
  } catch (error) {
    console.warn('Semantic redaction failed, continuing with regex-only redaction:', error);
  }

  if (failOnPII && piiDetected) {
    throw new Error('PII detected post-redaction. Review rules and re-run.');
  }

  // Generate hashes for provenance
  const hashes = {
    monolith: getStringHash(redactedMonolith),
    tree: getStringHash(redactedTree),
    commits: getStringHash(redactedCommits),
    readme: getStringHash(redactedReadme)
  };

  return {
    readme: redactedReadme,
    tree: redactedTree,
    commits: redactedCommits,
    monolith: redactedMonolith,
    pii_detected: piiDetected,
    stats: {
      lengths: {
        monolith: redactedMonolith.length
      }
    },
    hashes
  };
}

