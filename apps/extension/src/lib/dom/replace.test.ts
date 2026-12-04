import { describe, expect, it } from 'vitest';
import { TRANSLATION_CLASS } from './extract';
import { hideOriginal, ORIGINAL_CLASS, restoreOriginals } from './replace';

describe('hideOriginal / restoreOriginals', () => {
  it('hides the original and keeps the translation, then restores it', () => {
    document.body.innerHTML = `<p id="p">Hello <a href="/x">world</a>!<span class="${TRANSLATION_CLASS}">Сайн уу</span></p>`;
    const p = document.getElementById('p')!;
    const before = p.innerHTML;

    hideOriginal(p);
    expect(p.children[0]!.className).toBe(ORIGINAL_CLASS);
    expect(p.querySelector(`.${ORIGINAL_CLASS}`)!.innerHTML).toBe('Hello <a href="/x">world</a>!');
    expect(p.querySelector(`:scope > .${TRANSLATION_CLASS}`)!.textContent).toBe('Сайн уу');

    restoreOriginals(document.body);
    expect(p.innerHTML).toBe(before);
  });

  it('does not wrap twice', () => {
    document.body.innerHTML = `<p id="p">Text</p>`;
    const p = document.getElementById('p')!;
    hideOriginal(p);
    hideOriginal(p);
    expect(p.querySelectorAll(`.${ORIGINAL_CLASS}`)).toHaveLength(1);
  });

  it('keeps the same link element (page scripts may hold it)', () => {
    document.body.innerHTML = `<p id="p">Go <a id="a">here</a></p>`;
    const a = document.getElementById('a');
    hideOriginal(document.getElementById('p')!);
    restoreOriginals(document.body);
    expect(document.getElementById('a')).toBe(a);
  });
});
