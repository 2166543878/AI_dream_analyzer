<template>
  <el-config-provider :locale="zhCn">
    <div id="app" :class="{ 'dark-mode': isDark }">
      <!-- 认证对话框 -->
      <el-dialog
        v-model="showAuthDialog"
        title="欢迎使用 AI 梦境记录器"
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        :show-close="false"
        width="400px"
      >
        <el-form @submit.prevent="handleAuth">
          <el-form-item label="设置主密码">
            <el-input
              v-model="password"
              type="password"
              placeholder="请设置或输入主密码"
              show-password
              @keyup.enter="handleAuth"
            />
          </el-form-item>
          <el-alert
            v-if="authError"
            :title="authError"
            type="error"
            :closable="false"
            style="margin-bottom: 15px"
          />
          <el-button type="primary" @click="handleAuth" :loading="isAuthenticating" style="width: 100%">
            {{ isFirstTime ? '设置密码' : '解锁' }}
          </el-button>
        </el-form>
      </el-dialog>

      <!-- 主应用界面 -->
      <div v-if="isAuthenticated" class="app-container">
        <!-- 顶部导航栏 -->
        <el-header class="app-header">
          <div class="header-content">
            <h1 class="app-title">
              <el-icon><Moon /></el-icon>
              AI 梦境记录器
            </h1>
            <el-menu
              :default-active="currentRoute"
              mode="horizontal"
              :ellipsis="false"
              @select="handleMenuSelect"
            >
              <el-menu-item index="/">
                <el-icon><HomeFilled /></el-icon>
                <span>首页</span>
              </el-menu-item>
              <el-menu-item index="/record">
                <el-icon><Edit /></el-icon>
                <span>记录梦境</span>
              </el-menu-item>
              <el-menu-item index="/timeline">
                <el-icon><Clock /></el-icon>
                <span>时间轴</span>
              </el-menu-item>
              <el-menu-item index="/settings">
                <el-icon><Setting /></el-icon>
                <span>设置</span>
              </el-menu-item>
            </el-menu>
          </div>
        </el-header>

        <!-- 主内容区 -->
        <el-main class="app-main">
          <router-view v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </el-main>
      </div>
    </div>
  </el-config-provider>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useDreamStore } from './stores/dream';
import { useSettingsStore } from './stores/settings';
import { storageService } from './services/storage.service';
import zhCn from 'element-plus/dist/locale/zh-cn.mjs';
import {
  Moon,
  HomeFilled,
  Edit,
  Clock,
  Setting
} from '@element-plus/icons-vue';

const router = useRouter();
const route = useRoute();
const dreamStore = useDreamStore();
const settingsStore = useSettingsStore();

const showAuthDialog = ref(true);
const password = ref('');
const authError = ref('');
const isAuthenticating = ref(false);
const isFirstTime = ref(false);
const isAuthenticated = computed(() => dreamStore.isAuthenticated);
const isDark = computed(() => settingsStore.theme === 'dark');
const currentRoute = computed(() => route.path);

onMounted(async () => {
  // 检查是否首次使用
  isFirstTime.value = !(await storageService.hasMasterPassword());
  await settingsStore.loadSettings();
});

const handleAuth = async () => {
  if (!password.value) {
    authError.value = '请输入密码';
    return;
  }

  isAuthenticating.value = true;
  authError.value = '';

  try {
    const success = await dreamStore.authenticate(password.value);
    if (success) {
      showAuthDialog.value = false;
    } else {
      authError.value = '密码错误，请重试';
    }
  } catch (error: any) {
    authError.value = error.message || '认证失败';
  } finally {
    isAuthenticating.value = false;
  }
};

const handleMenuSelect = (index: string) => {
  router.push(index);
};
</script>

<style scoped lang="scss">
#app {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 0 20px;
  height: 70px;
  display: flex;
  align-items: center;
}

.header-content {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.app-title {
  font-size: 24px;
  font-weight: bold;
  color: #667eea;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
}

.app-main {
  flex: 1;
  padding: 20px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 10px;
    height: auto;
  }

  .header-content {
    flex-direction: column;
    gap: 10px;
  }

  .app-title {
    font-size: 20px;
  }
}
</style>
