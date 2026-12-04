import { describe, expect, it } from 'vitest';
import { shortcutKeys } from './shortcut';

describe('shortcutKeys', () => {
  it('splits Windows and Linux shortcuts', () => {
    expect(shortcutKeys('Alt+Shift+M')).toEqual(['Alt', 'Shift', 'M']);
  });

  it('splits Mac symbol shortcuts', () => {
    expect(shortcutKeys('⌥⇧M')).toEqual(['⌥ Option', '⇧ Shift', 'M']);
    expect(shortcutKeys('⌘⇧Y')).toEqual(['⌘ Cmd', '⇧ Shift', 'Y']);
  });

  it('returns nothing when no shortcut is set', () => {
    expect(shortcutKeys('')).toEqual([]);
    expect(shortcutKeys(undefined)).toEqual([]);
  });
});
