// Vue Router 配置
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/Home.vue')
    },
    {
      path: '/record',
      name: 'record',
      component: () => import('../views/DreamRecord.vue')
    },
    {
      path: '/dream/:id',
      name: 'dream-detail',
      component: () => import('../views/DreamDetail.vue')
    },
    {
      path: '/timeline',
      name: 'timeline',
      component: () => import('../views/Timeline.vue')
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../views/Settings.vue')
    }
  ]
});

export default router;
