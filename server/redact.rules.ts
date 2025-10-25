// Redaction rules for PII and sensitive information

export const DICTIONARY_REPLACEMENTS: Record<string, string> = {
  "ATOM Supply": "Client",
  "MercyCare": "Client",
  "Shopify": "Commerce Platform",
  "Azure SQL": "Managed SQL",
  "Neon Postgres": "Managed Postgres",
  "Western Australia": "Region",
};

// Regex patterns for PII detection
export const PII_PATTERNS = [
  {
    name: 'email',
    pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    replacement: '[REDACTED_EMAIL]'
  },
  {
    name: 'ipv4',
    pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    replacement: '[REDACTED_IP]'
  },
  {
    name: 'abn',
    pattern: /\b\d{2}\s?\d{3}\s?\d{3}\s?\d{3}\b/g,
    replacement: '[REDACTED_ABN]'
  },
  {
    name: 'phone',
    pattern: /\b\+?\d[\d\s().-]{7,}\b/g,
    replacement: '[REDACTED_PHONE]'
  },
  {
    name: 'uuid',
    pattern: /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi,
    replacement: '[REDACTED_UUID]'
  }
];

export const SEMANTIC_REDACTION_RULES = {
  target_entities: [
    'organizations',
    'proper_nouns',
    'repositories',
    'emails',
    'domains'
  ],
  replacement_strategy: 'role_based' // e.g., replace org with "Client (Industry)"
};

export const SYSTEM_ANONYMIZE_PROMPT = `You are a redaction agent. Remove or replace any direct identifiers:
- organization and product names → role-based placeholders (e.g., "Client (Energy)", "Commerce Platform")
- emails, domains, IPs, phone numbers, IDs → [REDACTED]

Preserve technical truth: keep architectures, patterns, trade-offs, constraints, and performance metrics. Do not invent details.

Return a JSON object with a "replacements" field containing key-value pairs of original text to replacement text.
Example: { "replacements": { "Acme Corp": "Client (Technology)", "acme.com": "client-domain.com" } }`;

