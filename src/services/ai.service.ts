// AI 服务 - 集成硅基流动平台
import axios from 'axios';
import type { DreamAnalysis } from '../types/dream';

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
}

export const aiService = new AIService();
