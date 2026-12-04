import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Mongol AI Translator',
    description: 'AI translation to Mongolian, shown under each paragraph.',
    permissions: ['storage', 'activeTab', 'scripting'],
    host_permissions: ['https://generativelanguage.googleapis.com/*'],
    commands: {
      'toggle-translate': {
        suggested_key: { default: 'Alt+T' },
        description: 'Translate this page / remove translation',
      },
    },
  },
});
