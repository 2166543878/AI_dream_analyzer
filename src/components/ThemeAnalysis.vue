<template>
  <div class="theme-analysis-container">
    <el-card class="analysis-card">
      <template #header>
        <div class="card-header">
          <h3>梦境主题分析</h3>
          <div class="header-actions">
            <el-button
              v-if="!isAnalyzing && dreams.length > 0"
              type="primary"
              @click="analyzeThemes"
              :loading="isAnalyzing"
            >
              {{ hasThemeData ? '重新分析' : '开始分析' }}
            </el-button>
          </div>
        </div>
      </template>

      <div v-if="isAnalyzing" class="loading-container">
        <el-icon class="is-loading" :size="40">
          <Loading />
        </el-icon>
        <p>正在分析梦境主题...</p>
        <p class="progress-text">{{ analyzedCount }} / {{ totalCount }}</p>
      </div>

      <div v-else-if="!hasThemeData" class="empty-state">
        <el-icon :size="60" color="#999">
          <DataAnalysis />
        </el-icon>
        <p>暂无主题分析数据</p>
        <p class="hint">点击"开始分析"按钮分析您的梦境主题</p>
      </div>

      <div v-else class="analysis-content">
        <!-- 统计概览 -->
        <div class="stats-overview">
          <div class="stat-card">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
              <div class="stat-label">总主题数</div>
              <div class="stat-value">{{ themeStats.length }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🎯</div>
            <div class="stat-info">
              <div class="stat-label">最常见主题</div>
              <div class="stat-value">{{ topTheme }}</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div class="stat-info">
              <div class="stat-label">已分析梦境</div>
              <div class="stat-value">{{ dreams.length }}</div>
            </div>
          </div>
        </div>

        <!-- 主题分布图表 -->
        <div class="theme-distribution">
          <h4>主题分布</h4>
          <div class="chart-container">
            <div
              v-for="stat in themeStats"
              :key="stat.theme"
              class="theme-bar"
              @click="selectTheme(stat)"
            >
              <div class="theme-info">
                <span class="theme-name">{{ stat.theme }}</span>
                <span class="theme-count">{{ stat.count }}次 ({{ stat.percentage.toFixed(1) }}%)</span>
              </div>
              <div class="bar-wrapper">
                <div
                  class="bar-fill"
                  :style="{ width: stat.percentage + '%' }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 常见主题对比 -->
        <div class="common-themes-comparison">
          <h4>与常见梦境主题对比</h4>
          <div class="comparison-grid">
            <div
              v-for="commonTheme in commonThemesWithStatus"
              :key="commonTheme.name"
              class="theme-card"
              :class="{ 'has-theme': commonTheme.hasTheme }"
              @click="showThemeDetail(commonTheme)"
            >
              <div class="theme-card-header">
                <span class="theme-card-name">{{ commonTheme.name }}</span>
                <el-tag
                  v-if="commonTheme.hasTheme"
                  type="success"
                  size="small"
                >
                  {{ commonTheme.userCount }}次
                </el-tag>
                <el-tag
                  v-else
                  type="info"
                  size="small"
                >
                  未出现
                </el-tag>
              </div>
              <div class="theme-card-desc">{{ commonTheme.description }}</div>
              <div class="theme-frequency">
                <span class="frequency-label">常见度：</span>
                <span :class="'frequency-' + commonTheme.frequency">
                  {{ getFrequencyLabel(commonTheme.frequency) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 主题详情面板 -->
        <el-dialog
          v-model="showDetailDialog"
          :title="selectedThemeDetail?.name"
          width="500px"
        >
          <div v-if="selectedThemeDetail" class="theme-detail">
            <div class="detail-section">
              <h5>描述</h5>
              <p>{{ selectedThemeDetail.description }}</p>
            </div>
            <div class="detail-section">
              <h5>心理学意义</h5>
              <p>{{ selectedThemeDetail.psychologicalMeaning }}</p>
            </div>
            <div class="detail-section">
              <h5>在您的梦境中</h5>
              <p v-if="selectedThemeDetail.hasTheme">
                出现了 <strong>{{ selectedThemeDetail.userCount }}</strong> 次
              </p>
              <p v-else>尚未在您的梦境中出现</p>
            </div>
          </div>
        </el-dialog>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useDreamStore } from '../stores/dream';
import { aiService } from '../services/ai.service';
import type { ThemeStatistics, CommonTheme } from '../types/dream';
import { COMMON_DREAM_THEMES } from '../types/dream';
import { Loading, DataAnalysis } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

const dreamStore = useDreamStore();
const dreams = computed(() => dreamStore.dreams);

const isAnalyzing = ref(false);
const analyzedCount = ref(0);
const totalCount = ref(0);
const themeStats = ref<ThemeStatistics[]>([]);
const showDetailDialog = ref(false);
const selectedThemeDetail = ref<(CommonTheme & { hasTheme: boolean; userCount: number }) | null>(null);

const hasThemeData = computed(() => themeStats.value.length > 0);
const topTheme = computed(() => {
  if (themeStats.value.length === 0) return '-';
  return themeStats.value[0].theme;
});

// 常见主题与用户主题的对比
const commonThemesWithStatus = computed(() => {
  return COMMON_DREAM_THEMES.map(commonTheme => {
    const userTheme = themeStats.value.find(t => t.theme === commonTheme.name);
    return {
      ...commonTheme,
      hasTheme: !!userTheme,
      userCount: userTheme?.count || 0
    };
  });
});

// 分析所有梦境的主题
const analyzeThemes = async () => {
  if (dreams.value.length === 0) {
    ElMessage.warning('暂无梦境数据');
    return;
  }

  isAnalyzing.value = true;
  analyzedCount.value = 0;
  totalCount.value = dreams.value.length;

  const themeMap = new Map<string, ThemeStatistics>();

  try {
    for (const dream of dreams.value) {
      // 如果梦境已经有主题，使用现有主题；否则提取新主题
      let themes: string[] = [];

      if (dream.themes && dream.themes.length > 0) {
        themes = dream.themes;
      } else {
        themes = await aiService.extractThemes(dream.content);
        // 更新梦境的主题
        dream.themes = themes;
        await dreamStore.updateDream(dream.id, { themes });
      }

      // 统计主题
      themes.forEach(theme => {
        if (themeMap.has(theme)) {
          const stat = themeMap.get(theme)!;
          stat.count++;
          stat.dreamIds.push(dream.id);
        } else {
          themeMap.set(theme, {
            theme,
            count: 1,
            percentage: 0,
            dreamIds: [dream.id]
          });
        }
      });

      analyzedCount.value++;
    }

    // 计算百分比并排序
    const totalThemeOccurrences = Array.from(themeMap.values()).reduce((sum, stat) => sum + stat.count, 0);
    themeStats.value = Array.from(themeMap.values())
      .map(stat => ({
        ...stat,
        percentage: (stat.count / totalThemeOccurrences) * 100
      }))
      .sort((a, b) => b.count - a.count);

    ElMessage.success('主题分析完成！');
  } catch (error: any) {
    console.error('主题分析失败:', error);
    ElMessage.error(error.message || '主题分析失败');
  } finally {
    isAnalyzing.value = false;
  }
};

// 选择主题
const selectTheme = (stat: ThemeStatistics) => {
  console.log('Selected theme:', stat);
  // 可以在这里添加更多交互，比如显示包含该主题的梦境列表
};

// 显示主题详情
const showThemeDetail = (theme: CommonTheme & { hasTheme: boolean; userCount: number }) => {
  selectedThemeDetail.value = theme;
  showDetailDialog.value = true;
};

// 获取频率标签
const getFrequencyLabel = (frequency: string) => {
  const labels = {
    very_common: '非常常见',
    common: '常见',
    uncommon: '不常见'
  };
  return labels[frequency as keyof typeof labels] || frequency;
};
</script>

<style scoped lang="scss">
.theme-analysis-container {
  width: 100%;
  padding: 20px;

  .analysis-card {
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
    }

    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 400px;
      gap: 16px;

      p {
        margin: 0;
        font-size: 16px;
        color: rgba(255, 255, 255, 0.8);
      }

      .progress-text {
        font-size: 14px;
        color: rgba(255, 255, 255, 0.6);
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

    .analysis-content {
      .stats-overview {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
        margin-bottom: 32px;

        .stat-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          transition: all 0.3s ease;

          &:hover {
            background: rgba(255, 255, 255, 0.15);
            transform: translateY(-2px);
          }

          .stat-icon {
            font-size: 32px;
          }

          .stat-info {
            flex: 1;

            .stat-label {
              display: block;
              font-size: 12px;
              color: rgba(255, 255, 255, 0.7);
              margin-bottom: 4px;
            }

            .stat-value {
              font-size: 24px;
              font-weight: 600;
              color: #fff;
            }
          }
        }
      }

      .theme-distribution {
        margin-bottom: 32px;

        h4 {
          margin: 0 0 20px 0;
          font-size: 18px;
          color: #fff;
        }

        .chart-container {
          display: flex;
          flex-direction: column;
          gap: 12px;

          .theme-bar {
            cursor: pointer;
            transition: all 0.3s ease;

            &:hover {
              transform: translateX(4px);

              .bar-fill {
                opacity: 1;
              }
            }

            .theme-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 6px;
              font-size: 14px;

              .theme-name {
                color: #fff;
                font-weight: 500;
              }

              .theme-count {
                color: rgba(255, 255, 255, 0.7);
              }
            }

            .bar-wrapper {
              height: 24px;
              background: rgba(255, 255, 255, 0.1);
              border-radius: 12px;
              overflow: hidden;

              .bar-fill {
                height: 100%;
                background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
                border-radius: 12px;
                transition: all 0.3s ease;
                opacity: 0.9;
              }
            }
          }
        }
      }

      .common-themes-comparison {
        h4 {
          margin: 0 0 20px 0;
          font-size: 18px;
          color: #fff;
        }

        .comparison-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;

          .theme-card {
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

            &.has-theme {
              border-color: rgba(103, 194, 58, 0.5);
              background: rgba(103, 194, 58, 0.1);
            }

            .theme-card-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 8px;

              .theme-card-name {
                font-size: 16px;
                font-weight: 600;
                color: #fff;
              }
            }

            .theme-card-desc {
              font-size: 13px;
              color: rgba(255, 255, 255, 0.7);
              margin-bottom: 8px;
              line-height: 1.5;
            }

            .theme-frequency {
              font-size: 12px;
              color: rgba(255, 255, 255, 0.6);

              .frequency-label {
                margin-right: 4px;
              }

              .frequency-very_common {
                color: #67c23a;
                font-weight: 600;
              }

              .frequency-common {
                color: #e6a23c;
                font-weight: 600;
              }

              .frequency-uncommon {
                color: #909399;
                font-weight: 600;
              }
            }
          }
        }
      }
    }
  }
}

.theme-detail {
  .detail-section {
    margin-bottom: 20px;

    &:last-child {
      margin-bottom: 0;
    }

    h5 {
      margin: 0 0 8px 0;
      font-size: 14px;
      color: #409eff;
      font-weight: 600;
    }

    p {
      margin: 0;
      font-size: 14px;
      line-height: 1.6;
      color: #606266;

      strong {
        color: #409eff;
      }
    }
  }
}

@media (max-width: 768px) {
  .theme-analysis-container {
    padding: 10px;

    .analysis-card {
      .analysis-content {
        .stats-overview {
          grid-template-columns: 1fr;
        }

        .common-themes-comparison {
          .comparison-grid {
            grid-template-columns: 1fr;
          }
        }
      }
    }
  }
}
</style>

