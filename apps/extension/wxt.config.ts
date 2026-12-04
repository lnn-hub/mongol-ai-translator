import { defineConfig } from 'wxt';

// Translation server URL. Set WXT_API_URL in .env for production builds.
const apiUrl = process.env.WXT_API_URL ?? 'http://localhost:8787';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Mongol AI Translator',
    description: 'AI translation to Mongolian, shown under each paragraph.',
    permissions: ['storage', 'activeTab', 'scripting', 'contextMenus'],
    host_permissions: [`${new URL(apiUrl).origin}/*`],
    commands: {
      'toggle-translate': {
        suggested_key: { default: 'Alt+T' },
        description: 'Translate this page / remove translation',
      },
    },
  },
});
