// 梦境数据类型定义

export interface Dream {
  id: string;
  content: string;
  date: Date;
  emotions: string[];
  clarity: number; // 1-5
  isRecurring: boolean;
  themes: string[];
  analysis?: DreamAnalysis;
  image?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DreamAnalysis {
  symbolism: string;
  emotionalAnalysis: string;
  story: string;
  poem: string;
  generatedAt: Date;
}

export interface AppSettings {
  apiKey: string;
  masterPassword?: string;
  theme: 'light' | 'dark';
}

// 情绪选项
export const EMOTION_OPTIONS = [
  '愉快', '恐怖', '奇幻', '混乱', '悲伤', '紧张', '平静', '兴奋', '困惑', '焦虑'
];

// 主题标签选项
export const THEME_OPTIONS = [
  '飞行', '坠落', '考试', '追逐', '迷路', '水', '动物', '家人', '朋友', '工作', '学校', '旅行'
];

// 艺术风格选项
export const ART_STYLE_OPTIONS = [
  { label: '超现实', value: 'surreal' },
  { label: '水彩', value: 'watercolor' },
  { label: '素描', value: 'sketch' },
  { label: '数字艺术', value: 'digital' },
  { label: '油画', value: 'oil-painting' },
  { label: '抽象', value: 'abstract' }
];
