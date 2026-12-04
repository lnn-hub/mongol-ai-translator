export const TRANSLATION_CLASS = 'mnt-translation';

const BLOCK_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, td, th, blockquote, figcaption, dt, dd';

const SKIP_SELECTOR = [
  'nav',
  'aside',
  'iframe',
  'ins', // Google AdSense uses <ins class="adsbygoogle">
  '[role="complementary"]',
  '[role="dialog"]',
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

const NON_TEXT_SELECTOR = `style, script, noscript, template, .${TRANSLATION_CLASS}`;

/** Visible text of a block, without CSS/JS code and without our own translation. */
export function blockText(el: Element): string {
  const parts: string[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest(NON_TEXT_SELECTOR)) continue;
    parts.push(node.nodeValue ?? '');
  }
  return cleanText(parts.join(''));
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

const CONTENT_SELECTOR = 'main, article, [role="main"]';

/** Whole words in an id or class (split on "-", "_" and spaces) that mean "not main content". */
const BOILERPLATE_WORDS = new Set([
  'ad',
  'ads',
  'advert',
  'adverts',
  'advertisement',
  'sponsor',
  'sponsored',
  'promo',
  'promoted',
  'sidebar',
  'sidenav',
  'menu',
  'navbar',
  'breadcrumb',
  'breadcrumbs',
  'cookie',
  'cookies',
  'consent',
  'newsletter',
  'share',
  'social',
  'related',
]);

/** Parts of joined words, like "stickyadcontainer" or "leftmenuinner". */
const BOILERPLATE_PARTS = [
  'adcontainer',
  'adslot',
  'advert',
  'sponsor',
  'sidebar',
  'sidenav',
  'leftmenu',
];

export function hasBoilerplateName(el: Element): boolean {
  const name = `${el.id} ${el.getAttribute('class') ?? ''}`.toLowerCase();
  if (BOILERPLATE_PARTS.some((p) => name.includes(p))) return true;
  return name.split(/[\s_-]+/).some((w) => BOILERPLATE_WORDS.has(w));
}

/**
 * True when the element is inside an ad, a sidebar, a menu and so on.
 * A container that holds the main content (main/article) is never counted,
 * because names like "has-sidebar" are often put on page wrappers.
 */
export function isBoilerplate(el: Element): boolean {
  for (let node: Element | null = el; node && node !== document.body; node = node.parentElement) {
    if (node.matches(CONTENT_SELECTOR)) continue;
    if (hasBoilerplateName(node) && !node.querySelector(CONTENT_SELECTOR)) return true;
  }
  return false;
}

/** Page header and footer. A header inside an article (with the title) is kept. */
function isPageHeaderOrFooter(el: Element): boolean {
  const hf = el.closest('header, footer');
  return hf !== null && hf.closest(CONTENT_SELECTOR) === null;
}

/**
 * Finds readable text blocks (paragraphs, headings, list items, table cells).
 * Skips menus, ads, page headers and footers, code and blocks that contain other blocks.
 */
export function collectBlocks(root: ParentNode, seen?: WeakSet<Element>): HTMLElement[] {
  const result: HTMLElement[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)) {
    if (seen?.has(el)) continue;
    if (el.closest(SKIP_SELECTOR)) continue;
    if (isPageHeaderOrFooter(el)) continue;
    if (isBoilerplate(el)) continue;
    if (el.querySelector(BLOCK_SELECTOR)) continue; // use the innermost block only
    if (el.querySelector(`.${TRANSLATION_CLASS}`)) continue;
    if (!isWorthTranslating(blockText(el))) continue;
    result.push(el);
  }
  return result;
}
