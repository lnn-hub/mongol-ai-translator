export const TRANSLATION_CLASS = 'mnt-translation';

const BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, td, th, blockquote, figcaption, dt, dd';

const SKIP_SELECTOR = [
  'nav',
  'header',
  'footer',
  'aside',
  'script',
  'style',
  'noscript',
  'code',
  'pre',
  'textarea',
  'button',
  'select',
  'svg',
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[aria-hidden="true"]',
  '[hidden]',
  '[role="navigation"]',
  '[role="banner"]',
  '[role="contentinfo"]',
  '[role="menu"]',
  `.${TRANSLATION_CLASS}`,
].join(',');

export function cleanText(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/** True when the text looks like it is already Mongolian. */
export function looksMongolian(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return false;
  const cyr = letters.filter((c) => /[Ѐ-ӿ]/.test(c)).length;
  return cyr / letters.length > 0.6 && /[өүӨҮ]/.test(text);
}

function isWorthTranslating(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  return letters.length >= 2 && !looksMongolian(text);
}

/**
 * Finds readable text blocks (paragraphs, headings, list items, table cells).
 * Skips menus, headers, footers, code and blocks that contain other blocks.
 */
export function collectBlocks(root: ParentNode, seen?: WeakSet<Element>): HTMLElement[] {
  const result: HTMLElement[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)) {
    if (seen?.has(el)) continue;
    if (el.closest(SKIP_SELECTOR)) continue;
    if (el.querySelector(BLOCK_SELECTOR)) continue; // use the innermost block only
    if (el.querySelector(`.${TRANSLATION_CLASS}`)) continue;
    if (!isWorthTranslating(cleanText(el.textContent ?? ''))) continue;
    result.push(el);
  }
  return result;
}
