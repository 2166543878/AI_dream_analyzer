// 本地存储服务
import localforage from 'localforage';
import type { Dream, AppSettings, SharedDream, DreamUniverseStory } from '../types/dream';
import { encryptData, decryptData } from '../utils/encryption';

class StorageService {
  private db: LocalForage;
  private masterPassword: string | null = null;

  constructor() {
    this.db = localforage.createInstance({
      name: 'dream-analyzer',
      storeName: 'dreams'
    });
  }

  // 设置主密码
  setMasterPassword(password: string) {
    this.masterPassword = password;
  }

  // 检查是否已设置主密码
  async hasMasterPassword(): Promise<boolean> {
    const settings = await this.getSettings();
    return !!settings?.masterPassword;
  }

  // 验证主密码
  async verifyMasterPassword(password: string): Promise<boolean> {
    try {
      const testData = await this.db.getItem<string>('password_test');
      if (!testData) {
        // 首次设置密码
        const encrypted = await encryptData('test', password);
        await this.db.setItem('password_test', encrypted);
        this.masterPassword = password;
        return true;
      }

      // 验证密码
      await decryptData(testData, password);
      this.masterPassword = password;
      return true;
    } catch (error) {
      return false;
    }
  }

  // 保存梦境
  async saveDream(dream: Dream): Promise<void> {
    if (!this.masterPassword) {
      throw new Error('未设置主密码');
    }

    const dreamData = JSON.stringify(dream);
    const encrypted = await encryptData(dreamData, this.masterPassword);
    await this.db.setItem(`dream_${dream.id}`, encrypted);
  }

  // 获取梦境
  async getDream(id: string): Promise<Dream | null> {
    if (!this.masterPassword) {
      throw new Error('未设置主密码');
    }

    const encrypted = await this.db.getItem<string>(`dream_${id}`);
    if (!encrypted) return null;

    const decrypted = await decryptData(encrypted, this.masterPassword);
    const dream = JSON.parse(decrypted);

    // 转换日期字符串为 Date 对象
    dream.date = new Date(dream.date);
    dream.createdAt = new Date(dream.createdAt);
    dream.updatedAt = new Date(dream.updatedAt);
    if (dream.analysis) {
      dream.analysis.generatedAt = new Date(dream.analysis.generatedAt);
    }

    return dream;
  }

  // 获取所有梦境
  async getAllDreams(): Promise<Dream[]> {
    if (!this.masterPassword) {
      throw new Error('未设置主密码');
    }

    const keys = await this.db.keys();
    const dreamKeys = keys.filter(key => key.startsWith('dream_'));

    const dreams: Dream[] = [];
    for (const key of dreamKeys) {
      const id = key.replace('dream_', '');
      const dream = await this.getDream(id);
      if (dream) dreams.push(dream);
    }

    // 按日期倒序排序
    return dreams.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  // 删除梦境
  async deleteDream(id: string): Promise<void> {
    await this.db.removeItem(`dream_${id}`);
  }

  // 保存设置
  async saveSettings(settings: AppSettings): Promise<void> {
    await this.db.setItem('settings', settings);
  }

  // 获取设置
  async getSettings(): Promise<AppSettings | null> {
    return await this.db.getItem<AppSettings>('settings');
  }

  // === 共享梦境相关方法 ===

  // 保存共享梦境（不加密，因为是公开的）
  async saveSharedDream(sharedDream: SharedDream): Promise<void> {
    await this.db.setItem(`shared_dream_${sharedDream.id}`, sharedDream);
  }

  // 获取所有共享梦境
  async getAllSharedDreams(): Promise<SharedDream[]> {
    const keys = await this.db.keys();
    const sharedDreamKeys = keys.filter(key => key.startsWith('shared_dream_'));

    const sharedDreams: SharedDream[] = [];
    for (const key of sharedDreamKeys) {
      const dream = await this.db.getItem<SharedDream>(key);
      if (dream) {
        // 转换日期字符串为 Date 对象
        dream.date = new Date(dream.date);
        dream.sharedAt = new Date(dream.sharedAt);
        sharedDreams.push(dream);
      }
    }

    // 按分享时间倒序排序
    return sharedDreams.sort((a, b) => b.sharedAt.getTime() - a.sharedAt.getTime());
  }

  // 删除共享梦境
  async deleteSharedDream(id: string): Promise<void> {
    await this.db.removeItem(`shared_dream_${id}`);
  }

  // 保存梦境宇宙故事
  async saveDreamUniverseStory(story: DreamUniverseStory): Promise<void> {
    await this.db.setItem(`universe_story_${story.id}`, story);
  }

  // 获取所有梦境宇宙故事
  async getAllDreamUniverseStories(): Promise<DreamUniverseStory[]> {
    const keys = await this.db.keys();
    const storyKeys = keys.filter(key => key.startsWith('universe_story_'));

    const stories: DreamUniverseStory[] = [];
    for (const key of storyKeys) {
      const story = await this.db.getItem<DreamUniverseStory>(key);
      if (story) {
        // 转换日期字符串为 Date 对象
        story.generatedAt = new Date(story.generatedAt);
        stories.push(story);
      }
    }

    // 按生成时间倒序排序
    return stories.sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime());
  }

  // 删除梦境宇宙故事
  async deleteDreamUniverseStory(id: string): Promise<void> {
    await this.db.removeItem(`universe_story_${id}`);
  }
}

export const storageService = new StorageService();
