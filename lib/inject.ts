import { browser } from 'wxt/browser';

/** Runs the content script in the tab. Running it again removes the translation. */
export async function toggleTranslate(tabId: number) {
  await browser.scripting.executeScript({
    target: { tabId },
    files: ['/content-scripts/content.js'],
  });
}
