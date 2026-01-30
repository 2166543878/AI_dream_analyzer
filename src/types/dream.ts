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
  realityConnection?: RealityConnection;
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

// 现实关联
export interface RealityConnection {
  didComeTrue: boolean;
  description: string;
  connectedAt: Date;
}

// 梦境模式识别结果
export interface DreamPattern {
  patternType: string;
  description: string;
  triggerFactors: string[];
  affectedDreamIds: string[];
  frequency: number;
  insights: string;
}

// 梦境模式分析结果
export interface PatternAnalysisResult {
  patterns: DreamPattern[];
  overallInsights: string;
  analyzedAt: Date;
}

// 梦境元素类型
export type ElementType = 'person' | 'place' | 'object' | 'action';

// 梦境元素
export interface DreamElement {
  id: string;
  name: string;
  type: ElementType;
  frequency: number; // 出现频率
  dreamIds: string[]; // 关联的梦境ID列表
}

// 元素关系
export interface ElementRelation {
  source: string; // 元素ID
  target: string; // 元素ID
  weight: number; // 关系权重（共同出现次数）
  dreamIds: string[]; // 共同出现的梦境ID列表
}

// 梦境元素提取结果
export interface DreamElementsExtraction {
  people: string[];
  places: string[];
  objects: string[];
  actions: string[];
}

// 梦境主题统计
export interface ThemeStatistics {
  theme: string;
  count: number;
  percentage: number;
  dreamIds: string[];
}

// 常见梦境主题信息
export interface CommonTheme {
  name: string;
  description: string;
  psychologicalMeaning: string;
  frequency: 'very_common' | 'common' | 'uncommon';
}

// 主题提取结果
export interface ThemeExtractionResult {
  themes: string[];
}

// 共享梦境
export interface SharedDream {
  id: string;
  content: string;
  themes: string[];
  emotions: string[];
  date: Date;
  sharedAt: Date;
  anonymousId: string; // 匿名用户ID
}

// 梦境宇宙故事
export interface DreamUniverseStory {
  id: string;
  title: string;
  content: string;
  dreamIds: string[]; // 包含的梦境ID列表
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

// 常见梦境主题数据库
export const COMMON_DREAM_THEMES: CommonTheme[] = [
  {
    name: '飞行',
    description: '在梦中飞翔或漂浮',
    psychologicalMeaning: '通常代表自由、超越限制的渴望，或对生活的掌控感',
    frequency: 'very_common'
  },
  {
    name: '坠落',
    description: '从高处坠落的感觉',
    psychologicalMeaning: '可能反映失控感、焦虑或对失败的恐惧',
    frequency: 'very_common'
  },
  {
    name: '追逐',
    description: '被人或物追赶',
    psychologicalMeaning: '通常表示逃避某些问题、责任或情感',
    frequency: 'very_common'
  },
  {
    name: '考试',
    description: '参加考试或测试',
    psychologicalMeaning: '反映对评判的焦虑、准备不足的担忧或自我价值的质疑',
    frequency: 'very_common'
  },
  {
    name: '迷路',
    description: '在陌生地方迷失方向',
    psychologicalMeaning: '可能代表生活方向的困惑或缺乏目标感',
    frequency: 'common'
  },
  {
    name: '水',
    description: '与水相关的场景（海洋、河流、洪水等）',
    psychologicalMeaning: '通常象征情感、潜意识或生命力',
    frequency: 'very_common'
  },
  {
    name: '动物',
    description: '梦见各种动物',
    psychologicalMeaning: '可能代表本能、情感或性格的某些方面',
    frequency: 'common'
  },
  {
    name: '家人',
    description: '与家庭成员互动',
    psychologicalMeaning: '反映家庭关系、童年经历或归属感',
    frequency: 'very_common'
  },
  {
    name: '朋友',
    description: '与朋友相处的场景',
    psychologicalMeaning: '可能反映社交关系、支持系统或自我认同',
    frequency: 'common'
  },
  {
    name: '工作',
    description: '工作场景或职业相关',
    psychologicalMeaning: '通常反映职业压力、成就感或责任感',
    frequency: 'common'
  },
  {
    name: '学校',
    description: '回到学校或教室',
    psychologicalMeaning: '可能代表学习、成长或对过去的回忆',
    frequency: 'common'
  },
  {
    name: '旅行',
    description: '旅行或探索新地方',
    psychologicalMeaning: '象征人生旅程、变化或对新体验的渴望',
    frequency: 'common'
  },
  {
    name: '死亡',
    description: '与死亡相关的场景',
    psychologicalMeaning: '通常代表结束、转变或重生，而非字面意义',
    frequency: 'common'
  },
  {
    name: '裸体',
    description: '在公共场合裸体或衣着不当',
    psychologicalMeaning: '可能反映脆弱感、暴露感或对他人评判的担忧',
    frequency: 'common'
  },
  {
    name: '牙齿脱落',
    description: '牙齿松动或脱落',
    psychologicalMeaning: '可能象征失去控制、衰老焦虑或沟通困难',
    frequency: 'common'
  }
];
