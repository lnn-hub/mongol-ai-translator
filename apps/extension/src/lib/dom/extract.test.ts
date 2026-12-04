import { beforeEach, describe, expect, it } from 'vitest';
import { cleanText, collectBlocks, looksMongolian, TRANSLATION_CLASS } from './extract';

function texts(root: ParentNode = document.body) {
  return collectBlocks(root).map((el) => cleanText(el.textContent ?? ''));
}

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('collectBlocks', () => {
  it('finds paragraphs, headings, list items and table cells', () => {
    document.body.innerHTML = `
      <h1>Title here</h1>
      <p>First   paragraph.</p>
      <ul><li>Item one</li></ul>
      <table><tr><td>Cell text</td></tr></table>`;
    expect(texts()).toEqual(['Title here', 'First paragraph.', 'Item one', 'Cell text']);
  });

  it('skips nav, header, footer, code and hidden parts', () => {
    document.body.innerHTML = `
      <nav><li>Home</li></nav>
      <header><p>Logo text</p></header>
      <pre><p>code text</p></pre>
      <div aria-hidden="true"><p>Hidden text</p></div>
      <div role="navigation"><p>Menu text</p></div>
      <article><p>Real content</p></article>
      <footer><p>Copyright</p></footer>`;
    expect(texts()).toEqual(['Real content']);
  });

  it('uses only the innermost block', () => {
    document.body.innerHTML = `<blockquote><p>Quote text</p></blockquote><li><p>Inner text</p></li>`;
    expect(texts()).toEqual(['Quote text', 'Inner text']);
  });

  it('skips text that is too short, has no letters, or is Mongolian', () => {
    document.body.innerHTML = `
      <p>a</p><p>123 456</p>
      <p>Энэ бол өөр нэг өгүүлбэр юм.</p>
      <p>Это русский текст</p>`;
    expect(texts()).toEqual(['Это русский текст']);
  });

  it('skips blocks that are already translated or already seen', () => {
    document.body.innerHTML = `<p id="a">Done text<span class="${TRANSLATION_CLASS}">Орчуулга</span></p><p id="b">New text</p><p id="c">Seen text</p>`;
    const seen = new WeakSet<Element>([document.getElementById('c')!]);
    expect(collectBlocks(document.body, seen).map((el) => el.id)).toEqual(['b']);
  });
});

describe('looksMongolian', () => {
  it('detects Mongolian Cyrillic', () => {
    expect(looksMongolian('Сайн байна уу, өнөөдөр')).toBe(true);
    expect(looksMongolian('Привет, как дела')).toBe(false);
    expect(looksMongolian('Hello world')).toBe(false);
    expect(looksMongolian('123')).toBe(false);
  });
});
