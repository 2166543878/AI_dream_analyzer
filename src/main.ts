import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import './assets/styles/main.scss'

console.log('🚀 开始初始化应用...')

try {
  const app = createApp(App)
  const pinia = createPinia()

  console.log('✅ Vue 应用创建成功')

  // 注册所有 Element Plus 图标
  for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
  }

  console.log('✅ Element Plus 图标注册成功')

  app.use(pinia)
  console.log('✅ Pinia 注册成功')

  app.use(router)
  console.log('✅ Router 注册成功')

  app.use(ElementPlus)
  console.log('✅ Element Plus 注册成功')

  app.mount('#app')
  console.log('✅ 应用挂载成功')
} catch (error) {
  console.error('❌ 应用初始化失败:', error)
  document.body.innerHTML = `
    <div style="padding: 20px; font-family: Arial, sans-serif;">
      <h1 style="color: red;">应用加载失败</h1>
      <p><strong>错误信息:</strong> ${error.message}</p>
      <p><strong>错误堆栈:</strong></p>
      <pre style="background: #f5f5f5; padding: 10px; overflow: auto;">${error.stack}</pre>
    </div>
  `
}
