import { beforeEach, describe, expect, it } from 'vitest';
import {
  blockText,
  collectBlocks,
  hasBoilerplateName,
  looksMongolian,
  TRANSLATION_CLASS,
} from './extract';

function texts(root: ParentNode = document.body) {
  return collectBlocks(root).map((el) => blockText(el));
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

describe('ads, sidebars and menus', () => {
  it('skips ads and sidebars by id or class', () => {
    document.body.innerHTML = `
      <div id="stickyadcontainer"><p>Ad text</p></div>
      <p class="remove-ads-container">Remove ads</p>
      <div class="left-sidebar"><h2>Sidebar title</h2></div>
      <div id="leftmenuinner"><h2>C++ Tutorial</h2></div>
      <div class="cookie-banner"><p>We use cookies</p></div>
      <ins class="adsbygoogle"><p>Google ad</p></ins>
      <div role="dialog"><p>Popup text</p></div>
      <p>Real content</p>`;
    expect(texts()).toEqual(['Real content']);
  });

  it('keeps content inside a page wrapper named like a sidebar', () => {
    document.body.innerHTML = `
      <div class="page has-sidebar"><main><p>Main text</p></main><div class="sidebar"><p>Side</p></div></div>`;
    expect(texts()).toEqual(['Main text']);
  });

  it('keeps the article header, skips the page header and footer', () => {
    document.body.innerHTML = `
      <header><p>Site name</p></header>
      <article><header><h1>Article title</h1></header><p>Body text</p><footer><p>Author note</p></footer></article>
      <footer><p>Copyright</p></footer>`;
    expect(texts()).toEqual(['Article title', 'Body text', 'Author note']);
  });

  it('matches whole words only', () => {
    const el = (cls: string) => Object.assign(document.createElement('div'), { className: cls });
    expect(hasBoilerplateName(el('ad-slot'))).toBe(true);
    expect(hasBoilerplateName(el('social_links'))).toBe(true);
    expect(hasBoilerplateName(el('download heading'))).toBe(false);
    expect(hasBoilerplateName(el('shadow loaded'))).toBe(false);
    expect(hasBoilerplateName(el('header-menu-item'))).toBe(true);
  });
});

describe('blockText', () => {
  it('leaves out CSS, scripts and our translation', () => {
    document.body.innerHTML = `<p>Ulaanbaatar<style>.geo{color:red}</style><script>x()</script>
      is the <b>capital</b>.<span class="${TRANSLATION_CLASS}">Орчуулга</span></p>`;
    expect(blockText(document.querySelector('p')!)).toBe('Ulaanbaatar is the capital.');
  });

  it('is used when choosing blocks', () => {
    document.body.innerHTML = `<p><style>.a{b:c}</style>1</p><p>Real text</p>`;
    expect(texts()).toEqual(['Real text']);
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
