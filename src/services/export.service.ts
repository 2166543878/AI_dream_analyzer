// 梦境导出服务
import type { Dream } from '../types/dream';

class ExportService {
  // 导出为 Markdown 格式
  exportToMarkdown(dreams: Dream[]): string {
    let markdown = '# 梦境日记\n\n';
    markdown += `导出时间：${new Date().toLocaleString('zh-CN')}\n\n`;
    markdown += `共 ${dreams.length} 条梦境记录\n\n`;
    markdown += '---\n\n';

    dreams.forEach((dream, index) => {
      markdown += `## ${index + 1}. ${this.formatDate(dream.date)}\n\n`;

      // 基本信息
      markdown += `**清晰度：** ${'⭐'.repeat(dream.clarity)}\n\n`;
      markdown += `**情绪：** ${dream.emotions.join('、')}\n\n`;

      if (dream.themes && dream.themes.length > 0) {
        markdown += `**主题：** ${dream.themes.join('、')}\n\n`;
      }

      if (dream.isRecurring) {
        markdown += `**类型：** 重复梦境\n\n`;
      }

      // 梦境内容
      markdown += `### 梦境内容\n\n`;
      markdown += `${dream.content}\n\n`;

      // 分析
      if (dream.analysis) {
        markdown += `### AI 分析\n\n`;
        markdown += `**象征意义：**\n${dream.analysis.symbolism}\n\n`;
        markdown += `**情感分析：**\n${dream.analysis.emotionalAnalysis}\n\n`;
        markdown += `**梦境故事：**\n${dream.analysis.story}\n\n`;
        markdown += `**梦境诗歌：**\n\`\`\`\n${dream.analysis.poem}\n\`\`\`\n\n`;
      }

      // 现实关联
      if (dream.realityConnection) {
        markdown += `### 现实关联\n\n`;
        markdown += `**是否成真：** ${dream.realityConnection.didComeTrue ? '是' : '否'}\n\n`;
        markdown += `**关联描述：**\n${dream.realityConnection.description}\n\n`;
        markdown += `**记录时间：** ${this.formatDate(dream.realityConnection.connectedAt)}\n\n`;
      }

      markdown += '---\n\n';
    });

    return markdown;
  }

  // 下载 Markdown 文件
  downloadMarkdown(dreams: Dream[], filename: string = 'dream-journal.md'): void {
    const markdown = this.exportToMarkdown(dreams);
    this.downloadFile(markdown, filename, 'text/markdown');
  }

  // 导出为简单的文本格式（用于 PDF 生成）
  exportToText(dreams: Dream[]): string {
    let text = '梦境日记\n\n';
    text += `导出时间：${new Date().toLocaleString('zh-CN')}\n`;
    text += `共 ${dreams.length} 条梦境记录\n\n`;
    text += '='.repeat(50) + '\n\n';

    dreams.forEach((dream, index) => {
      text += `${index + 1}. ${this.formatDate(dream.date)}\n\n`;
      text += `清晰度：${'★'.repeat(dream.clarity)}${'☆'.repeat(5 - dream.clarity)}\n`;
      text += `情绪：${dream.emotions.join('、')}\n`;

      if (dream.themes && dream.themes.length > 0) {
        text += `主题：${dream.themes.join('、')}\n`;
      }

      if (dream.isRecurring) {
        text += `类型：重复梦境\n`;
      }

      text += `\n梦境内容：\n${dream.content}\n\n`;

      if (dream.analysis) {
        text += `AI 分析：\n`;
        text += `象征意义：${dream.analysis.symbolism}\n\n`;
        text += `情感分析：${dream.analysis.emotionalAnalysis}\n\n`;
      }

      if (dream.realityConnection) {
        text += `现实关联：\n`;
        text += `是否成真：${dream.realityConnection.didComeTrue ? '是' : '否'}\n`;
        text += `描述：${dream.realityConnection.description}\n\n`;
      }

      text += '-'.repeat(50) + '\n\n';
    });

    return text;
  }

  // 下载文本文件（简单的 PDF 替代方案）
  downloadText(dreams: Dream[], filename: string = 'dream-journal.txt'): void {
    const text = this.exportToText(dreams);
    this.downloadFile(text, filename, 'text/plain');
  }

  // 通用文件下载方法
  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // 格式化日期
  private formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
  }
}

export const exportService = new ExportService();
