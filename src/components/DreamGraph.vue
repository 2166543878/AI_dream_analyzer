<template>
  <div class="dream-graph-container">
    <el-card class="graph-card">
      <template #header>
        <div class="card-header">
          <h3>梦境元素图谱</h3>
          <div class="header-actions">
            <el-button
              v-if="!isAnalyzing && dreams.length > 0"
              type="primary"
              @click="analyzeAllDreams"
              :loading="isAnalyzing"
            >
              {{ hasGraphData ? '重新分析' : '生成图谱' }}
            </el-button>
          </div>
        </div>
      </template>

      <div v-if="isAnalyzing" class="loading-container">
        <el-icon class="is-loading" :size="40">
          <Loading />
        </el-icon>
        <p>正在分析梦境元素...</p>
        <p class="progress-text">{{ analyzedCount }} / {{ totalCount }}</p>
      </div>

      <div v-else-if="!hasGraphData" class="empty-state">
        <el-icon :size="60" color="#999">
          <Connection />
        </el-icon>
        <p>暂无图谱数据</p>
        <p class="hint">点击"生成图谱"按钮开始分析您的梦境</p>
      </div>

      <div v-else class="graph-content">
        <!-- 统计和筛选面板 -->
        <div class="control-panel">
          <div class="graph-stats">
            <div class="stat-item" @click="filterByType(null)" :class="{ active: selectedType === null }">
              <span class="stat-label">总元素</span>
              <span class="stat-value">{{ totalElements }}</span>
            </div>
            <div class="stat-item" @click="filterByType('person')" :class="{ active: selectedType === 'person' }">
              <span class="stat-label">人物</span>
              <span class="stat-value person">{{ elementsByType.person }}</span>
            </div>
            <div class="stat-item" @click="filterByType('place')" :class="{ active: selectedType === 'place' }">
              <span class="stat-label">地点</span>
              <span class="stat-value place">{{ elementsByType.place }}</span>
            </div>
            <div class="stat-item" @click="filterByType('object')" :class="{ active: selectedType === 'object' }">
              <span class="stat-label">物品</span>
              <span class="stat-value object">{{ elementsByType.object }}</span>
            </div>
            <div class="stat-item" @click="filterByType('action')" :class="{ active: selectedType === 'action' }">
              <span class="stat-label">动作</span>
              <span class="stat-value action">{{ elementsByType.action }}</span>
            </div>
          </div>
        </div>

        <!-- D3.js 图谱容器 -->
        <div class="graph-wrapper">
          <div class="graph-svg-container" ref="graphContainer"></div>

          <!-- 元素详情面板 -->
          <transition name="slide">
            <div v-if="selectedElement" class="detail-panel">
              <div class="detail-header">
                <h4>{{ selectedElement.name }}</h4>
                <el-button text @click="selectedElement = null">
                  <el-icon><Close /></el-icon>
                </el-button>
              </div>
              <div class="detail-content">
                <div class="detail-item">
                  <span class="label">类型：</span>
                  <el-tag :type="getTagType(selectedElement.type)" size="small">
                    {{ getTypeLabel(selectedElement.type) }}
                  </el-tag>
                </div>
                <div class="detail-item">
                  <span class="label">出现次数：</span>
                  <span class="value">{{ selectedElement.frequency }}</span>
                </div>
                <div class="detail-item">
                  <span class="label">相关梦境：</span>
                  <div class="dream-list">
                    <div
                      v-for="dreamId in selectedElement.dreamIds"
                      :key="dreamId"
                      class="dream-item"
                      @click="goToDream(dreamId)"
                    >
                      <el-icon><Document /></el-icon>
                      <span>{{ getDreamTitle(dreamId) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </transition>
        </div>

        <!-- 图例和操作提示 -->
        <div class="graph-footer">
          <div class="graph-legend">
            <div class="legend-item">
              <span class="legend-color person"></span>
              <span>人物</span>
            </div>
            <div class="legend-item">
              <span class="legend-color place"></span>
              <span>地点</span>
            </div>
            <div class="legend-item">
              <span class="legend-color object"></span>
              <span>物品</span>
            </div>
            <div class="legend-item">
              <span class="legend-color action"></span>
              <span>动作</span>
            </div>
          </div>
          <div class="graph-tips">
            <span>💡 提示：拖拽节点 | 滚轮缩放 | 点击查看详情 | 点击统计筛选类型</span>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useDreamStore } from '../stores/dream';
import { aiService } from '../services/ai.service';
import type { DreamElement, ElementRelation, ElementType } from '../types/dream';
import * as d3 from 'd3';
import { Loading, Connection, Close, Document } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';

const router = useRouter();
const dreamStore = useDreamStore();
const dreams = computed(() => dreamStore.dreams);

const graphContainer = ref<HTMLElement>();
const isAnalyzing = ref(false);
const analyzedCount = ref(0);
const totalCount = ref(0);
const selectedElement = ref<DreamElement | null>(null);
const selectedType = ref<ElementType | null>(null);

// 元素和关系数据
const elements = ref<DreamElement[]>([]);
const relations = ref<ElementRelation[]>([]);

// D3 相关
let svg: d3.Selection<SVGSVGElement, unknown, null, undefined>;
let simulation: d3.Simulation<any, any>;

// 计算属性
const hasGraphData = computed(() => elements.value.length > 0);
const totalElements = computed(() => elements.value.length);
const elementsByType = computed(() => {
  const counts = { person: 0, place: 0, object: 0, action: 0 };
  elements.value.forEach(el => {
    counts[el.type]++;
  });
  return counts;
});

// 筛选后的数据
const filteredElements = computed(() => {
  if (!selectedType.value) return elements.value;
  return elements.value.filter(el => el.type === selectedType.value);
});

const filteredRelations = computed(() => {
  if (!selectedType.value) return relations.value;
  const filteredIds = new Set(filteredElements.value.map(el => el.id));
  return relations.value.filter(rel => {
    const sourceEl = elements.value.find(e => e.name === rel.source);
    const targetEl = elements.value.find(e => e.name === rel.target);
    return sourceEl && targetEl && filteredIds.has(sourceEl.id) && filteredIds.has(targetEl.id);
  });
});

// 元素类型颜色映射
const typeColors: Record<ElementType, string> = {
  person: '#FF6B9D',
  place: '#4ECDC4',
  object: '#FFD93D',
  action: '#95E1D3'
};

// 分析所有梦境
const analyzeAllDreams = async () => {
  if (dreams.value.length === 0) {
    ElMessage.warning('暂无梦境数据');
    return;
  }

  isAnalyzing.value = true;
  analyzedCount.value = 0;
  totalCount.value = dreams.value.length;

  const elementMap = new Map<string, DreamElement>();
  const relationMap = new Map<string, ElementRelation>();

  try {
    for (const dream of dreams.value) {
      const extraction = await aiService.extractElements(dream.content);

      // 处理人物
      extraction.people.forEach(name => {
        addElement(elementMap, name, 'person', dream.id);
      });

      // 处理地点
      extraction.places.forEach(name => {
        addElement(elementMap, name, 'place', dream.id);
      });

      // 处理物品
      extraction.objects.forEach(name => {
        addElement(elementMap, name, 'object', dream.id);
      });

      // 处理动作
      extraction.actions.forEach(name => {
        addElement(elementMap, name, 'action', dream.id);
      });

      // 建立元素之间的关系
      const allElements = [
        ...extraction.people,
        ...extraction.places,
        ...extraction.objects,
        ...extraction.actions
      ].filter((el): el is string => typeof el === 'string' && el.length > 0);

      for (let i = 0; i < allElements.length; i++) {
        for (let j = i + 1; j < allElements.length; j++) {
          const source = allElements[i];
          const target = allElements[j];
          if (source && target) {
            addRelation(relationMap, source, target, dream.id);
          }
        }
      }

      analyzedCount.value++;
    }

    elements.value = Array.from(elementMap.values());
    relations.value = Array.from(relationMap.values());

    ElMessage.success('图谱生成成功！');

    // 渲染图表 - 添加延迟确保容器已渲染
    await nextTick();
    setTimeout(() => {
      renderGraph();
    }, 100);
  } catch (error: any) {
    console.error('分析失败:', error);
    ElMessage.error(error.message || '分析失败');
  } finally {
    isAnalyzing.value = false;
  }
};

// 添加元素
const addElement = (
  map: Map<string, DreamElement>,
  name: string,
  type: ElementType,
  dreamId: string
) => {
  const key = `${type}-${name}`;
  if (map.has(key)) {
    const element = map.get(key)!;
    element.frequency++;
    if (!element.dreamIds.includes(dreamId)) {
      element.dreamIds.push(dreamId);
    }
  } else {
    map.set(key, {
      id: key,
      name,
      type,
      frequency: 1,
      dreamIds: [dreamId]
    });
  }
};

// 添加关系
const addRelation = (
  map: Map<string, ElementRelation>,
  source: string,
  target: string,
  dreamId: string
) => {
  const key = [source, target].sort().join('-');
  if (map.has(key)) {
    const relation = map.get(key)!;
    relation.weight++;
    if (!relation.dreamIds.includes(dreamId)) {
      relation.dreamIds.push(dreamId);
    }
  } else {
    map.set(key, {
      source,
      target,
      weight: 1,
      dreamIds: [dreamId]
    });
  }
};

// 渲染 D3.js 图谱
const renderGraph = () => {
  if (!graphContainer.value) {
    console.error('Graph container not found');
    return;
  }

  // 清空容器
  d3.select(graphContainer.value).selectAll('*').remove();

  const width = graphContainer.value.clientWidth || 800;
  const height = 600;

  console.log('Rendering graph:', { width, height, elements: elements.value.length, relations: relations.value.length });

  // 创建 SVG
  svg = d3.select(graphContainer.value)
    .append('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', [0, 0, width, height]);

  // 添加缩放功能
  const g = svg.append('g');

  const zoom = d3.zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.1, 4])
    .on('zoom', (event) => {
      g.attr('transform', event.transform);
    });

  svg.call(zoom as any);

  // 准备数据
  updateGraph(g, width, height);
};

// 更新图谱
const updateGraph = (g: d3.Selection<SVGGElement, unknown, null, undefined>, width: number, height: number) => {
  // 清空现有内容
  g.selectAll('*').remove();

  const nodes = filteredElements.value.map(el => ({
    ...el,
    x: width / 2 + (Math.random() - 0.5) * 200,
    y: height / 2 + (Math.random() - 0.5) * 200
  }));

  const links = filteredRelations.value.map(rel => ({
    source: nodes.find(n => n.name === rel.source)!,
    target: nodes.find(n => n.name === rel.target)!,
    weight: rel.weight
  })).filter(link => link.source && link.target);

  console.log('Graph data:', { nodes: nodes.length, links: links.length });

  // 如果没有节点，直接返回
  if (nodes.length === 0) {
    console.warn('No nodes to render');
    return;
  }

  // 创建力导向模拟 - 移除 .id() 因为我们已经传递了节点对象
  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links)
      .distance(100)
      .strength(0.5))
    .force('charge', d3.forceManyBody().strength(-300))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(40));

  // 绘制连线
  const link = g.append('g')
    .selectAll('line')
    .data(links)
    .join('line')
    .attr('stroke', 'rgba(255, 255, 255, 0.3)')
    .attr('stroke-width', (d: any) => Math.sqrt(d.weight) * 2);

  // 绘制节点
  const node = g.append('g')
    .selectAll('g')
    .data(nodes)
    .join('g')
    .call(d3.drag<any, any>()
      .on('start', dragstarted)
      .on('drag', dragged)
      .on('end', dragended) as any);

  // 节点圆圈
  node.append('circle')
    .attr('r', (d: any) => Math.max(15, Math.min(30, d.frequency * 5)))
    .attr('fill', (d: any) => typeColors[d.type])
    .attr('stroke', '#fff')
    .attr('stroke-width', 2)
    .style('cursor', 'pointer')
    .on('click', (event: any, d: any) => {
      event.stopPropagation();
      selectedElement.value = d;
    })
    .on('mouseover', function() {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('stroke-width', 4);
    })
    .on('mouseout', function() {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('stroke-width', 2);
    });

  // 节点文字
  node.append('text')
    .text((d: any) => d.name)
    .attr('text-anchor', 'middle')
    .attr('dy', '.35em')
    .attr('font-size', '12px')
    .attr('fill', '#fff')
    .attr('font-weight', 'bold')
    .style('pointer-events', 'none')
    .style('user-select', 'none');

  // 更新位置
  simulation.on('tick', () => {
    link
      .attr('x1', (d: any) => d.source.x)
      .attr('y1', (d: any) => d.source.y)
      .attr('x2', (d: any) => d.target.x)
      .attr('y2', (d: any) => d.target.y);

    node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
  });
};

// 拖拽事件
function dragstarted(event: any) {
  if (!event.active) simulation.alphaTarget(0.3).restart();
  event.subject.fx = event.subject.x;
  event.subject.fy = event.subject.y;
}

function dragged(event: any) {
  event.subject.fx = event.x;
  event.subject.fy = event.y;
}

function dragended(event: any) {
  if (!event.active) simulation.alphaTarget(0);
  event.subject.fx = null;
  event.subject.fy = null;
}

// 按类型筛选
const filterByType = (type: ElementType | null) => {
  selectedType.value = type;
  selectedElement.value = null;
  if (hasGraphData.value && graphContainer.value) {
    const g = svg.select('g');
    const width = graphContainer.value.clientWidth;
    const height = 600;
    updateGraph(g, width, height);
  }
};

// 辅助函数
const getTypeLabel = (type: ElementType) => {
  const labels = { person: '人物', place: '地点', object: '物品', action: '动作' };
  return labels[type];
};

const getTagType = (type: ElementType) => {
  const types = { person: 'danger', place: 'success', object: 'warning', action: 'info' };
  return types[type] as any;
};

const getDreamTitle = (dreamId: string) => {
  const dream = dreams.value.find(d => d.id === dreamId);
  if (!dream) return '未知梦境';
  const preview = dream.content.substring(0, 30);
  return preview + (dream.content.length > 30 ? '...' : '');
};

const goToDream = (dreamId: string) => {
  router.push(`/dream/${dreamId}`);
};

// 生命周期
onMounted(() => {
  if (hasGraphData.value) {
    renderGraph();
  }
});

onBeforeUnmount(() => {
  if (simulation) {
    simulation.stop();
  }
});

watch(() => dreams.value.length, () => {
  if (dreams.value.length === 0) {
    elements.value = [];
    relations.value = [];
  }
});
</script>

<style scoped lang="scss">
.dream-graph-container {
  width: 100%;
  padding: 20px;

  .graph-card {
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

    .graph-content {
      .control-panel {
        margin-bottom: 20px;
      }

      .graph-stats {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;

        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 12px 20px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          min-width: 100px;
          cursor: pointer;
          transition: all 0.3s ease;
          border: 2px solid transparent;

          &:hover {
            background: rgba(255, 255, 255, 0.15);
            transform: translateY(-2px);
          }

          &.active {
            border-color: rgba(255, 255, 255, 0.5);
            background: rgba(255, 255, 255, 0.2);
          }

          .stat-label {
            font-size: 12px;
            color: rgba(255, 255, 255, 0.7);
            margin-bottom: 4px;
          }

          .stat-value {
            font-size: 24px;
            font-weight: 600;
            color: #fff;

            &.person { color: #FF6B9D; }
            &.place { color: #4ECDC4; }
            &.object { color: #FFD93D; }
            &.action { color: #95E1D3; }
          }
        }
      }

      .graph-wrapper {
        position: relative;
        display: flex;
        gap: 20px;

        .graph-svg-container {
          flex: 1;
          background: rgba(0, 0, 0, 0.2);
          border-radius: 12px;
          overflow: hidden;
          min-height: 600px;
        }

        .detail-panel {
          width: 300px;
          background: rgba(255, 255, 255, 0.15);
          backdrop-filter: blur(10px);
          border-radius: 12px;
          padding: 20px;
          border: 1px solid rgba(255, 255, 255, 0.2);

          .detail-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.2);

            h4 {
              margin: 0;
              font-size: 18px;
              color: #fff;
            }
          }

          .detail-content {
            .detail-item {
              margin-bottom: 16px;

              .label {
                display: block;
                font-size: 12px;
                color: rgba(255, 255, 255, 0.7);
                margin-bottom: 8px;
              }

              .value {
                font-size: 16px;
                color: #fff;
                font-weight: 600;
              }

              .dream-list {
                max-height: 300px;
                overflow-y: auto;

                .dream-item {
                  display: flex;
                  align-items: center;
                  gap: 8px;
                  padding: 8px;
                  background: rgba(255, 255, 255, 0.1);
                  border-radius: 8px;
                  margin-bottom: 8px;
                  cursor: pointer;
                  transition: all 0.2s ease;
                  font-size: 14px;
                  color: rgba(255, 255, 255, 0.9);

                  &:hover {
                    background: rgba(255, 255, 255, 0.2);
                    transform: translateX(4px);
                  }

                  span {
                    flex: 1;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                  }
                }
              }
            }
          }
        }
      }

      .graph-footer {
        margin-top: 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 16px;

        .graph-legend {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;

          .legend-item {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            color: rgba(255, 255, 255, 0.8);

            .legend-color {
              width: 16px;
              height: 16px;
              border-radius: 50%;

              &.person { background: #FF6B9D; }
              &.place { background: #4ECDC4; }
              &.object { background: #FFD93D; }
              &.action { background: #95E1D3; }
            }
          }
        }

        .graph-tips {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.6);
        }
      }
    }
  }
}

.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.slide-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

@media (max-width: 1200px) {
  .dream-graph-container {
    .graph-card {
      .graph-content {
        .graph-wrapper {
          flex-direction: column;

          .detail-panel {
            width: 100%;
          }
        }
      }
    }
  }
}

@media (max-width: 768px) {
  .dream-graph-container {
    padding: 10px;

    .graph-card {
      .graph-content {
        .graph-stats {
          gap: 8px;

          .stat-item {
            min-width: 80px;
            padding: 10px 16px;
          }
        }

        .graph-wrapper {
          .graph-svg-container {
            min-height: 400px;
          }
        }

        .graph-footer {
          flex-direction: column;
          align-items: flex-start;
        }
      }
    }
  }
}
</style>
