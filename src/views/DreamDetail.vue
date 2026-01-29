<template>
  <div class="detail-container" v-if="dream">
    <el-card class="detail-card">
      <template #header>
        <div class="card-header">
          <h2>梦境详情</h2>
          <el-button @click="goBack" text>
            <el-icon><Back /></el-icon>
            返回
          </el-button>
        </div>
      </template>

      <!-- 基本信息 -->
      <div class="dream-info">
        <div class="info-row">
          <span class="label">日期:</span>
          <span>{{ formatDate(dream.date) }}</span>
        </div>
        <div class="info-row">
          <span class="label">清晰度:</span>
          <el-rate v-model="dream.clarity" disabled />
        </div>
        <div class="info-row">
          <span class="label">情绪:</span>
          <el-tag
            v-for="emotion in dream.emotions"
            :key="emotion"
            type="info"
            style="margin-right: 8px"
          >
            {{ emotion }}
          </el-tag>
        </div>
      </div>

      <!-- 梦境内容 -->
      <el-divider />
      <div class="dream-content">
        <h3>梦境内容</h3>
        <p>{{ dream.content }}</p>
      </div>

      <!-- AI 解析 -->
      <el-divider />
      <div class="dream-analysis">
        <h3>AI 解析</h3>
        <el-button
          v-if="!dream.analysis"
          type="primary"
          @click="analyzeDream"
          :loading="isAnalyzing"
        >
          开始解析
        </el-button>

        <div v-else class="analysis-content">
          <el-collapse>
            <el-collapse-item title="象征意义" name="1">
              <p>{{ dream.analysis.symbolism }}</p>
            </el-collapse-item>
            <el-collapse-item title="情绪分析" name="2">
              <p>{{ dream.analysis.emotionalAnalysis }}</p>
            </el-collapse-item>
            <el-collapse-item title="创意故事" name="3">
              <p>{{ dream.analysis.story }}</p>
            </el-collapse-item>
            <el-collapse-item title="创意诗歌" name="4">
              <pre>{{ dream.analysis.poem }}</pre>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>

      <!-- 梦境图像 -->
      <el-divider />
      <div class="dream-image">
        <h3>梦境可视化</h3>
        <el-button
          v-if="!dream.image"
          type="primary"
          @click="generateImage"
          :loading="isGenerating"
        >
          生成图像
        </el-button>

        <div v-else class="image-container">
          <el-image :src="dream.image" fit="cover" />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useDreamStore } from '../stores/dream';
import { useSettingsStore } from '../stores/settings';
import { formatDateTime } from '../utils/date';
import { ElMessage } from 'element-plus';
import { Back } from '@element-plus/icons-vue';

const route = useRoute();
const router = useRouter();
const dreamStore = useDreamStore();
const settingsStore = useSettingsStore();

const dreamId = route.params.id as string;
const dream = computed(() => dreamStore.allDreams.find(d => d.id === dreamId));
const isAnalyzing = ref(false);
const isGenerating = ref(false);

const goBack = () => router.back();
const formatDate = (date: Date) => formatDateTime(date);

const analyzeDream = async () => {
  if (!settingsStore.hasApiKey) {
    ElMessage.warning('请先在设置中配置 API 密钥');
    router.push('/settings');
    return;
  }

  isAnalyzing.value = true;
  try {
    await dreamStore.analyzeDream(dreamId);
    ElMessage.success('解析完成');
  } catch (error: any) {
    ElMessage.error(error.message || '解析失败');
  } finally {
    isAnalyzing.value = false;
  }
};

const generateImage = async () => {
  if (!settingsStore.hasApiKey) {
    ElMessage.warning('请先在设置中配置 API 密钥');
    router.push('/settings');
    return;
  }

  isGenerating.value = true;
  try {
    await dreamStore.generateDreamImage(dreamId);
    ElMessage.success('图像生成完成');
  } catch (error: any) {
    ElMessage.error(error.message || '图像生成失败');
  } finally {
    isGenerating.value = false;
  }
};

onMounted(() => {
  if (!dream.value) {
    ElMessage.error('梦境不存在');
    router.push('/timeline');
  }
});
</script>

<style scoped lang="scss">
.detail-container {
  max-width: 900px;
  margin: 0 auto;
}

.detail-card {
  background: rgba(255, 255, 255, 0.95);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    margin: 0;
  }
}

.dream-info {
  .info-row {
    margin-bottom: 15px;
    display: flex;
    align-items: center;

    .label {
      font-weight: bold;
      margin-right: 10px;
      min-width: 80px;
    }
  }
}

.dream-content {
  h3 {
    margin-bottom: 15px;
  }

  p {
    line-height: 1.8;
    color: #333;
  }
}

.dream-analysis {
  h3 {
    margin-bottom: 15px;
  }

  .analysis-content {
    margin-top: 20px;

    p, pre {
      line-height: 1.8;
      color: #333;
      white-space: pre-wrap;
    }
  }
}

.dream-image {
  h3 {
    margin-bottom: 15px;
  }

  .image-container {
    margin-top: 20px;
    max-width: 600px;
  }
}
</style>
