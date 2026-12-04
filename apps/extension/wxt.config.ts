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
    action: {
      default_icon: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        128: 'icon/128.png',
      },
    },
    commands: {
      'toggle-translate': {
        // Option+Shift+M on Mac. Free in Chrome on Windows, Mac and Linux.
        suggested_key: { default: 'Alt+Shift+M', mac: 'Alt+Shift+M' },
        description: 'Translate this page / remove translation',
      },
    },
  },
});
