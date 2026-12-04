# Mongol AI Translator

Chrome extension that translates web pages into Mongolian with AI (Gemini).
The translation is shown under each paragraph, so you can read both languages.

## Project structure

```
apps/
  extension/   Chrome extension (WXT + React + TypeScript, Manifest V3)
  server/      Translation API (Node.js + Express + TypeScript)
packages/
  shared/      Code used by both: API types, limits, AI prompts
```

How it works:

1. The user clicks "Translate" in the popup, or presses `Alt+Shift+M` (`Option+Shift+M` on Mac).
   Selected text can also be translated from the right-click menu.
2. The content script finds readable text blocks (paragraphs, headings, list items)
   and skips menus, headers, footers and code.
3. Only blocks the user can see are sent (IntersectionObserver), in small batches.
4. The server checks its cache, sends only new texts to Gemini, and returns the translations.

## Requirements

- Node.js 22 or newer
- A Gemini API key: https://aistudio.google.com/apikey

## Setup

```bash
npm install
cp apps/server/.env.example apps/server/.env   # then add GEMINI_API_KEY
```

## Run in development

Run in two terminals:

```bash
npm run dev:server   # API on http://localhost:8787
npm run dev:ext      # opens Chrome with the extension loaded
```

To load the extension by hand: `npm run build`, then open `chrome://extensions`,
turn on "Developer mode", click "Load unpacked" and choose `apps/extension/.output/chrome-mv3`.

## Scripts

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm test`          | Run all tests (Vitest)             |
| `npm run typecheck` | Check TypeScript in all packages   |
| `npm run lint`      | Run ESLint                         |
| `npm run format`    | Format code with Prettier          |
| `npm run build`     | Build the server and the extension |

## API

`POST /v1/translate`

```json
{ "texts": ["Hello world"], "domain": "general" }
```

Answer:

```json
{ "translations": ["Сайн байна уу, дэлхий"] }
```

`domain` is one of `general`, `it`, `formal`. Limits: 50 texts, 5,000 characters per text,
20,000 characters in total. Errors look like `{ "error": { "code": "...", "message": "..." } }`.

## Production build of the extension

Set the server URL before you build:

```bash
WXT_API_URL=https://api.example.com npm run zip -w @mnt/extension
```
