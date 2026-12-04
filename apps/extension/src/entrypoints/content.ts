import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import { collectBlocks, cleanText, TRANSLATION_CLASS } from '@/lib/dom/extract';
import { makeBatches } from '@/lib/batch';
import { domainItem } from '@/lib/storage';
import type { TranslateMessage, TranslateResult } from '@/lib/messages';

const STYLE_ID = 'mnt-style';
const TOAST_ID = 'mnt-toast';
const MAX_PARALLEL = 3;

const CSS = `
.${TRANSLATION_CLASS} {
  display: block !important;
  margin: 0.3em 0 0.6em !important;
  padding-left: 0.6em !important;
  border-left: 2px solid #4f8cff !important;
  color: #555 !important;
  font-size: 0.92em !important;
  font-weight: normal !important;
  line-height: 1.5 !important;
}
.${TRANSLATION_CLASS}.mnt-loading { opacity: 0.5 !important; }
#${TOAST_ID} {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;
  max-width: 320px; padding: 10px 14px; border-radius: 8px;
  background: #1f2937; color: #fff; font: 13px/1.4 system-ui, sans-serif;
  box-shadow: 0 4px 16px rgba(0,0,0,.25);
}
@media (prefers-color-scheme: dark) {
  .${TRANSLATION_CLASS} { color: #bbb !important; }
}`;

interface State {
  stop: () => void;
}

declare global {
  interface Window {
    __mntState?: State;
  }
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

function toast(text: string, ms = 4000) {
  let el = document.getElementById(TOAST_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = TOAST_ID;
    document.body.appendChild(el);
  }
  el.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el?.remove(), ms);
}

function removeAll() {
  document.querySelectorAll(`.${TRANSLATION_CLASS}`).forEach((n) => n.remove());
  document.getElementById(STYLE_ID)?.remove();
}

async function start(): Promise<State> {
  const domain = await domainItem.getValue();
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);

  const seen = new WeakSet<Element>();
  const queue: HTMLElement[] = [];
  let running = 0;
  let stopped = false;
  let shownError = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function send(batch: HTMLElement[]) {
    running++;
    const holders = batch.map((el) => {
      const h = document.createElement('span');
      h.className = `${TRANSLATION_CLASS} mnt-loading`;
      h.textContent = '…';
      el.appendChild(h);
      return h;
    });
    const req: TranslateMessage = {
      type: 'translate',
      domain,
      texts: batch.map((el) => cleanText(el.textContent ?? '').replace(/…$/, '')),
    };
    try {
      const res: TranslateResult = await browser.runtime.sendMessage(req);
      if (stopped) return;
      if (!res?.ok) throw new Error(res?.error ?? 'Тодорхойгүй алдаа');
      holders.forEach((h, i) => {
        h.textContent = res.translations[i] ?? '';
        h.classList.remove('mnt-loading');
      });
    } catch (e) {
      holders.forEach((h) => h.remove());
      batch.forEach((el) => seen.delete(el)); // allow retry later
      if (!shownError) {
        shownError = true;
        toast(`Орчуулга амжилтгүй: ${e instanceof Error ? e.message : e}`, 8000);
      }
    } finally {
      running--;
      flush();
    }
  }

  function flush() {
    if (stopped) return;
    while (running < MAX_PARALLEL && queue.length > 0) {
      const items = queue.splice(0, queue.length);
      const [first = [], ...rest] = makeBatches(items, (el) => el.textContent ?? '');
      queue.unshift(...rest.flat());
      void send(first);
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(flush, 250);
  }

  // Translate only what the user can see (and a bit below).
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        queue.push(e.target as HTMLElement);
      }
      schedule();
    },
    { rootMargin: '300px 0px' },
  );

  function scan() {
    for (const el of collectBlocks(document.body, seen)) {
      seen.add(el);
      io.observe(el);
    }
  }

  // New content (infinite scroll, SPA pages).
  let scanTimer: ReturnType<typeof setTimeout> | undefined;
  const mo = new MutationObserver((muts) => {
    const ours = muts.every((m) =>
      [...m.addedNodes].every(
        (n) => n instanceof Element && n.classList.contains(TRANSLATION_CLASS),
      ),
    );
    if (ours) return;
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, 500);
  });

  scan();
  mo.observe(document.body, { childList: true, subtree: true });
  toast('Орчуулж байна… (дахин дарвал орчуулгыг арилгана)', 2500);

  return {
    stop() {
      stopped = true;
      io.disconnect();
      mo.disconnect();
      clearTimeout(timer);
      clearTimeout(scanTimer);
      removeAll();
    },
  };
}

export default defineContentScript({
  registration: 'runtime',
  async main() {
    if (window.__mntState) {
      window.__mntState.stop();
      window.__mntState = undefined;
      toast('Орчуулгыг арилгалаа', 1500);
      return;
    }
    window.__mntState = { stop: () => {} }; // block double start
    window.__mntState = await start();
  },
});
