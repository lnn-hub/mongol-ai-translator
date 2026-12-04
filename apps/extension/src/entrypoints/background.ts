import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { translate } from '@/lib/api';
import { toggleTranslate } from '@/lib/inject';
import type { TranslateMessage, TranslateResult } from '@/lib/messages';

async function handleTranslate(msg: TranslateMessage): Promise<TranslateResult> {
  try {
    return { ok: true, translations: await translate(msg.texts, msg.domain) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((msg: TranslateMessage, _sender, sendResponse) => {
    if (msg?.type !== 'translate') return;
    void handleTranslate(msg).then(sendResponse);
    return true; // the answer comes later
  });

  browser.commands.onCommand.addListener(async (command, tab) => {
    if (command !== 'toggle-translate') return;
    const id = tab?.id ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0]?.id;
    if (id != null) await toggleTranslate(id).catch(console.error);
  });
});
