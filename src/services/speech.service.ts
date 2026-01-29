// 语音识别服务
declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

class SpeechService {
  private recognition: any = null;
  private isRecording = false;

  // 检查浏览器是否支持语音识别
  isSupported(): boolean {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  }

  // 开始录音
  startRecording(
    onResult: (text: string, isFinal: boolean) => void,
    onError?: (error: string) => void
  ): void {
    if (!this.isSupported()) {
      onError?.('您的浏览器不支持语音识别功能');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'zh-CN';

    this.recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        onResult(finalTranscript, true);
      } else if (interimTranscript) {
        onResult(interimTranscript, false);
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error('语音识别错误:', event.error);
      this.isRecording = false;

      const errorMessages: Record<string, string> = {
        'no-speech': '未检测到语音，请重试',
        'audio-capture': '无法访问麦克风',
        'not-allowed': '麦克风权限被拒绝',
        'network': '网络错误',
        'aborted': '录音已中止'
      };

      onError?.(errorMessages[event.error] || '语音识别失败');
    };

    this.recognition.onend = () => {
      this.isRecording = false;
    };

    this.recognition.start();
    this.isRecording = true;
  }

  // 停止录音
  stopRecording(): void {
    if (this.recognition && this.isRecording) {
      this.recognition.stop();
      this.isRecording = false;
    }
  }

  // 获取录音状态
  getRecordingStatus(): boolean {
    return this.isRecording;
  }
}

export const speechService = new SpeechService();
