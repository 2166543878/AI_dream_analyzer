<template>
  <div class="settings-container">
    <el-card class="settings-card">
      <template #header>
        <h2>应用设置</h2>
      </template>

      <el-form label-width="120px">
        <!-- API 密钥配置 -->
        <el-form-item label="API 密钥">
          <el-input
            v-model="apiKey"
            type="password"
            placeholder="请输入硅基流动平台 API 密钥"
            show-password
          />
          <div class="form-tip">
            <el-text type="info" size="small">
              请在
              <el-link href="https://cloud.siliconflow.cn" target="_blank" type="primary">
                硅基流动平台
              </el-link>
              获取 API 密钥
            </el-text>
          </div>
          <div v-if="hasEnvApiKey" class="form-tip">
            <el-alert
              title="已从环境变量加载 API 密钥"
              type="success"
              :closable="false"
              show-icon
            >
              <template #default>
                您可以在 .env 文件中配置 VITE_SILICONFLOW_API_KEY，或在此处手动输入密钥覆盖环境变量配置。
              </template>
            </el-alert>
          </div>
        </el-form-item>

        <!-- 保存按钮 -->
        <el-form-item>
          <el-button type="primary" @click="saveSettings" :loading="isSaving">
            保存设置
          </el-button>
          <el-button @click="testApiKey" :loading="isTesting">
            测试连接
          </el-button>
        </el-form-item>

        <el-divider />

        <!-- 数据管理 -->
        <el-form-item label="数据管理">
          <el-space direction="vertical">
            <el-button @click="exportData">导出数据</el-button>
            <el-button type="danger" @click="clearAllData">清除所有数据</el-button>
          </el-space>
        </el-form-item>

        <el-divider />

        <!-- 关于 -->
        <el-form-item label="关于">
          <div class="about-info">
            <p><strong>AI 梦境记录器</strong></p>
            <p>版本: 1.0.0</p>
            <p>一款集神秘学、心理学与创意写作为一体的梦境记录与解析应用</p>
          </div>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useSettingsStore } from '../stores/settings';
import { aiService } from '../services/ai.service';
import { ElMessage, ElMessageBox } from 'element-plus';

const settingsStore = useSettingsStore();

const apiKey = ref('');
const isSaving = ref(false);
const isTesting = ref(false);

// 检查是否从环境变量加载了 API 密钥
const hasEnvApiKey = computed(() => {
  const envKey = import.meta.env.VITE_SILICONFLOW_API_KEY;
  return !!envKey && !settingsStore.settings?.apiKey;
});

onMounted(async () => {
  await settingsStore.loadSettings();
  if (settingsStore.settings?.apiKey) {
    apiKey.value = settingsStore.settings.apiKey;
  } else if (import.meta.env.VITE_SILICONFLOW_API_KEY) {
    // 如果环境变量中有密钥，显示提示但不显示密钥内容
    apiKey.value = '';
  }
});

const saveSettings = async () => {
  if (!apiKey.value.trim()) {
    ElMessage.warning('请输入 API 密钥');
    return;
  }

  isSaving.value = true;
  try {
    await settingsStore.saveApiKey(apiKey.value);
    ElMessage.success('设置保存成功');
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败');
  } finally {
    isSaving.value = false;
  }
};

const testApiKey = async () => {
  // 如果没有输入密钥，使用当前有效的密钥（可能来自环境变量）
  const keyToTest = apiKey.value.trim() || settingsStore.currentApiKey;

  if (!keyToTest) {
    ElMessage.warning('请先输入 API 密钥或在 .env 文件中配置');
    return;
  }

  isTesting.value = true;
  try {
    aiService.setApiKey(keyToTest);
    // 简单测试：尝试解析一个简短的梦境
    await aiService.analyzeDream('我梦见了一只猫');
    ElMessage.success('API 密钥有效，连接成功');
  } catch (error: any) {
    ElMessage.error('API 密钥无效或连接失败: ' + error.message);
  } finally {
    isTesting.value = false;
  }
};

const exportData = () => {
  ElMessage.info('导出功能开发中...');
};

const clearAllData = async () => {
  try {
    await ElMessageBox.confirm(
      '此操作将清除所有梦境数据，且无法恢复。是否继续？',
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );

    // 清除数据逻辑
    localStorage.clear();
    ElMessage.success('数据已清除，请刷新页面');
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  } catch {
    // 用户取消
  }
};
</script>

<style scoped lang="scss">
.settings-container {
  max-width: 800px;
  margin: 0 auto;
}

.settings-card {
  background: rgba(255, 255, 255, 0.95);

  h2 {
    margin: 0;
  }
}

.form-tip {
  margin-top: 8px;
}

.about-info {
  p {
    margin: 8px 0;
    color: #666;
  }

  strong {
    color: #333;
    font-size: 16px;
  }
}
</style>
