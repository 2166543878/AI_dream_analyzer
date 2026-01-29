// Pinia Store - 梦境状态管理
import { defineStore } from 'pinia';
import type { Dream, DreamAnalysis } from '../types/dream';
import { storageService } from '../services/storage.service';
import { aiService } from '../services/ai.service';

interface DreamState {
  dreams: Dream[];
  currentDream: Dream | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

export const useDreamStore = defineStore('dream', {
  state: (): DreamState => ({
    dreams: [],
    currentDream: null,
    isLoading: false,
    error: null,
    isAuthenticated: false
  }),

  getters: {
    // 获取所有梦境（按日期倒序）
    allDreams: (state) => state.dreams,

    // 根据情绪筛选
    dreamsByEmotion: (state) => (emotion: string) => {
      return state.dreams.filter(dream => dream.emotions.includes(emotion));
    },

    // 根据清晰度筛选
    dreamsByClarity: (state) => (minClarity: number) => {
      return state.dreams.filter(dream => dream.clarity >= minClarity);
    },

    // 搜索梦境
    searchDreams: (state) => (keyword: string) => {
      const lowerKeyword = keyword.toLowerCase();
      return state.dreams.filter(dream =>
        dream.content.toLowerCase().includes(lowerKeyword) ||
        dream.themes.some(theme => theme.toLowerCase().includes(lowerKeyword))
      );
    },

    // 获取今日梦境
    todayDreams: (state) => {
      const today = new Date();
      return state.dreams.filter(dream => {
        const dreamDate = new Date(dream.date);
        return dreamDate.toDateString() === today.toDateString();
      });
    }
  },

  actions: {
    // 验证主密码
    async authenticate(password: string): Promise<boolean> {
      try {
        const isValid = await storageService.verifyMasterPassword(password);
        if (isValid) {
          this.isAuthenticated = true;
          await this.loadDreams();
        }
        return isValid;
      } catch (error: any) {
        this.error = error.message;
        return false;
      }
    },

    // 加载所有梦境
    async loadDreams() {
      this.isLoading = true;
      this.error = null;

      try {
        this.dreams = await storageService.getAllDreams();
      } catch (error: any) {
        this.error = error.message;
      } finally {
        this.isLoading = false;
      }
    },

    // 创建新梦境
    async createDream(dreamData: Partial<Dream>): Promise<Dream> {
      const dream: Dream = {
        id: Date.now().toString(),
        content: dreamData.content || '',
        date: dreamData.date || new Date(),
        emotions: dreamData.emotions || [],
        clarity: dreamData.clarity || 3,
        isRecurring: dreamData.isRecurring || false,
        themes: dreamData.themes || [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await storageService.saveDream(dream);
      this.dreams.unshift(dream);
      return dream;
    },

    // 更新梦境
    async updateDream(id: string, updates: Partial<Dream>) {
      const index = this.dreams.findIndex(d => d.id === id);
      if (index === -1) throw new Error('梦境不存在');

      const dream = { ...this.dreams[index], ...updates, updatedAt: new Date() };
      await storageService.saveDream(dream);
      this.dreams[index] = dream;

      if (this.currentDream?.id === id) {
        this.currentDream = dream;
      }
    },

    // 删除梦境
    async deleteDream(id: string) {
      await storageService.deleteDream(id);
      this.dreams = this.dreams.filter(d => d.id !== id);

      if (this.currentDream?.id === id) {
        this.currentDream = null;
      }
    },

    // 解析梦境
    async analyzeDream(id: string): Promise<DreamAnalysis> {
      const dream = this.dreams.find(d => d.id === id);
      if (!dream) throw new Error('梦境不存在');

      this.isLoading = true;
      this.error = null;

      try {
        const analysis = await aiService.analyzeDream(dream.content);
        await this.updateDream(id, { analysis });
        return analysis;
      } catch (error: any) {
        this.error = error.message;
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    // 生成梦境图像
    async generateDreamImage(id: string, style: string = 'surreal'): Promise<string> {
      const dream = this.dreams.find(d => d.id === id);
      if (!dream) throw new Error('梦境不存在');

      this.isLoading = true;
      this.error = null;

      try {
        const keywords = aiService.extractKeywords(dream.content);
        const imageUrl = await aiService.generateImage(keywords, style);
        await this.updateDream(id, { image: imageUrl });
        return imageUrl;
      } catch (error: any) {
        this.error = error.message;
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    // 设置当前梦境
    setCurrentDream(dream: Dream | null) {
      this.currentDream = dream;
    },

    // 清除错误
    clearError() {
      this.error = null;
    }
  }
});
