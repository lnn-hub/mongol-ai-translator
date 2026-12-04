import { TRANSLATION_CLASS } from './extract';

export const ORIGINAL_CLASS = 'mnt-original';

/**
 * Hides the original content of a block by moving it into a hidden wrapper.
 * Our translation element stays visible. restoreOriginals() undoes this.
 */
export function hideOriginal(el: HTMLElement): void {
  if (el.querySelector(`:scope > .${ORIGINAL_CLASS}`)) return;
  const wrap = document.createElement('span');
  wrap.className = ORIGINAL_CLASS;
  for (const node of [...el.childNodes]) {
    if (node instanceof Element && node.classList.contains(TRANSLATION_CLASS)) continue;
    wrap.appendChild(node);
  }
  el.insertBefore(wrap, el.firstChild);
}

/** Puts the original content back where it was. */
export function restoreOriginals(root: ParentNode): void {
  root
    .querySelectorAll(`.${ORIGINAL_CLASS}`)
    .forEach((wrap) => wrap.replaceWith(...wrap.childNodes));
}
