<template>
  <div class="home-container">
    <div class="welcome-section">
      <h1 class="welcome-title">
        <el-icon class="title-icon"><MagicStick /></el-icon>
        探索你的梦境世界
      </h1>
      <p class="welcome-subtitle">记录、解析、可视化你的每一个梦境</p>

      <div class="quick-actions">
        <el-button type="primary" size="large" @click="goToRecord">
          <el-icon><Edit /></el-icon>
          记录新梦境
        </el-button>
        <el-button size="large" @click="goToTimeline">
          <el-icon><Clock /></el-icon>
          查看时间轴
        </el-button>
      </div>
    </div>

    <div class="stats-section">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="8">
          <el-card class="stat-card">
            <div class="stat-content">
              <el-icon class="stat-icon" color="#409EFF"><Document /></el-icon>
              <div class="stat-info">
                <div class="stat-value">{{ totalDreams }}</div>
                <div class="stat-label">总梦境数</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="8">
          <el-card class="stat-card">
            <div class="stat-content">
              <el-icon class="stat-icon" color="#67C23A"><Calendar /></el-icon>
              <div class="stat-info">
                <div class="stat-value">{{ todayDreams }}</div>
                <div class="stat-label">今日梦境</div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="8">
          <el-card class="stat-card">
            <div class="stat-content">
              <el-icon class="stat-icon" color="#E6A23C"><Star /></el-icon>
              <div class="stat-info">
                <div class="stat-value">{{ analyzedDreams }}</div>
                <div class="stat-label">已解析</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <div class="recent-section" v-if="recentDreams.length > 0">
      <h2 class="section-title">最近的梦境</h2>
      <el-row :gutter="20">
        <el-col
          v-for="dream in recentDreams"
          :key="dream.id"
          :xs="24"
          :sm="12"
          :md="8"
        >
          <el-card class="dream-card" @click="viewDream(dream.id)">
            <div class="dream-date">{{ formatDate(dream.date) }}</div>
            <div class="dream-content">{{ truncateContent(dream.content) }}</div>
            <div class="dream-tags">
              <el-tag
                v-for="emotion in dream.emotions.slice(0, 3)"
                :key="emotion"
                size="small"
                type="info"
              >
                {{ emotion }}
              </el-tag>
            </div>
            <div class="dream-clarity">
              <el-rate v-model="dream.clarity" disabled show-score text-color="#ff9900" />
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <div class="empty-state" v-else>
      <el-empty description="还没有梦境记录">
        <el-button type="primary" @click="goToRecord">开始记录第一个梦境</el-button>
      </el-empty>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDreamStore } from '../stores/dream';
import { formatDateTime } from '../utils/date';
import {
  MagicStick,
  Edit,
  Clock,
  Document,
  Calendar,
  Star
} from '@element-plus/icons-vue';

const router = useRouter();
const dreamStore = useDreamStore();

const totalDreams = computed(() => dreamStore.allDreams.length);
const todayDreams = computed(() => dreamStore.todayDreams.length);
const analyzedDreams = computed(() =>
  dreamStore.allDreams.filter(d => d.analysis).length
);
const recentDreams = computed(() => dreamStore.allDreams.slice(0, 6));

const goToRecord = () => router.push('/record');
const goToTimeline = () => router.push('/timeline');
const viewDream = (id: string) => router.push(`/dream/${id}`);

const formatDate = (date: Date) => formatDateTime(date);

const truncateContent = (content: string) => {
  return content.length > 100 ? content.substring(0, 100) + '...' : content;
};
</script>

<style scoped lang="scss">
.home-container {
  max-width: 1200px;
  margin: 0 auto;
}

.welcome-section {
  text-align: center;
  padding: 60px 20px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  margin-bottom: 30px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.welcome-title {
  font-size: 48px;
  font-weight: bold;
  color: #667eea;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}

.title-icon {
  font-size: 48px;
}

.welcome-subtitle {
  font-size: 20px;
  color: #666;
  margin-bottom: 40px;
}

.quick-actions {
  display: flex;
  gap: 20px;
  justify-content: center;
}

.stats-section {
  margin-bottom: 30px;
}

.stat-card {
  cursor: default;
  transition: transform 0.3s ease;

  &:hover {
    transform: translateY(-4px);
  }
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-icon {
  font-size: 48px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #333;
}

.stat-label {
  font-size: 14px;
  color: #999;
  margin-top: 5px;
}

.recent-section {
  margin-top: 40px;
}

.section-title {
  font-size: 24px;
  font-weight: bold;
  color: white;
  margin-bottom: 20px;
}

.dream-card {
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 20px;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
  }
}

.dream-date {
  font-size: 12px;
  color: #999;
  margin-bottom: 10px;
}

.dream-content {
  font-size: 14px;
  color: #333;
  margin-bottom: 15px;
  line-height: 1.6;
}

.dream-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.dream-clarity {
  display: flex;
  justify-content: flex-end;
}

.empty-state {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  padding: 60px 20px;
  text-align: center;
}

@media (max-width: 768px) {
  .welcome-title {
    font-size: 32px;
  }

  .title-icon {
    font-size: 32px;
  }

  .welcome-subtitle {
    font-size: 16px;
  }

  .quick-actions {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
