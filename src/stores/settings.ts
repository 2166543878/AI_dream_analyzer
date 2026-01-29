// Pinia Store - 应用设置
import { defineStore } from 'pinia';
import type { AppSettings } from '../types/dream';
import { storageService } from '../services/storage.service';
import { aiService } from '../services/ai.service';

interface SettingsState {
  settings: AppSettings | null;
  isLoading: boolean;
}

export const useSettingsStore = defineStore('settings', {
  state: (): SettingsState => ({
    settings: null,
    isLoading: false
  }),

  getters: {
    hasApiKey: (state) => {
      // 检查本地存储的密钥或环境变量中的密钥
      return !!state.settings?.apiKey || aiService.hasApiKey();
    },
    theme: (state) => state.settings?.theme || 'light',
    currentApiKey: (state) => {
      // 优先使用本地存储的密钥，否则使用环境变量
      return state.settings?.apiKey || aiService.getApiKey();
    }
  },

  actions: {
    // 加载设置
    async loadSettings() {
      this.isLoading = true;
      try {
        this.settings = await storageService.getSettings();
        // 如果本地有保存的密钥，使用本地的；否则使用环境变量的
        if (this.settings?.apiKey) {
          aiService.setApiKey(this.settings.apiKey);
        }
        // 如果环境变量中有密钥但本地没有，也算有效
      } finally {
        this.isLoading = false;
      }
    },

    // 保存 API 密钥
    async saveApiKey(apiKey: string) {
      const settings: AppSettings = {
        ...this.settings,
        apiKey,
        theme: this.settings?.theme || 'light'
      };

      await storageService.saveSettings(settings);
      this.settings = settings;
      aiService.setApiKey(apiKey);
    },

    // 切换主题
    async toggleTheme() {
      const newTheme = this.settings?.theme === 'light' ? 'dark' : 'light';
      const settings: AppSettings = {
        ...this.settings,
        apiKey: this.settings?.apiKey || '',
        theme: newTheme
      };

      await storageService.saveSettings(settings);
      this.settings = settings;
    }
  }
});
