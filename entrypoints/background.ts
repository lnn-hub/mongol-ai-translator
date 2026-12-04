import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { translateTexts } from '@/lib/gemini';
import { apiKeyItem, modelItem } from '@/lib/settings';
import { toggleTranslate } from '@/lib/inject';
import type { TranslateRequest, TranslateResponse } from '@/lib/messages';

// Small in-memory cache: the same paragraph is not sent to Gemini twice.
const cache = new Map<string, string>();
const CACHE_LIMIT = 3000;

async function handleTranslate(req: TranslateRequest): Promise<TranslateResponse> {
  try {
    const [apiKey, model] = await Promise.all([apiKeyItem.getValue(), modelItem.getValue()]);
    const key = (t: string) => `${model}|${req.domain}|${t}`;
    const missing = [...new Set(req.texts.filter((t) => !cache.has(key(t))))];
    if (missing.length > 0) {
      const out = await translateTexts(missing, { apiKey, model, domain: req.domain });
      missing.forEach((t, i) => cache.set(key(t), out[i]));
      while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
    }
    return { ok: true, translations: req.texts.map((t) => cache.get(key(t))!) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((msg: any, _sender, sendResponse) => {
    if (msg?.type === 'translate') {
      handleTranslate(msg).then(sendResponse);
      return true; // answer later
    }
  });

  browser.commands.onCommand.addListener(async (command, tab) => {
    if (command !== 'toggle-translate') return;
    const id = tab?.id ?? (await browser.tabs.query({ active: true, currentWindow: true }))[0]?.id;
    if (id != null) await toggleTranslate(id).catch(console.error);
  });
});
