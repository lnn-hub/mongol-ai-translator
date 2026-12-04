import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { LIMITS } from '@mnt/shared';
import { translate } from '@/lib/api';
import { errorText, t } from '@/lib/i18n';
import { type BubbleState, showBubble } from '@/lib/bubble';
import { toggleTranslate } from '@/lib/inject';
import type { TranslateMessage, TranslateResult } from '@/lib/messages';
import { domainItem, uiLangItem } from '@/lib/storage';

const MENU_ID = 'translate-selection';

async function handleTranslate(msg: TranslateMessage): Promise<TranslateResult> {
  try {
    return { ok: true, translations: await translate(msg.texts, msg.domain) };
  } catch (e) {
    return { ok: false, error: errorText(await uiLangItem.getValue(), e) };
  }
}

/** Translates the selected text and shows it in a small card on the page. */
async function translateSelection(tabId: number, frameId: number, selection: string) {
  const original = selection.trim().slice(0, LIMITS.maxTextLength);
  if (!original) return;
  const lang = await uiLangItem.getValue();
  const labels = t(lang).bubble;
  const target = { tabId, frameIds: [frameId] };
  const show = (state: BubbleState) =>
    browser.scripting.executeScript({ target, func: showBubble, args: [state] });

  try {
    await show({ status: 'loading', original, labels });
  } catch {
    return; // pages like chrome:// do not allow scripts
  }
  try {
    const [text = ''] = await translate([original], await domainItem.getValue());
    await show({ status: 'done', original, text, labels });
  } catch (e) {
    await show({ status: 'error', original, text: errorText(lang, e), labels });
  }
}

async function createMenu() {
  await browser.contextMenus.removeAll();
  browser.contextMenus.create({
    id: MENU_ID,
    title: t(await uiLangItem.getValue()).menuTitle,
    contexts: ['selection'],
  });
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => void createMenu());

  // Change the menu text when the user changes the language in the popup.
  uiLangItem.watch((lang) => {
    void browser.contextMenus.update(MENU_ID, { title: t(lang).menuTitle });
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== MENU_ID || tab?.id == null || !info.selectionText) return;
    void translateSelection(tab.id, info.frameId ?? 0, info.selectionText);
  });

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
