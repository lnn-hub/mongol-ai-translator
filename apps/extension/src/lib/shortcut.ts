/** Mac key symbols with their names, so they are easy to read. */
const MAC_KEYS: Record<string, string> = {
  '⌘': '⌘ Cmd',
  '⌥': '⌥ Option',
  '⇧': '⇧ Shift',
  '⌃': '⌃ Ctrl',
};

/**
 * Splits a shortcut from chrome.commands into keys for display.
 * Windows/Linux give "Alt+Shift+M"; Mac gives symbols like "⌥⇧M".
 */
export function shortcutKeys(shortcut: string | undefined): string[] {
  if (!shortcut) return [];
  if (shortcut.includes('+')) return shortcut.split('+').filter(Boolean);
  return [...shortcut].map((k) => MAC_KEYS[k] ?? k);
}
