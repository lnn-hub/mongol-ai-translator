/** Texts of the card, in the user's language. */
export interface BubbleLabels {
  title: string;
  loading: string;
  copy: string;
  copied: string;
  close: string;
}

export type BubbleState = { labels: BubbleLabels } & (
  | { status: 'loading'; original: string }
  | { status: 'done'; original: string; text: string }
  | { status: 'error'; original: string; text: string }
);

/**
 * Shows a small card with the translation next to the selected text.
 *
 * The background script runs this function inside the page with
 * scripting.executeScript({ func: showBubble }). Chrome copies only the
 * function body, so it must not use imports or anything from outside.
 */
export function showBubble(state: BubbleState): void {
  const HOST_ID = 'mnt-bubble-host';
  const WIDTH = 360;
  const GAP = 8;

  let host = document.getElementById(HOST_ID);
  const isNew = !host;
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = 'position:fixed;z-index:2147483647;top:0;left:0;';
    host.attachShadow({ mode: 'open' });
    document.documentElement.appendChild(host);
  }
  const root = host.shadowRoot!;
  const hostEl = host;

  // Listeners from an earlier call are removed first, so there is only one set.
  const w = window as unknown as { __mntBubbleOff?: () => void };
  w.__mntBubbleOff?.();
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  const onOutside = (e: MouseEvent) => {
    if (!e.composedPath().includes(hostEl)) close();
  };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('mousedown', onOutside, true);
  w.__mntBubbleOff = () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('mousedown', onOutside, true);
    w.__mntBubbleOff = undefined;
  };
  function close() {
    hostEl.remove();
    w.__mntBubbleOff?.();
  }

  root.innerHTML = `
    <style>
      :host { all: initial; }
      .card {
        box-sizing: border-box; width: ${WIDTH}px; max-width: calc(100vw - ${GAP * 2}px);
        padding: 12px 14px; border-radius: 10px; border: 1px solid #e5e7eb;
        background: #fff; color: #111827; box-shadow: 0 8px 24px rgba(0,0,0,.18);
        font: 14px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif;
      }
      .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
      .title { font-size: 12px; font-weight: 600; color: #2563eb; }
      .close { border: 0; background: none; color: #6b7280; font-size: 18px; line-height: 1; cursor: pointer; padding: 0 2px; }
      .text { white-space: pre-wrap; max-height: 240px; overflow: auto; user-select: text; }
      .text.loading { color: #6b7280; }
      .text.error { color: #b91c1c; }
      .foot { display: flex; justify-content: flex-end; margin-top: 8px; }
      .copy { border: 1px solid #d1d5db; background: none; color: inherit; border-radius: 6px; padding: 2px 10px; font: inherit; font-size: 12px; cursor: pointer; }
      @media (prefers-color-scheme: dark) {
        .card { background: #1f2937; color: #f3f4f6; border-color: #374151; }
        .title { color: #60a5fa; }
        .copy { border-color: #4b5563; }
        .text.error { color: #f87171; }
      }
    </style>
    <div class="card" role="dialog">
      <div class="head">
        <span class="title"></span>
        <button class="close">×</button>
      </div>
      <div class="text"></div>
      <div class="foot" hidden><button class="copy"></button></div>
    </div>`;
  const L = state.labels;
  root.querySelector('.card')!.setAttribute('aria-label', L.title);
  root.querySelector('.title')!.textContent = L.title;
  root.querySelector('.close')!.setAttribute('aria-label', L.close);
  root.querySelector('.copy')!.textContent = L.copy;

  const textEl = root.querySelector<HTMLElement>('.text')!;
  if (state.status === 'loading') {
    textEl.textContent = L.loading;
    textEl.classList.add('loading');
  } else {
    textEl.textContent = state.text;
    if (state.status === 'error') textEl.classList.add('error');
  }

  if (state.status === 'done') {
    const foot = root.querySelector<HTMLElement>('.foot')!;
    const copy = root.querySelector<HTMLButtonElement>('.copy')!;
    foot.hidden = false;
    copy.addEventListener('click', () => {
      void navigator.clipboard?.writeText(state.text).then(() => {
        copy.textContent = L.copied;
      });
    });
  }
  root.querySelector('.close')!.addEventListener('click', close);

  // Place the card under the selection (or above it when there is no room).
  if (isNew) {
    let rect: DOMRect | undefined;
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) rect = sel.getRangeAt(0).getBoundingClientRect();
    } catch {
      rect = undefined;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(WIDTH, vw - GAP * 2);
    let left = rect ? rect.left : (vw - width) / 2;
    left = Math.max(GAP, Math.min(left, vw - width - GAP));
    let top = rect ? rect.bottom + GAP : GAP * 4;
    if (rect && top + 160 > vh) top = Math.max(GAP, rect.top - 160 - GAP);
    hostEl.style.left = `${Math.round(left)}px`;
    hostEl.style.top = `${Math.round(top)}px`;
  }
}
