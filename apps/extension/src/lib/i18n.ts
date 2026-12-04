import type { Domain } from '@mnt/shared';
import { ApiError } from './api';
import type { DisplayMode } from './storage';

/** Language of the extension's own screens (not the translation language). */
export type Lang = 'en' | 'mn';

export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'mn', label: 'MN' },
];

export const DEFAULT_LANG: Lang = 'en';

const en = {
  title: 'Mongol AI Translator',
  domainLabel: 'Translation style',
  domains: {
    general: 'General / News',
    it: 'IT / Programming',
    formal: 'Finance / Law / Medicine',
  } satisfies Record<Domain, string>,
  displayLabel: 'Display',
  displayModes: {
    below: 'Below the original (bilingual)',
    replace: 'Replace (Mongolian only)',
  } satisfies Record<DisplayMode, string>,
  translatePage: 'Translate this page',
  removeTranslation: 'Remove translation',
  cannotTranslate: 'This page cannot be translated (for example, chrome:// pages).',
  shortcut: 'Shortcut',
  shortcutNotSet: 'Not set',
  shortcutChange: 'Change',
  status: (translated: number, pending: number) =>
    pending > 0
      ? `Translated: ${translated} · in progress: ${pending}`
      : `Translated: ${translated}`,
  toastStarted: 'Translating… (run again to remove)',
  toastRemoved: 'Translation removed',
  toastFailed: (msg: string) => `Translation failed: ${msg}`,
  menuTitle: 'Translate to Mongolian: "%s"',
  bubble: {
    title: 'Mongolian translation',
    loading: 'Translating…',
    copy: 'Copy',
    copied: 'Copied',
    close: 'Close',
  },
  errors: {
    NETWORK: 'Cannot connect to the server. Check your internet connection.',
    RATE_LIMITED: 'Too many requests. Please wait and try again.',
    UPSTREAM_BUSY: 'The translation service is busy. Please wait a moment.',
    UPSTREAM_ERROR: 'The translation service had an error.',
    BAD_REQUEST: 'The request was not valid.',
    BAD_RESPONSE: 'The server sent a wrong answer.',
    server: (status: number) => `Server error (${status}).`,
    unknown: 'Unknown error.',
  },
};

export type Messages = typeof en;

const mn: Messages = {
  title: 'Mongol AI Translator',
  domainLabel: 'Орчуулгын төрөл',
  domains: {
    general: 'Энгийн / Мэдээ',
    it: 'IT / Программчлал',
    formal: 'Санхүү / Хууль / Анагаах',
  },
  displayLabel: 'Харуулах хэлбэр',
  displayModes: {
    below: 'Доор нь (хоёр хэлээр)',
    replace: 'Орлуулах (зөвхөн Монгол)',
  },
  translatePage: 'Энэ хуудсыг орчуулах',
  removeTranslation: 'Орчуулгыг арилгах',
  cannotTranslate: 'Энэ хуудсыг орчуулах боломжгүй (жишээ нь chrome:// хуудас).',
  shortcut: 'Товчлол',
  shortcutNotSet: 'Тохируулаагүй',
  shortcutChange: 'Өөрчлөх',
  status: (translated, pending) =>
    pending > 0
      ? `Орчуулсан: ${translated} · орчуулж байна: ${pending}`
      : `Орчуулсан: ${translated}`,
  toastStarted: 'Орчуулж байна… (дахин ажиллуулбал арилна)',
  toastRemoved: 'Орчуулгыг арилгалаа',
  toastFailed: (msg) => `Орчуулга амжилтгүй: ${msg}`,
  menuTitle: 'Монгол руу орчуулах: "%s"',
  bubble: {
    title: 'Монгол орчуулга',
    loading: 'Орчуулж байна…',
    copy: 'Хуулах',
    copied: 'Хуулсан',
    close: 'Хаах',
  },
  errors: {
    NETWORK: 'Сервертэй холбогдож чадсангүй. Интернэтээ шалгана уу.',
    RATE_LIMITED: 'Хэт олон хүсэлт илгээлээ. Түр хүлээгээд дахин оролдоно уу.',
    UPSTREAM_BUSY: 'Орчуулгын үйлчилгээ завгүй байна. Түр хүлээнэ үү.',
    UPSTREAM_ERROR: 'Орчуулгын үйлчилгээнд алдаа гарлаа.',
    BAD_REQUEST: 'Хүсэлт буруу байна.',
    BAD_RESPONSE: 'Серверээс буруу хариу ирлээ.',
    server: (status) => `Серверийн алдаа (${status}).`,
    unknown: 'Тодорхойгүй алдаа.',
  },
};

const MESSAGES: Record<Lang, Messages> = { en, mn };

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'mn';
}

/** All texts for one language. Unknown values fall back to English. */
export function t(lang: Lang): Messages {
  return MESSAGES[lang] ?? en;
}

type ErrorCode = Exclude<keyof Messages['errors'], 'server' | 'unknown'>;

/** A message for the user, in their language, for any error. */
export function errorText(lang: Lang, err: unknown): string {
  const m = t(lang).errors;
  if (err instanceof ApiError) {
    if (err.code in m && err.code !== 'server' && err.code !== 'unknown') {
      return m[err.code as ErrorCode];
    }
    return err.status ? m.server(err.status) : m.unknown;
  }
  return err instanceof Error && err.message ? err.message : m.unknown;
}
