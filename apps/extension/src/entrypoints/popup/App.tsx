import { useCallback, useEffect, useState } from 'react';
import { DOMAIN_IDS, type Domain } from '@mnt/shared';
import { browser } from 'wxt/browser';
import { type Lang, LANGS, t } from '@/lib/i18n';
import { toggleTranslate } from '@/lib/inject';
import { INACTIVE_STATUS, type PageStatus, type StatusMessage } from '@/lib/messages';
import { shortcutKeys } from '@/lib/shortcut';
import { statusText } from '@/lib/status';
import {
  DISPLAY_MODE_IDS,
  type DisplayMode,
  displayModeItem,
  domainItem,
  uiLangItem,
} from '@/lib/storage';

const COMMAND = 'toggle-translate';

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

/** The shortcut the user really has (they can change it in Chrome). */
async function loadShortcut(): Promise<string> {
  const commands = await browser.commands.getAll();
  return commands.find((c) => c.name === COMMAND)?.shortcut ?? '';
}

export function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [domain, setDomain] = useState<Domain>('general');
  const [mode, setMode] = useState<DisplayMode>('below');
  const [status, setStatus] = useState<PageStatus>(INACTIVE_STATUS);
  const [shortcut, setShortcut] = useState('');
  const [error, setError] = useState('');
  const m = t(lang);

  const refresh = useCallback(() => {
    void loadStatus().then(setStatus);
  }, []);

  // Load settings, then ask the page for its state every second while the popup is open.
  useEffect(() => {
    void uiLangItem.getValue().then(setLang);
    void domainItem.getValue().then(setDomain);
    void displayModeItem.getValue().then(setMode);
    void loadShortcut().then(setShortcut);
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  /** Runs the content script once (on/off), or twice to restart it with new settings. */
  async function toggle(times: 1 | 2) {
    setError('');
    const id = await activeTabId();
    if (id == null) return;
    try {
      for (let i = 0; i < times; i++) await toggleTranslate(id);
      refresh();
    } catch {
      setError(m.cannotTranslate);
    }
  }

  async function changeLang(value: Lang) {
    setLang(value);
    setError('');
    await uiLangItem.setValue(value);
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

  function openShortcutSettings() {
    void browser.tabs.create({ url: 'chrome://extensions/shortcuts' });
  }

  const line = statusText(status, lang);
  const pageError = status.active ? status.error : undefined;
  const keys = shortcutKeys(shortcut);

  return (
    <main className="popup">
      <header className="top">
        <img src="/icon/32.png" alt="" width={20} height={20} />
        <h1>{m.title}</h1>
        <div className="lang" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button
              key={l.id}
              className={l.id === lang ? 'on' : ''}
              aria-pressed={l.id === lang}
              onClick={() => void changeLang(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </header>

      <label className="field">
        <span>{m.domainLabel}</span>
        <select value={domain} onChange={(e) => void changeDomain(e.target.value as Domain)}>
          {DOMAIN_IDS.map((id) => (
            <option key={id} value={id}>
              {m.domains[id]}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>{m.displayLabel}</span>
        <select value={mode} onChange={(e) => void changeMode(e.target.value as DisplayMode)}>
          {DISPLAY_MODE_IDS.map((id) => (
            <option key={id} value={id}>
              {m.displayModes[id]}
            </option>
          ))}
        </select>
      </label>

      <button className={status.active ? 'secondary' : 'primary'} onClick={() => void toggle(1)}>
        {status.active ? m.removeTranslation : m.translatePage}
      </button>

      {line && <p className="status">{line}</p>}
      {(error || pageError) && <p className="error">{error || pageError}</p>}

      <p className="hint">
        {m.shortcut}:{' '}
        {keys.length > 0
          ? keys.map((k, i) => (
              <span key={i}>
                {i > 0 && ' + '}
                <kbd>{k}</kbd>
              </span>
            ))
          : m.shortcutNotSet}{' '}
        ·{' '}
        <button className="link" onClick={openShortcutSettings}>
          {m.shortcutChange}
        </button>
      </p>
    </main>
  );
}
