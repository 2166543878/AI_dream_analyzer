<template>
  <div class="dream-universe-container">
    <el-card class="universe-card">
      <template #header>
        <div class="card-header">
          <h3>梦境宇宙</h3>
          <div class="header-actions">
            <el-button
              type="primary"
              @click="showShareDialog = true"
              :disabled="myDreams.length === 0"
            >
              分享梦境
            </el-button>
            <el-button
              type="success"
              @click="generateUniverseStory"
              :loading="isGenerating"
              :disabled="sharedDreams.length < 2"
            >
              生成宇宙故事
            </el-button>
          </div>
        </div>
      </template>

      <el-tabs v-model="activeTab" class="universe-tabs">
        <!-- 共享梦境池 -->
        <el-tab-pane label="集体潜意识池" name="shared">
          <div v-if="sharedDreams.length === 0" class="empty-state">
            <el-icon :size="60" color="#999">
              <Share />
            </el-icon>
            <p>暂无共享梦境</p>
            <p class="hint">成为第一个分享梦境的人吧！</p>
          </div>

          <div v-else class="shared-dreams-grid">
            <div
              v-for="dream in sharedDreams"
              :key="dream.id"
              class="dream-card"
              @click="viewDreamDetail(dream)"
            >
              <div class="dream-header">
                <span class="anonymous-id">匿名用户 {{ dream.anonymousId.substring(0, 8) }}</span>
                <span class="dream-date">{{ formatDate(dream.sharedAt) }}</span>
              </div>
              <div class="dream-content">
                {{ dream.content.substring(0, 150) }}{{ dream.content.length > 150 ? '...' : '' }}
              </div>
              <div class="dream-tags">
                <el-tag
                  v-for="theme in dream.themes.slice(0, 3)"
                  :key="theme"
                  size="small"
                  type="info"
                >
                  {{ theme }}
                </el-tag>
                <el-tag
                  v-for="emotion in dream.emotions.slice(0, 2)"
                  :key="emotion"
                  size="small"
                  type="warning"
                >
                  {{ emotion }}
                </el-tag>
              </div>
            </div>
          </div>
        </el-tab-pane>

        <!-- 宇宙故事 -->
        <el-tab-pane label="宇宙故事" name="stories">
          <div v-if="universeStories.length === 0" class="empty-state">
            <el-icon :size="60" color="#999">
              <Reading />
            </el-icon>
            <p>暂无宇宙故事</p>
            <p class="hint">点击"生成宇宙故事"按钮创建第一个故事</p>
          </div>

          <div v-else class="stories-list">
            <div
              v-for="story in universeStories"
              :key="story.id"
              class="story-card"
              @click="viewStoryDetail(story)"
            >
              <div class="story-header">
                <h4>{{ story.title }}</h4>
                <span class="story-date">{{ formatDate(story.generatedAt) }}</span>
              </div>
              <div class="story-preview">
                {{ story.content.substring(0, 200) }}{{ story.content.length > 200 ? '...' : '' }}
              </div>
              <div class="story-meta">
                <el-tag size="small">包含 {{ story.dreamIds.length }} 个梦境</el-tag>
              </div>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 分享梦境对话框 -->
    <el-dialog
      v-model="showShareDialog"
      title="分享梦境到集体潜意识池"
      width="600px"
    >
      <div class="share-dialog-content">
        <p class="share-hint">
          您的梦境将以匿名方式分享，不会包含任何个人身份信息。
          系统会自动过滤敏感内容。
        </p>
        <el-select
          v-model="selectedDreamToShare"
          placeholder="选择要分享的梦境"
          style="width: 100%"
        >
          <el-option
            v-for="dream in myDreams"
            :key="dream.id"
            :label="getDreamPreview(dream)"
            :value="dream.id"
          />
        </el-select>
      </div>
      <template #footer>
        <el-button @click="showShareDialog = false">取消</el-button>
        <el-button
          type="primary"
          @click="shareDream"
          :disabled="!selectedDreamToShare"
        >
          确认分享
        </el-button>
      </template>
    </el-dialog>

    <!-- 梦境详情对话框 -->
    <el-dialog
      v-model="showDreamDetailDialog"
      :title="`匿名用户 ${selectedDream?.anonymousId.substring(0, 8)}`"
      width="700px"
    >
      <div v-if="selectedDream" class="dream-detail">
        <div class="detail-section">
          <h5>梦境内容</h5>
          <p class="dream-full-content">{{ selectedDream.content }}</p>
        </div>
        <div class="detail-section">
          <h5>主题</h5>
          <div class="tags-container">
            <el-tag
              v-for="theme in selectedDream.themes"
              :key="theme"
              type="info"
            >
              {{ theme }}
            </el-tag>
          </div>
        </div>
        <div class="detail-section">
          <h5>情绪</h5>
          <div class="tags-container">
            <el-tag
              v-for="emotion in selectedDream.emotions"
              :key="emotion"
              type="warning"
            >
              {{ emotion }}
            </el-tag>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 故事详情对话框 -->
    <el-dialog
      v-model="showStoryDetailDialog"
      :title="selectedStory?.title"
      width="800px"
    >
      <div v-if="selectedStory" class="story-detail">
        <div class="story-full-content">
          {{ selectedStory.content }}
        </div>
        <div class="story-meta-info">
          <p>生成时间：{{ formatDate(selectedStory.generatedAt) }}</p>
          <p>包含梦境：{{ selectedStory.dreamIds.length }} 个</p>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useDreamStore } from '../stores/dream';
import { storageService } from '../services/storage.service';
import { aiService } from '../services/ai.service';
import type { SharedDream, DreamUniverseStory } from '../types/dream';
import { Share, Reading } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

const dreamStore = useDreamStore();
const myDreams = computed(() => dreamStore.dreams);

const activeTab = ref('shared');
const sharedDreams = ref<SharedDream[]>([]);
const universeStories = ref<DreamUniverseStory[]>([]);
const isGenerating = ref(false);

// 对话框状态
const showShareDialog = ref(false);
const showDreamDetailDialog = ref(false);
const showStoryDetailDialog = ref(false);
const selectedDreamToShare = ref('');
const selectedDream = ref<SharedDream | null>(null);
const selectedStory = ref<DreamUniverseStory | null>(null);

// 加载数据
onMounted(async () => {
  await loadSharedDreams();
  await loadUniverseStories();
});

// 加载共享梦境
const loadSharedDreams = async () => {
  try {
    sharedDreams.value = await storageService.getAllSharedDreams();
  } catch (error) {
    console.error('加载共享梦境失败:', error);
  }
};

// 加载宇宙故事
const loadUniverseStories = async () => {
  try {
    universeStories.value = await storageService.getAllDreamUniverseStories();
  } catch (error) {
    console.error('加载宇宙故事失败:', error);
  }
};

// 分享梦境
const shareDream = async () => {
  if (!selectedDreamToShare.value) return;

  const dream = myDreams.value.find(d => d.id === selectedDreamToShare.value);
  if (!dream) return;

  try {
    // 过滤敏感内容（简单实现）
    const filteredContent = filterSensitiveContent(dream.content);

    // 生成匿名ID
    const anonymousId = generateAnonymousId();

    // 确保所有数据都是可序列化的纯JavaScript对象
    const sharedDream: SharedDream = {
      id: `shared_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      content: filteredContent,
      themes: [...(dream.themes || [])], // 创建新数组副本
      emotions: [...(dream.emotions || [])], // 创建新数组副本
      date: new Date(dream.date), // 创建新Date对象
      sharedAt: new Date(),
      anonymousId
    };

    await storageService.saveSharedDream(sharedDream);
    await loadSharedDreams();

    ElMessage.success('梦境已分享到集体潜意识池！');
    showShareDialog.value = false;
    selectedDreamToShare.value = '';
  } catch (error: any) {
    console.error('分享梦境失败:', error);
    ElMessage.error(error.message || '分享失败');
  }
};

// 生成宇宙故事
const generateUniverseStory = async () => {
  if (sharedDreams.value.length < 2) {
    ElMessage.warning('至少需要2个共享梦境才能生成宇宙故事');
    return;
  }

  isGenerating.value = true;

  try {
    // 随机选择3-5个梦境
    const count = Math.min(5, Math.max(3, sharedDreams.value.length));
    const selectedDreams = sharedDreams.value
      .sort(() => Math.random() - 0.5)
      .slice(0, count);

    const dreamsData = selectedDreams.map(d => ({
      content: d.content,
      themes: d.themes,
      emotions: d.emotions
    }));

    const result = await aiService.generateDreamUniverseStory(dreamsData);

    const story: DreamUniverseStory = {
      id: `story_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
      title: result.title,
      content: result.content,
      dreamIds: selectedDreams.map(d => d.id),
      generatedAt: new Date()
    };

    await storageService.saveDreamUniverseStory(story);
    await loadUniverseStories();

    ElMessage.success('宇宙故事生成成功！');
    activeTab.value = 'stories';
  } catch (error: any) {
    console.error('生成宇宙故事失败:', error);
    ElMessage.error(error.message || '生成失败');
  } finally {
    isGenerating.value = false;
  }
};

// 查看梦境详情
const viewDreamDetail = (dream: SharedDream) => {
  selectedDream.value = dream;
  showDreamDetailDialog.value = true;
};

// 查看故事详情
const viewStoryDetail = (story: DreamUniverseStory) => {
  selectedStory.value = story;
  showStoryDetailDialog.value = true;
};

// 获取梦境预览
const getDreamPreview = (dream: any) => {
  const preview = dream.content.substring(0, 50);
  return preview + (dream.content.length > 50 ? '...' : '');
};

// 格式化日期
const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// 生成匿名ID
const generateAnonymousId = () => {
  return `user_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
};

// 过滤敏感内容
const filterSensitiveContent = (content: string) => {
  // 简单的敏感词过滤（可以扩展）
  const sensitivePatterns = [
    /\d{11}/g, // 手机号
    /\d{15,18}/g, // 身份证号
    /\d{3,4}-\d{7,8}/g, // 电话号码
  ];

  let filtered = content;
  sensitivePatterns.forEach(pattern => {
    filtered = filtered.replace(pattern, '***');
  });

  return filtered;
};
</script>

<style scoped lang="scss">
.dream-universe-container {
  width: 100%;
  padding: 20px;

  .universe-card {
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

    .universe-tabs {
      margin-top: 20px;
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

    .shared-dreams-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 16px;

      .dream-card {
        padding: 16px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        cursor: pointer;
        transition: all 0.3s ease;

        &:hover {
          background: rgba(255, 255, 255, 0.15);
          transform: translateY(-2px);
          border-color: rgba(255, 255, 255, 0.3);
        }

        .dream-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.6);

          .anonymous-id {
            font-weight: 600;
          }
        }

        .dream-content {
          font-size: 14px;
          line-height: 1.6;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: 12px;
        }

        .dream-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
      }
    }

    .stories-list {
      display: flex;
      flex-direction: column;
      gap: 16px;

      .story-card {
        padding: 20px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        cursor: pointer;
        transition: all 0.3s ease;

        &:hover {
          background: rgba(255, 255, 255, 0.15);
          transform: translateY(-2px);
          border-color: rgba(255, 255, 255, 0.3);
        }

        .story-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;

          h4 {
            margin: 0;
            font-size: 18px;
            color: #fff;
          }

          .story-date {
            font-size: 12px;
            color: rgba(255, 255, 255, 0.6);
          }
        }

        .story-preview {
          font-size: 14px;
          line-height: 1.6;
          color: rgba(255, 255, 255, 0.8);
          margin-bottom: 12px;
        }

        .story-meta {
          display: flex;
          gap: 8px;
        }
      }
    }
  }
}

.share-dialog-content {
  .share-hint {
    margin: 0 0 16px 0;
    padding: 12px;
    background: rgba(64, 158, 255, 0.1);
    border-radius: 8px;
    font-size: 14px;
    color: #409eff;
    line-height: 1.6;
  }
}

.dream-detail,
.story-detail {
  .detail-section {
    margin-bottom: 20px;

    &:last-child {
      margin-bottom: 0;
    }

    h5 {
      margin: 0 0 12px 0;
      font-size: 14px;
      color: #409eff;
      font-weight: 600;
    }

    .dream-full-content {
      font-size: 14px;
      line-height: 1.8;
      color: #606266;
      white-space: pre-wrap;
    }

    .tags-container {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  }

  .story-full-content {
    font-size: 15px;
    line-height: 1.8;
    color: #606266;
    white-space: pre-wrap;
    margin-bottom: 20px;
  }

  .story-meta-info {
    padding-top: 16px;
    border-top: 1px solid #eee;
    font-size: 13px;
    color: #909399;

    p {
      margin: 4px 0;
    }
  }
}

@media (max-width: 768px) {
  .dream-universe-container {
    padding: 10px;

    .universe-card {
      .shared-dreams-grid {
        grid-template-columns: 1fr;
      }
    }
  }
}
</style>



