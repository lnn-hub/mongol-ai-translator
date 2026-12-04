import { type Lang, t } from './i18n';
import type { PageStatus } from './messages';

/** Short line for the popup, or '' when there is nothing to say. */
export function statusText(s: PageStatus, lang: Lang): string {
  if (!s.active) return '';
  return t(lang).status(s.translated, s.pending);
}
