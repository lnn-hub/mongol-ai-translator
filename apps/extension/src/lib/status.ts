import type { PageStatus } from './messages';

/** Short Mongolian line for the popup, or '' when there is nothing to say. */
export function statusText(s: PageStatus): string {
  if (!s.active) return '';
  const parts = [`Орчуулсан: ${s.translated}`];
  if (s.pending > 0) parts.push(`орчуулж байна: ${s.pending}`);
  return parts.join(' · ');
}
