<template>
  <div class="record-container">
    <el-card class="record-card">
      <template #header>
        <div class="card-header">
          <h2>记录新梦境</h2>
        </div>
      </template>

      <el-form :model="form" label-width="100px">
        <!-- 梦境内容 -->
        <el-form-item label="梦境内容">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="8"
            placeholder="描述你的梦境..."
            @input="handleAutoSave"
          />
        </el-form-item>

        <!-- 语音输入按钮 -->
        <el-form-item label="语音输入">
          <el-button
            :type="isRecording ? 'danger' : 'primary'"
            @click="toggleRecording"
            :disabled="!speechSupported"
          >
            <el-icon><Microphone /></el-icon>
            {{ isRecording ? '停止录音' : '开始录音' }}
          </el-button>
          <span v-if="!speechSupported" style="margin-left: 10px; color: #999;">
            浏览器不支持语音识别
          </span>
        </el-form-item>

        <!-- 日期时间 -->
        <el-form-item label="梦境时间">
          <el-date-picker
            v-model="form.date"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>

        <!-- 情绪标签 -->
        <el-form-item label="情绪">
          <el-select
            v-model="form.emotions"
            multiple
            placeholder="选择情绪（最多3个）"
            style="width: 100%"
            :multiple-limit="3"
          >
            <el-option
              v-for="emotion in EMOTION_OPTIONS"
              :key="emotion"
              :label="emotion"
              :value="emotion"
            />
          </el-select>
        </el-form-item>

        <!-- 清晰度 -->
        <el-form-item label="清晰度">
          <el-rate v-model="form.clarity" show-score />
        </el-form-item>

        <!-- 重复梦境 -->
        <el-form-item label="重复梦境">
          <el-switch v-model="form.isRecurring" />
        </el-form-item>

        <!-- 主题标签 -->
        <el-form-item label="主题标签">
          <el-select
            v-model="form.themes"
            multiple
            placeholder="选择主题标签"
            style="width: 100%"
          >
            <el-option
              v-for="theme in THEME_OPTIONS"
              :key="theme"
              :label="theme"
              :value="theme"
            />
          </el-select>
        </el-form-item>

        <!-- 操作按钮 -->
        <el-form-item>
          <el-button type="primary" @click="saveDream" :loading="isSaving">
            保存梦境
          </el-button>
          <el-button @click="resetForm">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useDreamStore } from '../stores/dream';
import { speechService } from '../services/speech.service';
import { EMOTION_OPTIONS, THEME_OPTIONS } from '../types/dream';
import { ElMessage } from 'element-plus';
import { Microphone } from '@element-plus/icons-vue';

const router = useRouter();
const dreamStore = useDreamStore();

const form = ref({
  content: '',
  date: new Date(),
  emotions: [] as string[],
  clarity: 3,
  isRecurring: false,
  themes: [] as string[]
});

const isRecording = ref(false);
const isSaving = ref(false);
const speechSupported = ref(speechService.isSupported());
let autoSaveTimer: number | null = null;

const toggleRecording = () => {
  if (isRecording.value) {
    speechService.stopRecording();
    isRecording.value = false;
  } else {
    speechService.startRecording(
      (text: string, isFinal: boolean) => {
        if (isFinal) {
          form.value.content += text;
        }
      },
      (error: string) => {
        ElMessage.error(error);
        isRecording.value = false;
      }
    );
    isRecording.value = true;
  }
};

const handleAutoSave = () => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
  }
  autoSaveTimer = window.setTimeout(() => {
    // 自动保存到本地存储
    localStorage.setItem('draft_dream', JSON.stringify(form.value));
  }, 2000);
};

const saveDream = async () => {
  if (!form.value.content.trim()) {
    ElMessage.warning('请输入梦境内容');
    return;
  }

  isSaving.value = true;
  try {
    await dreamStore.createDream(form.value);
    ElMessage.success('梦境保存成功');
    localStorage.removeItem('draft_dream');
    router.push('/timeline');
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败');
  } finally {
    isSaving.value = false;
  }
};

const resetForm = () => {
  form.value = {
    content: '',
    date: new Date(),
    emotions: [],
    clarity: 3,
    isRecurring: false,
    themes: []
  };
  localStorage.removeItem('draft_dream');
};

// 恢复草稿
const restoreDraft = () => {
  const draft = localStorage.getItem('draft_dream');
  if (draft) {
    try {
      const parsed = JSON.parse(draft);
      form.value = { ...form.value, ...parsed, date: new Date(parsed.date) };
    } catch (e) {
      console.error('恢复草稿失败', e);
    }
  }
};

restoreDraft();

onUnmounted(() => {
  if (isRecording.value) {
    speechService.stopRecording();
  }
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer);
  }
});
</script>

<style scoped lang="scss">
.record-container {
  max-width: 800px;
  margin: 0 auto;
}

.record-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
}

.card-header {
  h2 {
    margin: 0;
    color: #333;
  }
}
</style>
