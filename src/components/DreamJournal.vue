<template>
  <div class="dream-journal-container">
    <el-card class="journal-card">
      <template #header>
        <div class="card-header">
          <h3>梦境日记本</h3>
          <div class="header-actions">
            <el-button
              type="primary"
              @click="analyzePatterns"
              :loading="isAnalyzing"
              :disabled="dreams.length < 3"
            >
              识别梦境模式
            </el-button>
            <el-dropdown @command="handleExport">
              <el-button type="success">
                导出日记 <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="markdown">导出为 Markdown</el-dropdown-item>
                  <el-dropdown-item command="text">导出为文本</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </template>

      <div v-if="dreams.length === 0" class="empty-state">
        <el-icon :size="60" color="#999">
          <Document />
        </el-icon>
        <p>暂无梦境记录</p>
        <p class="hint">开始记录你的第一个梦境吧！</p>
      </div>

      <div v-else class="journal-content">
        <!-- 模式识别结果 -->
        <div v-if="patternResult" class="pattern-section">
          <h4>梦境模式识别</h4>
          <div class="overall-insights">
            <h5>整体洞察</h5>
            <p>{{ patternResult.overallInsights }}</p>
          </div>

          <div class="patterns-grid">
            <div
              v-for="(pattern, index) in patternResult.patterns"
              :key="index"
              class="pattern-card"
            >
              <div class="pattern-header">
                <span class="pattern-type">{{ pattern.patternType }}</span>
                <el-tag size="small" type="warning">频率: {{ pattern.frequency }}/10</el-tag>
              </div>
              <p class="pattern-desc">{{ pattern.description }}</p>
              <div class="trigger-factors">
                <span class="label">触发因素：</span>
                <el-tag
                  v-for="factor in pattern.triggerFactors"
                  :key="factor"
                  size="small"
                  type="info"
                >
                  {{ factor }}
                </el-tag>
              </div>
              <div class="pattern-insights">
                <span class="label">心理洞察：</span>
                <p>{{ pattern.insights }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 梦境列表 -->
        <div class="dreams-list">
          <h4>所有梦境记录 ({{ dreams.length }})</h4>
          <div
            v-for="dream in sortedDreams"
            :key="dream.id"
            class="dream-entry"
          >
            <div class="dream-entry-header">
              <div class="dream-date">
                <el-icon><Calendar /></el-icon>
                {{ formatDate(dream.date) }}
              </div>
              <div class="dream-meta">
                <el-tag size="small" type="info">清晰度: {{ dream.clarity }}/5</el-tag>
                <el-tag
                  v-if="dream.isRecurring"
                  size="small"
                  type="warning"
                >
                  重复梦境
                </el-tag>
              </div>
            </div>

            <div class="dream-content-preview">
              {{ dream.content.substring(0, 200) }}{{ dream.content.length > 200 ? '...' : '' }}
            </div>

            <div class="dream-tags">
              <el-tag
                v-for="emotion in dream.emotions"
                :key="emotion"
                size="small"
                type="warning"
              >
                {{ emotion }}
              </el-tag>
              <el-tag
                v-for="theme in dream.themes"
                :key="theme"
                size="small"
                type="info"
              >
                {{ theme }}
              </el-tag>
            </div>

            <!-- 现实关联 -->
            <div v-if="dream.realityConnection" class="reality-connection">
              <div class="connection-header">
                <el-icon color="#67c23a"><SuccessFilled /></el-icon>
                <span class="connection-title">现实关联</span>
              </div>
              <div class="connection-content">
                <p><strong>是否成真：</strong>{{ dream.realityConnection.didComeTrue ? '是' : '否' }}</p>
                <p><strong>描述：</strong>{{ dream.realityConnection.description }}</p>
                <p class="connection-date">记录于 {{ formatDate(dream.realityConnection.connectedAt) }}</p>
              </div>
              <el-button
                size="small"
                type="primary"
                text
                @click="editRealityConnection(dream)"
              >
                编辑关联
              </el-button>
            </div>
            <div v-else class="no-connection">
              <el-button
                size="small"
                type="primary"
                text
                @click="addRealityConnection(dream)"
              >
                + 添加现实关联
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 添加/编辑现实关联对话框 -->
    <el-dialog
      v-model="showConnectionDialog"
      :title="editingConnection ? '编辑现实关联' : '添加现实关联'"
      width="600px"
    >
      <el-form :model="connectionForm" label-width="100px">
        <el-form-item label="是否成真">
          <el-radio-group v-model="connectionForm.didComeTrue">
            <el-radio :label="true">是</el-radio>
            <el-radio :label="false">否</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="关联描述">
          <el-input
            v-model="connectionForm.description"
            type="textarea"
            :rows="4"
            placeholder="描述这个梦境与现实的关联..."
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showConnectionDialog = false">取消</el-button>
        <el-button
          type="primary"
          @click="saveRealityConnection"
          :disabled="!connectionForm.description"
        >
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useDreamStore } from '../stores/dream';
import { aiService } from '../services/ai.service';
import { exportService } from '../services/export.service';
import type { Dream, RealityConnection } from '../types/dream';
import { Document, Calendar, ArrowDown, SuccessFilled } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

const dreamStore = useDreamStore();
const dreams = computed(() => dreamStore.dreams);

const isAnalyzing = ref(false);
const patternResult = ref<any>(null);
const showConnectionDialog = ref(false);
const editingConnection = ref(false);
const currentDream = ref<Dream | null>(null);
const connectionForm = ref({
  didComeTrue: false,
  description: ''
});

// 按日期排序的梦境
const sortedDreams = computed(() => {
  return [...dreams.value].sort((a, b) => b.date.getTime() - a.date.getTime());
});

// 分析梦境模式
const analyzePatterns = async () => {
  if (dreams.value.length < 3) {
    ElMessage.warning('至少需要3条梦境记录才能进行模式识别');
    return;
  }

  isAnalyzing.value = true;

  try {
    const dreamsData = dreams.value.map(d => ({
      content: d.content,
      themes: d.themes || [],
      emotions: d.emotions || [],
      date: d.date
    }));

    const result = await aiService.recognizePatterns(dreamsData);
    patternResult.value = result;

    ElMessage.success('梦境模式识别完成！');
  } catch (error: any) {
    console.error('模式识别失败:', error);
    ElMessage.error(error.message || '模式识别失败');
  } finally {
    isAnalyzing.value = false;
  }
};

// 添加现实关联
const addRealityConnection = (dream: Dream) => {
  currentDream.value = dream;
  editingConnection.value = false;
  connectionForm.value = {
    didComeTrue: false,
    description: ''
  };
  showConnectionDialog.value = true;
};

// 编辑现实关联
const editRealityConnection = (dream: Dream) => {
  currentDream.value = dream;
  editingConnection.value = true;
  if (dream.realityConnection) {
    connectionForm.value = {
      didComeTrue: dream.realityConnection.didComeTrue,
      description: dream.realityConnection.description
    };
  }
  showConnectionDialog.value = true;
};

// 保存现实关联
const saveRealityConnection = async () => {
  if (!currentDream.value || !connectionForm.value.description) return;

  try {
    const connection: RealityConnection = {
      didComeTrue: connectionForm.value.didComeTrue,
      description: connectionForm.value.description,
      connectedAt: new Date()
    };

    await dreamStore.updateDream(currentDream.value.id, {
      realityConnection: connection
    });

    ElMessage.success('现实关联已保存！');
    showConnectionDialog.value = false;
  } catch (error: any) {
    console.error('保存现实关联失败:', error);
    ElMessage.error(error.message || '保存失败');
  }
};

// 导出处理
const handleExport = (command: string) => {
  if (dreams.value.length === 0) {
    ElMessage.warning('暂无梦境记录可导出');
    return;
  }

  try {
    const filename = `dream-journal-${new Date().toISOString().split('T')[0]}`;

    if (command === 'markdown') {
      exportService.downloadMarkdown(dreams.value, `${filename}.md`);
      ElMessage.success('Markdown 文件已导出！');
    } else if (command === 'text') {
      exportService.downloadText(dreams.value, `${filename}.txt`);
      ElMessage.success('文本文件已导出！');
    }
  } catch (error: any) {
    console.error('导出失败:', error);
    ElMessage.error('导出失败');
  }
};

// 格式化日期
const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  });
};
</script>

<style scoped lang="scss">
.dream-journal-container {
  width: 100%;
  padding: 20px;

  .journal-card {
    min-height: 600px;

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      h3 {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
      }

      .header-actions {
        display: flex;
        gap: 12px;
      }
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 400px;
      gap: 12px;

      p {
        margin: 0;
        font-size: 16px;
        color: rgba(255, 255, 255, 0.8);

        &.hint {
          font-size: 14px;
          color: rgba(255, 255, 255, 0.5);
        }
      }
    }

    .journal-content {
      .pattern-section {
        margin-bottom: 32px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 12px;

        h4 {
          margin: 0 0 16px 0;
          font-size: 18px;
          color: #fff;
        }

        .overall-insights {
          margin-bottom: 20px;
          padding: 16px;
          background: rgba(64, 158, 255, 0.1);
          border-radius: 8px;
          border-left: 4px solid #409eff;

          h5 {
            margin: 0 0 8px 0;
            font-size: 14px;
            color: #409eff;
          }

          p {
            margin: 0;
            font-size: 14px;
            line-height: 1.8;
            color: rgba(255, 255, 255, 0.9);
          }
        }

        .patterns-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 16px;

          .pattern-card {
            padding: 16px;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            border: 1px solid rgba(255, 255, 255, 0.2);

            .pattern-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 12px;

              .pattern-type {
                font-size: 16px;
                font-weight: 600;
                color: #fff;
              }
            }

            .pattern-desc {
              font-size: 14px;
              line-height: 1.6;
              color: rgba(255, 255, 255, 0.8);
              margin-bottom: 12px;
            }

            .trigger-factors {
              margin-bottom: 12px;

              .label {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.6);
                margin-right: 8px;
              }

              .el-tag {
                margin-right: 6px;
                margin-bottom: 6px;
              }
            }

            .pattern-insights {
              .label {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.6);
                display: block;
                margin-bottom: 6px;
              }

              p {
                margin: 0;
                font-size: 13px;
                line-height: 1.6;
                color: rgba(255, 255, 255, 0.7);
              }
            }
          }
        }
      }

      .dreams-list {
        h4 {
          margin: 0 0 20px 0;
          font-size: 18px;
          color: #fff;
        }

        .dream-entry {
          margin-bottom: 24px;
          padding: 20px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.2);

          .dream-entry-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;

            .dream-date {
              display: flex;
              align-items: center;
              gap: 8px;
              font-size: 14px;
              font-weight: 600;
              color: #fff;
            }

            .dream-meta {
              display: flex;
              gap: 8px;
            }
          }

          .dream-content-preview {
            font-size: 14px;
            line-height: 1.8;
            color: rgba(255, 255, 255, 0.9);
            margin-bottom: 12px;
          }

          .dream-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-bottom: 12px;
          }

          .reality-connection {
            margin-top: 16px;
            padding: 12px;
            background: rgba(103, 194, 58, 0.1);
            border-radius: 8px;
            border-left: 4px solid #67c23a;

            .connection-header {
              display: flex;
              align-items: center;
              gap: 8px;
              margin-bottom: 8px;

              .connection-title {
                font-size: 14px;
                font-weight: 600;
                color: #67c23a;
              }
            }

            .connection-content {
              font-size: 13px;
              line-height: 1.6;
              color: rgba(255, 255, 255, 0.8);

              p {
                margin: 4px 0;
              }

              .connection-date {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.6);
                margin-top: 8px;
              }
            }
          }

          .no-connection {
            margin-top: 12px;
          }
        }
      }
    }
  }
}

@media (max-width: 768px) {
  .dream-journal-container {
    padding: 10px;

    .journal-card {
      .journal-content {
        .pattern-section {
          .patterns-grid {
            grid-template-columns: 1fr;
          }
        }
      }
    }
  }
}
</style>
