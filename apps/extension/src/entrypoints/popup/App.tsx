import { useEffect, useState } from 'react';
import { DOMAINS, type Domain } from '@mnt/shared';
import { browser } from 'wxt/browser';
import { toggleTranslate } from '@/lib/inject';
import { domainItem } from '@/lib/storage';

export function App() {
  const [domain, setDomain] = useState<Domain>('general');
  const [error, setError] = useState('');

  useEffect(() => {
    void domainItem.getValue().then(setDomain);
  }, []);

  async function changeDomain(value: Domain) {
    setDomain(value);
    await domainItem.setValue(value);
  }

  async function onTranslate() {
    setError('');
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id == null) return;
    try {
      await toggleTranslate(tab.id);
      window.close();
    } catch {
      setError('Энэ хуудсыг орчуулах боломжгүй (жишээ нь chrome:// хуудас).');
    }
  }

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

      <button className="primary" onClick={() => void onTranslate()}>
        Энэ хуудсыг орчуулах
      </button>

      {error && <p className="error">{error}</p>}

      <p className="hint">
        Товчлол: <kbd>Alt</kbd> + <kbd>T</kbd>. Дахин дарвал орчуулга арилна.
      </p>
    </main>
  );
}
