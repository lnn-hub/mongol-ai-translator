import { afterEach, describe, expect, it } from 'vitest';
import { type BubbleState, showBubble as show } from './bubble';
import { t } from './i18n';

const labels = t('mn').bubble;
type WithoutLabels<T> = T extends unknown ? Omit<T, 'labels'> : never;
const showBubble = (s: WithoutLabels<BubbleState>) => show({ ...s, labels } as BubbleState);

const host = () => document.getElementById('mnt-bubble-host');
const shadow = () => host()!.shadowRoot!;
const text = () => shadow().querySelector('.text')!.textContent;

afterEach(() => {
  host()?.remove();
});

describe('showBubble', () => {
  it('shows loading, then the translation in the same card', () => {
    showBubble({ status: 'loading', original: 'Hello' });
    expect(text()).toBe('Орчуулж байна…');
    const first = host();

    showBubble({ status: 'done', original: 'Hello', text: 'Сайн уу' });
    expect(host()).toBe(first);
    expect(text()).toBe('Сайн уу');
    expect(shadow().querySelector<HTMLElement>('.foot')!.hidden).toBe(false);
  });

  it('shows errors in red and hides the copy button', () => {
    showBubble({ status: 'error', original: 'x', text: 'Сервертэй холбогдож чадсангүй.' });
    expect(shadow().querySelector('.text')!.classList.contains('error')).toBe(true);
    expect(shadow().querySelector<HTMLElement>('.foot')!.hidden).toBe(true);
  });

  it('does not run page HTML from the translation', () => {
    showBubble({ status: 'done', original: 'x', text: '<img src=x onerror=alert(1)>' });
    expect(shadow().querySelector('.text img')).toBeNull();
    expect(text()).toBe('<img src=x onerror=alert(1)>');
  });

  it('closes with the close button', () => {
    showBubble({ status: 'done', original: 'x', text: 'y' });
    shadow().querySelector<HTMLButtonElement>('.close')!.click();
    expect(host()).toBeNull();
  });

  it('closes with Escape and with a click outside', () => {
    showBubble({ status: 'done', original: 'x', text: 'y' });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(host()).toBeNull();

    showBubble({ status: 'done', original: 'x', text: 'y' });
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
    expect(host()).toBeNull();
  });

  it('stays open when clicking inside the card', () => {
    showBubble({ status: 'done', original: 'x', text: 'y' });
    shadow()
      .querySelector('.card')!
      .dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
    expect(host()).not.toBeNull();
  });

  it('stays inside the screen', () => {
    showBubble({ status: 'loading', original: 'x' });
    const left = parseInt(host()!.style.left, 10);
    expect(left).toBeGreaterThanOrEqual(8);
    expect(left + 360).toBeLessThanOrEqual(window.innerWidth - 8 + 360);
  });
});
