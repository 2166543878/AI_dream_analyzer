// AI 服务 - 集成硅基流动平台
import axios from 'axios';
import type { DreamAnalysis, DreamElementsExtraction } from '../types/dream';

class AIService {
  private baseURL: string;
  private apiKey: string = '';
  private chatModel: string;
  private imageModel: string;

  constructor() {
    // 从环境变量读取配置
    this.baseURL = import.meta.env.VITE_API_BASE_URL || 'https://api.siliconflow.cn/v1';
    this.chatModel = import.meta.env.VITE_CHAT_MODEL || 'Qwen/Qwen2.5-7B-Instruct';
    this.imageModel = import.meta.env.VITE_IMAGE_MODEL || 'stabilityai/stable-diffusion-3-5-large';

    const envApiKey = import.meta.env.VITE_SILICONFLOW_API_KEY;
    if (envApiKey) {
      this.apiKey = envApiKey;
    }
  }

  setApiKey(key: string) {
    this.apiKey = key;
  }

  getApiKey(): string {
    return this.apiKey;
  }

  hasApiKey(): boolean {
    return !!this.apiKey;
  }

  // 梦境解析
  async analyzeDream(content: string): Promise<DreamAnalysis> {
    if (!this.apiKey) {
      throw new Error('请先配置 API 密钥');
    }

    const prompt = `你是一位专业的梦境解析师，精通心理学和神秘学。请从以下维度解析这个梦境。

梦境内容：${content}

请严格按照以下 JSON 格式返回解析结果，不要添加任何其他文字或标记：
{
  "symbolism": "这里写象征意义解读，分析梦境中的关键元素及其象征意义，结合心理学和神秘学角度，200-300字",
  "emotionalAnalysis": "这里写情绪分析，识别梦境中的主要情绪基调，分析潜在的心理压力或情感状态，提供情绪健康建议，200-300字",
  "story": "这里写创意故事，将梦境改编成一个300-500字的短篇故事，保持梦境的核心元素和氛围",
  "poem": "这里写创意诗歌，根据梦境主题创作一首2-4节的诗歌，捕捉梦境的意境和情感"
}

重要：只返回 JSON 对象，不要包含任何解释性文字或 markdown 标记。`;

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.chatModel,
          messages: [
            {
              role: 'system',
              content: '你是一位专业的梦境解析师，擅长从心理学和神秘学角度解读梦境。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data.choices[0].message.content;

      // 尝试解析 JSON 响应
      try {
        // 移除可能的 markdown 代码块标记
        let cleanResult = result.replace(/```json\s*/g, '').replace(/```\s*/g, '');

        // 尝试提取 JSON 对象
        const jsonMatch = cleanResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);

          // 验证必需的字段
          if (parsed.symbolism && parsed.emotionalAnalysis && parsed.story && parsed.poem) {
            return {
              symbolism: parsed.symbolism,
              emotionalAnalysis: parsed.emotionalAnalysis,
              story: parsed.story,
              poem: parsed.poem,
              generatedAt: new Date()
            };
          }
        }
      } catch (e) {
        console.warn('无法解析 JSON 响应，使用文本分割', e);
      }

      // 备用方案：文本分割
      return this.parseTextResponse(result);
    } catch (error: any) {
      console.error('AI 解析失败:', error);
      throw new Error(error.response?.data?.error?.message || '梦境解析失败，请检查 API 密钥或网络连接');
    }
  }

  // 解析文本响应（备用方案）
  private parseTextResponse(text: string): DreamAnalysis {
    // 尝试多种分割方式
    const symbolism = this.extractSection(text, ['象征意义', '象征', 'symbolism'])
      || this.extractByPattern(text, /象征[^：:]*[：:]\s*([^{}\n]+(?:\n(?!\n)[^{}\n]+)*)/i)
      || '暂无解析';

    const emotionalAnalysis = this.extractSection(text, ['情绪分析', '情绪', 'emotional', 'emotionalAnalysis'])
      || this.extractByPattern(text, /情绪[^：:]*[：:]\s*([^{}\n]+(?:\n(?!\n)[^{}\n]+)*)/i)
      || '暂无分析';

    const story = this.extractSection(text, ['创意故事', '故事', 'story'])
      || this.extractByPattern(text, /故事[^：:]*[：:]\s*([^{}\n]+(?:\n(?!\n)[^{}\n]+)*)/i)
      || '暂无故事';

    const poem = this.extractSection(text, ['创意诗歌', '诗歌', '诗', 'poem'])
      || this.extractByPattern(text, /诗[^：:]*[：:]\s*([^{}\n]+(?:\n(?!\n)[^{}\n]+)*)/i)
      || '暂无诗歌';

    return {
      symbolism,
      emotionalAnalysis,
      story,
      poem,
      generatedAt: new Date()
    };
  }

  private extractSection(text: string, keywords: string[]): string {
    for (const keyword of keywords) {
      const regex = new RegExp(`${keyword}[^：:]*[：:]\\s*([\\s\\S]*?)(?=\\n\\n|$)`, 'i');
      const match = text.match(regex);
      if (match && match[1].trim()) {
        return match[1].trim();
      }
    }
    return '';
  }

  private extractByPattern(text: string, pattern: RegExp): string {
    const match = text.match(pattern);
    return match && match[1] ? match[1].trim() : '';
  }

  // 生成梦境图像
  async generateImage(prompt: string, style: string = 'surreal'): Promise<string> {
    if (!this.apiKey) {
      throw new Error('请先配置 API 密钥');
    }

    const stylePrompts: Record<string, string> = {
      surreal: '超现实主义风格，梦幻般的场景',
      watercolor: '水彩画风格，柔和的色彩',
      sketch: '素描风格，黑白线条',
      digital: '数字艺术风格，现代感',
      'oil-painting': '油画风格，厚重的笔触',
      abstract: '抽象艺术风格，色彩与形状的表达'
    };

    const fullPrompt = `${prompt}, ${stylePrompts[style] || stylePrompts.surreal}`;

    try {
      const response = await axios.post(
        `${this.baseURL}/images/generations`,
        {
          model: this.imageModel,
          prompt: fullPrompt,
          image_size: '1024x1024',
          num_inference_steps: 20
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000 // 60秒超时
        }
      );

      return response.data.images[0].url;
    } catch (error: any) {
      console.error('图像生成失败:', error);
      throw new Error(error.response?.data?.error?.message || '图像生成失败，请稍后重试');
    }
  }

  // 提取梦境关键词（用于图像生成）
  extractKeywords(content: string): string {
    // 简单的关键词提取逻辑
    const keywords = content
      .split(/[，。！？、\s]+/)
      .filter(word => word.length > 1)
      .slice(0, 10)
      .join(', ');

    return keywords || content.substring(0, 100);
  }

  // 提取梦境元素（人物、地点、物品、动作）
  async extractElements(content: string): Promise<DreamElementsExtraction> {
    if (!this.apiKey) {
      throw new Error('请先配置 API 密钥');
    }

    const prompt = `请从以下梦境内容中提取关键元素，分为四类：人物、地点、物品、动作。

梦境内容：${content}

请严格按照��下 JSON 格式返回，不要添加任何其他文字或标记：
{
  "people": ["人物1", "人物2"],
  "places": ["地点1", "地点2"],
  "objects": ["物品1", "物品2"],
  "actions": ["动作1", "动作2"]
}

提取规则：
1. 人物：包括具体的人名、角色（如"妈妈"、"老师"、"陌生人"）
2. 地点：包括具体的场所（如"学校"、"家"、"森林"、"海边"）
3. 物品：包括重要的物体（如"钥匙"、"书"、"车"、"门"）
4. 动作：包括关键的动作或行为（如"飞行"、"追逐"、"寻找"、"逃跑"）

每个类别提取3-8个最重要的元素，如果某类元素不存在���返回空数组。
重要：只返回 JSON 对象，不要包含任何解释性文字或 markdown 标记。`;

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.chatModel,
          messages: [
            {
              role: 'system',
              content: '你是一位专业的文本分析师，擅长从文本中提取关键信息。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 500
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data.choices[0].message.content;

      try {
        // 移除可能的 markdown 代码块标记
        let cleanResult = result.replace(/```json\s*/g, '').replace(/```\s*/g, '');

        // 尝试提取 JSON 对象
        const jsonMatch = cleanResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);

          return {
            people: Array.isArray(parsed.people) ? parsed.people : [],
            places: Array.isArray(parsed.places) ? parsed.places : [],
            objects: Array.isArray(parsed.objects) ? parsed.objects : [],
            actions: Array.isArray(parsed.actions) ? parsed.actions : []
          };
        }
      } catch (e) {
        console.warn('无法解析元素提取结果', e);
      }

      // 备用方案：返回空结果
      return {
        people: [],
        places: [],
        objects: [],
        actions: []
      };
    } catch (error: any) {
      console.error('元素提取失败:', error);
      throw new Error(error.response?.data?.error?.message || '元素提取失败，请检查 API 密钥或网络连接');
    }
  }

  // 提取梦境主题
  async extractThemes(content: string): Promise<string[]> {
    if (!this.apiKey) {
      throw new Error('请先配置 API 密钥');
    }

    const prompt = `请从以下梦境内容中识别主要主题。从这些常见梦境主题中选择最匹配的（可以多选）：
飞行、坠落、追逐、考试、迷路、水、动物、家人、朋友、工作、学校、旅行、死亡、裸体、牙齿脱落

如果梦境包含其他重要主题，也可以添加（但优先使用上述列表中的主题）。

梦境内容：${content}

请严格按照以下 JSON 格式返回，不要添加任何其他文字或标记：
{
  "themes": ["主题1", "主题2", "主题3"]
}

提取规则：
1. 选择3-5个最相关的主题
2. 优先使用常见主题列表中的主题
3. 主题应该是简短的词语或短语
4. 如果梦境有独特主题，可以添加新主题

重要：只返回 JSON 对象，不要包含任何解释性文字或 markdown 标记。`;

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.chatModel,
          messages: [
            {
              role: 'system',
              content: '你是一位专业的梦境分析师，擅长识别梦境中的主题和模式。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 300
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data.choices[0].message.content;

      try {
        // 移除可能的 markdown 代码块标记
        let cleanResult = result.replace(/```json\s*/g, '').replace(/```\s*/g, '');

        // 尝试提取 JSON 对象
        const jsonMatch = cleanResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);

          if (Array.isArray(parsed.themes)) {
            return parsed.themes.filter((theme: any) => typeof theme === 'string' && theme.length > 0);
          }
        }
      } catch (e) {
        console.warn('无法解析主题提取结果', e);
      }

      // 备用方案：返回空数组
      return [];
    } catch (error: any) {
      console.error('主题提取失败:', error);
      throw new Error(error.response?.data?.error?.message || '主题提取失败，请检查 API 密钥或网络连接');
    }
  }

  // 生成梦境宇宙故事 - 将多个梦境连接成一个连贯的故事
  async generateDreamUniverseStory(dreams: Array<{ content: string; themes: string[]; emotions: string[] }>): Promise<{ title: string; content: string }> {
    if (!this.apiKey) {
      throw new Error('请先配置 API 密钥');
    }

    if (dreams.length === 0) {
      throw new Error('至少需要一个梦境来生成故事');
    }

    // 构建梦境摘要
    const dreamSummaries = dreams.map((dream, index) => {
      const themesStr = dream.themes.length > 0 ? `主题：${dream.themes.join('、')}` : '';
      const emotionsStr = dream.emotions.length > 0 ? `情绪：${dream.emotions.join('、')}` : '';
      return `梦境${index + 1}：
${dream.content.substring(0, 200)}${dream.content.length > 200 ? '...' : ''}
${themesStr}
${emotionsStr}`;
    }).join('\n\n');

    const prompt = `你是一位富有创造力的作家，擅长将不同的梦境片段编织成一个连贯、引人入胜的故事。

以下是来自不同人的${dreams.length}个梦境片段：

${dreamSummaries}

请将这些梦境片段创造性地连接成一个完整的"梦境宇宙"故事。要求：

1. 创造一个引人入胜的故事标题
2. 将所有梦境的元素巧妙地融入故事中
3. 保持故事的连贯性和逻辑性（在梦境的超现实逻辑下）
4. 故事长度约500-800字
5. 风格可以是奇幻、超现实或科幻
6. 让故事充满想象力和诗意

请严格按照以下 JSON 格式返回：
{
  "title": "故事标题",
  "content": "完整的故事内容"
}

重要：只返回 JSON 对象，不要包含任何解释性文字或 markdown 标记。`;

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.chatModel,
          messages: [
            {
              role: 'system',
              content: '你是一位富有创造力的作家和梦境分析师，擅长将不同的梦境编织成引人入胜的故事。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8,
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data.choices[0].message.content;

      try {
        let cleanResult = result.replace(/```json\s*/g, '').replace(/```\s*/g, '');
        const jsonMatch = cleanResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.title && parsed.content) {
            return { title: parsed.title, content: parsed.content };
          }
        }
      } catch (e) {
        console.warn('无法解析梦境宇宙故事结果', e);
      }

      return {
        title: '梦境交织',
        content: '在这个奇妙的梦境宇宙中，不同的梦境片段交织在一起，形成了一个独特的故事...'
      };
    } catch (error: any) {
      console.error('梦境宇宙故事生成失败:', error);
      throw new Error(error.response?.data?.error?.message || '梦境宇宙故事生成失败');
    }
  }

  // 梦境模式识别
  async recognizePatterns(dreams: Array<{ content: string; themes: string[]; emotions: string[]; date: Date }>): Promise<{ patterns: Array<{ patternType: string; description: string; triggerFactors: string[]; frequency: number; insights: string }>; overallInsights: string }> {
    if (!this.apiKey) {
      throw new Error('请先配置 API 密钥');
    }

    // 准备梦境数据摘要
    const dreamsSummary = dreams.map((d, i) => ({
      index: i + 1,
      date: new Date(d.date).toLocaleDateString('zh-CN'),
      themes: d.themes.join('、'),
      emotions: d.emotions.join('、'),
      contentPreview: d.content.substring(0, 100)
    }));

    const prompt = `你是一位专业的梦境分析师和心理学家。请分析以下梦境记录，识别其中的模式和规律。

梦境记录（共 ${dreams.length} 条）：
${JSON.stringify(dreamsSummary, null, 2)}

请识别以下类型的模式：
1. 重复出现的主题或场景
2. 特定情绪引发的梦境类型
3. 时间相关的模式（如特定时期的梦境特征）
4. 压力源或生活事件相关的梦境模式

请严格按照以下 JSON 格式返回分析结果，不要添加任何其他文字或标记：
{
  "patterns": [
    {
      "patternType": "模式类型（如：重复主题、情绪触发、压力相关等）",
      "description": "模式的详细描述，100-200字",
      "triggerFactors": ["触发因素1", "触发因素2"],
      "frequency": 出现频率（1-10的数字）,
      "insights": "心理学洞察和建议，150-250字"
    }
  ],
  "overallInsights": "整体分析和建议，总结所有模式的关联性和心理意义，300-400字"
}

重要：只返回 JSON 对象，不要包含任何解释性文字或 markdown 标记。`;

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.chatModel,
          messages: [
            {
              role: 'system',
              content: '你是一位专业的梦境分析师和心理学家，擅长识别梦境中的模式和规律。'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const result = response.data.choices[0].message.content;

      try {
        let cleanResult = result.replace(/```json\s*/g, '').replace(/```\s*/g, '');
        const jsonMatch = cleanResult.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.patterns && parsed.overallInsights) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('无法解析模式识别结果', e);
      }

      return {
        patterns: [],
        overallInsights: '暂时无法识别明显的梦境模式，建议继续记录更多梦境以便进行更深入的分析。'
      };
    } catch (error: any) {
      console.error('梦境模式识别失败:', error);
      throw new Error(error.response?.data?.error?.message || '梦境模式识别失败');
    }
  }
}

export const aiService = new AIService();
