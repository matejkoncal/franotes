import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Franotes',
    description: 'Per-page notes that sync across your devices',
    permissions: [
      'storage',
      'activeTab',
      'tabs',
      'contextMenus',
      'scripting',
    ],
    action: {
      default_title: 'Franotes',
    },
  },
});
