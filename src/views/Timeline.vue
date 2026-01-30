<template>
  <div class="timeline-container">
    <el-card class="filter-card">
      <!-- 搜索框 -->
      <el-input
        v-model="searchKeyword"
        placeholder="搜索梦境..."
        clearable
        @input="handleSearch"
        class="search-input"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <!-- 高级筛选 -->
      <div class="advanced-filters">
        <div class="filter-row">
          <!-- 日期范围筛选 -->
          <div class="filter-item">
            <label class="filter-label">日期范围</label>
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              clearable
              size="default"
            />
          </div>

          <!-- 清晰度筛选 -->
          <div class="filter-item">
            <label class="filter-label">清晰度</label>
            <el-select
              v-model="clarityFilter"
              placeholder="选择清晰度"
              clearable
              multiple
              collapse-tags
              size="default"
            >
              <el-option label="⭐ 1星" :value="1" />
              <el-option label="⭐⭐ 2星" :value="2" />
              <el-option label="⭐⭐⭐ 3星" :value="3" />
              <el-option label="⭐⭐⭐⭐ 4星" :value="4" />
              <el-option label="⭐⭐⭐⭐⭐ 5星" :value="5" />
            </el-select>
          </div>
        </div>

        <!-- 情绪筛选 -->
        <div class="filter-row">
          <div class="filter-item full-width">
            <label class="filter-label">情绪标签</label>
            <el-select
              v-model="emotionFilter"
              placeholder="选择情绪标签"
              clearable
              multiple
              collapse-tags
              collapse-tags-tooltip
              size="default"
              class="emotion-select"
            >
              <el-option
                v-for="emotion in emotionOptions"
                :key="emotion"
                :label="emotion"
                :value="emotion"
              />
            </el-select>
          </div>
        </div>

        <!-- 筛选统计 -->
        <div class="filter-stats">
          <span class="stats-text">共找到 {{ filteredDreams.length }} 条梦境记录</span>
          <el-button
            v-if="hasActiveFilters"
            type="info"
            size="small"
            text
            @click="clearFilters"
          >
            清除筛选
          </el-button>
        </div>
      </div>
    </el-card>

    <div class="timeline-content">
      <el-timeline v-if="filteredDreams.length > 0">
        <el-timeline-item
          v-for="dream in filteredDreams"
          :key="dream.id"
          :timestamp="formatDate(dream.date)"
          placement="top"
        >
          <el-card class="dream-item" @click="viewDream(dream.id)">
            <div class="dream-header">
              <el-rate v-model="dream.clarity" disabled size="small" />
              <el-tag v-if="dream.isRecurring" type="warning" size="small">
                重复梦境
              </el-tag>
            </div>
            <div class="dream-content">{{ truncateContent(dream.content) }}</div>
            <div class="dream-footer">
              <div class="dream-tags">
                <el-tag
                  v-for="emotion in dream.emotions"
                  :key="emotion"
                  size="small"
                  type="info"
                >
                  {{ emotion }}
                </el-tag>
              </div>
              <el-button type="primary" size="small" text>查看详情</el-button>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>

      <el-empty v-else description="没有找到梦境记录" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDreamStore } from '../stores/dream';
import { formatDateTime } from '../utils/date';
import { Search } from '@element-plus/icons-vue';
import { EMOTION_OPTIONS } from '../types/dream';

const router = useRouter();
const dreamStore = useDreamStore();

// 筛选条件
const searchKeyword = ref('');
const dateRange = ref<[string, string] | null>(null);
const emotionFilter = ref<string[]>([]);
const clarityFilter = ref<number[]>([]);

// 情绪选项
const emotionOptions = EMOTION_OPTIONS;

// 检查是否有激活的筛选条件
const hasActiveFilters = computed(() => {
  return !!(
    searchKeyword.value ||
    dateRange.value ||
    emotionFilter.value.length > 0 ||
    clarityFilter.value.length > 0
  );
});

// 筛选梦境
const filteredDreams = computed(() => {
  let dreams = dreamStore.allDreams;

  // 关键词搜索
  if (searchKeyword.value) {
    dreams = dreamStore.searchDreams(searchKeyword.value);
  }

  // 日期范围筛选
  if (dateRange.value && dateRange.value.length === 2) {
    const [startDate, endDate] = dateRange.value;
    dreams = dreams.filter(dream => {
      const dreamDate = new Date(dream.date).toISOString().split('T')[0];
      return dreamDate >= startDate && dreamDate <= endDate;
    });
  }

  // 情绪筛选
  if (emotionFilter.value.length > 0) {
    dreams = dreams.filter(dream =>
      dream.emotions.some(emotion => emotionFilter.value.includes(emotion))
    );
  }

  // 清晰度筛选
  if (clarityFilter.value.length > 0) {
    dreams = dreams.filter(dream =>
      clarityFilter.value.includes(dream.clarity)
    );
  }

  return dreams;
});

const handleSearch = () => {
  // 搜索逻辑已在 computed 中处理
};

const clearFilters = () => {
  searchKeyword.value = '';
  dateRange.value = null;
  emotionFilter.value = [];
  clarityFilter.value = [];
};

const viewDream = (id: string) => {
  router.push(`/dream/${id}`);
};

const formatDate = (date: Date) => formatDateTime(date);

const truncateContent = (content: string) => {
  return content.length > 150 ? content.substring(0, 150) + '...' : content;
};
</script>

<style scoped lang="scss">
.timeline-container {
  max-width: 900px;
  margin: 0 auto;
}

.filter-card {
  margin-bottom: 30px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2) 0%, rgba(118, 75, 162, 0.2) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);

  :deep(.el-card__body) {
    padding: 24px;
  }
}

.search-input {
  margin-bottom: 20px;

  :deep(.el-input__wrapper) {
    background: rgba(255, 255, 255, 0.15);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.3);
  }

  :deep(.el-input__inner) {
    color: #ffffff;

    &::placeholder {
      color: rgba(255, 255, 255, 0.6);
    }
  }

  :deep(.el-icon) {
    color: rgba(255, 255, 255, 0.8);
  }
}

.advanced-filters {
  margin-top: 20px;
}

.filter-row {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    flex-direction: column;
  }
}

.filter-item {
  flex: 1;
  min-width: 200px;

  &.full-width {
    flex: 1 1 100%;
  }
}

.filter-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #ffffff;
  margin-bottom: 8px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.emotion-select {
  width: 100%;
}

.filter-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
  margin-top: 8px;
}

.stats-text {
  font-size: 14px;
  color: #ffffff;
  font-weight: 500;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.timeline-content {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 16px;
  padding: 30px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

:deep(.el-timeline) {
  padding-left: 10px;
}

:deep(.el-timeline-item__timestamp) {
  color: #ffffff;
  font-weight: 600;
  font-size: 14px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

:deep(.el-timeline-item__node) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: 3px solid rgba(255, 255, 255, 0.9);
}

:deep(.el-timeline-item__tail) {
  border-left: 2px solid rgba(255, 255, 255, 0.3);
}

.dream-item {
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2) 0%, rgba(118, 75, 162, 0.2) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);

  &:hover {
    transform: translateX(10px) translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    border-color: rgba(255, 255, 255, 0.5);
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.25) 0%, rgba(118, 75, 162, 0.25) 100%);
  }

  :deep(.el-card__body) {
    padding: 20px;
  }
}

.dream-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.dream-content {
  font-size: 14px;
  line-height: 1.8;
  color: #ffffff;
  margin-bottom: 15px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  border-left: 3px solid rgba(255, 255, 255, 0.5);
}

.dream-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.dream-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

:deep(.el-empty) {
  padding: 60px 0;

  .el-empty__description {
    color: #ffffff;
    font-weight: 500;
  }
}

// 自定义标签样式
:deep(.el-tag) {
  border-radius: 12px;
  padding: 4px 12px;
  font-size: 12px;

  &.el-tag--info {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.4);
    color: #ffffff;
  }

  &.el-tag--warning {
    background: linear-gradient(135deg, rgba(255, 193, 7, 0.3) 0%, rgba(255, 152, 0, 0.3) 100%);
    border-color: rgba(255, 193, 7, 0.5);
    color: #ffffff;
  }
}

// 响应式设计
@media (max-width: 768px) {
  .timeline-container {
    padding: 0 16px;
  }

  .filter-card,
  .timeline-content {
    padding: 20px;
  }

  .dream-item:hover {
    transform: translateY(-2px);
  }
}
</style>
