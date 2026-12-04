export type Domain = 'general' | 'it' | 'formal';

export const DOMAINS: { id: Domain; label: string }[] = [
  { id: 'general', label: 'Энгийн / Мэдээ' },
  { id: 'it', label: 'IT / Программчлал' },
  { id: 'formal', label: 'Санхүү / Хууль / Анагаах' },
];

const BASE = `You are a professional translator into Mongolian (Cyrillic script).
You receive a JSON array of text segments from one web page, in order.
Return ONLY a JSON array of strings with exactly the same number of items, in the same order.
Each item is the Mongolian translation of the segment with the same index.
Rules:
- Write natural, fluent Mongolian with correct Mongolian word order. Do not translate word by word.
- Use the other segments as context, but never merge or split segments.
- Keep numbers, URLs, e-mail addresses, code and brand names unchanged.
- If a segment is already Mongolian, return it unchanged.`;

const DOMAIN_RULES: Record<Domain, string> = {
  general: `Style: easy to read, like a good Mongolian news article.`,
  it: `Style: technical IT text for Mongolian developers.
- Keep common technical terms in English when Mongolian developers normally use them (API, framework, deploy, commit, variable names, function names, library names).
- Never translate code, identifiers, commands or file names.`,
  formal: `Style: formal and precise (finance, law, medicine).
- Use official Mongolian terminology. Keep the exact meaning; do not simplify.
- When a term has no standard Mongolian equivalent, give the Mongolian term followed by the English term in brackets.`,
};

export function isDomain(value: unknown): value is Domain {
  return typeof value === 'string' && DOMAINS.some((d) => d.id === value);
}

export function systemPrompt(domain: Domain): string {
  return `${BASE}\n${DOMAIN_RULES[domain]}`;
}
