import { useCallback, useEffect, useState } from 'react';
import { DOMAINS, type Domain } from '@mnt/shared';
import { browser } from 'wxt/browser';
import { toggleTranslate } from '@/lib/inject';
import { INACTIVE_STATUS, type PageStatus, type StatusMessage } from '@/lib/messages';
import { statusText } from '@/lib/status';
import { DISPLAY_MODES, type DisplayMode, displayModeItem, domainItem } from '@/lib/storage';

async function activeTabId(): Promise<number | undefined> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

/** Asks the content script for its state. No answer means the page is not translated. */
async function fetchStatus(tabId: number): Promise<PageStatus> {
  try {
    const msg: StatusMessage = { type: 'status' };
    const res = (await browser.tabs.sendMessage(tabId, msg)) as PageStatus | undefined;
    return res ?? INACTIVE_STATUS;
  } catch {
    return INACTIVE_STATUS;
  }
}

async function loadStatus(): Promise<PageStatus> {
  const id = await activeTabId();
  return id == null ? INACTIVE_STATUS : fetchStatus(id);
}

export function App() {
  const [domain, setDomain] = useState<Domain>('general');
  const [mode, setMode] = useState<DisplayMode>('below');
  const [status, setStatus] = useState<PageStatus>(INACTIVE_STATUS);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    void loadStatus().then(setStatus);
  }, []);

  // Ask the page for its state now and every second while the popup is open.
  useEffect(() => {
    void domainItem.getValue().then(setDomain);
    void displayModeItem.getValue().then(setMode);
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
  }, [refresh]);

  /** Runs the content script once (on/off), or twice to restart it with new settings. */
  async function toggle(times: 1 | 2) {
    setError('');
    const id = await activeTabId();
    if (id == null) return;
    try {
      for (let i = 0; i < times; i++) await toggleTranslate(id);
      refresh();
    } catch {
      setError('Энэ хуудсыг орчуулах боломжгүй (жишээ нь chrome:// хуудас).');
    }
  }

  async function changeDomain(value: Domain) {
    setDomain(value);
    await domainItem.setValue(value);
    if (status.active) await toggle(2);
  }

  async function changeMode(value: DisplayMode) {
    setMode(value);
    await displayModeItem.setValue(value);
    if (status.active) await toggle(2);
  }

  const line = statusText(status);
  const pageError = status.active ? status.error : undefined;

  return (
    <main className="popup">
      <h1>Mongol AI Translator</h1>

      <label className="field">
        <span>Орчуулгын төрөл</span>
        <select value={domain} onChange={(e) => void changeDomain(e.target.value as Domain)}>
          {DOMAINS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Харуулах хэлбэр</span>
        <select value={mode} onChange={(e) => void changeMode(e.target.value as DisplayMode)}>
          {DISPLAY_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </label>

      <button className={status.active ? 'secondary' : 'primary'} onClick={() => void toggle(1)}>
        {status.active ? 'Орчуулгыг арилгах' : 'Энэ хуудсыг орчуулах'}
      </button>

      {line && <p className="status">{line}</p>}
      {(error || pageError) && <p className="error">{error || pageError}</p>}

      <p className="hint">
        Товчлол: <kbd>Alt</kbd> + <kbd>T</kbd>
      </p>
    </main>
  );
}
