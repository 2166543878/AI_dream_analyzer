<template>
  <div class="timeline-container">
    <el-card class="filter-card">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索梦境..."
        clearable
        @input="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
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

const router = useRouter();
const dreamStore = useDreamStore();

const searchKeyword = ref('');

const filteredDreams = computed(() => {
  if (!searchKeyword.value) {
    return dreamStore.allDreams;
  }
  return dreamStore.searchDreams(searchKeyword.value);
});

const handleSearch = () => {
  // 搜索逻辑已在 computed 中处理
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
  background: rgba(255, 255, 255, 0.95);
}

.timeline-content {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 30px;
}

.dream-item {
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    transform: translateX(10px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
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
  line-height: 1.6;
  color: #333;
  margin-bottom: 15px;
}

.dream-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dream-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
