import { createRouter, createWebHistory,createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'homeView',
    component: () => import('../views/homeView.vue')
  }
  ,
  {
    path: '/download',
    name: 'downloadPage',
    component: () => import('../views/downView.vue')
  },
  {
    path: '/details/:id',
    name: 'details',
    component: () => import('../views/detailsView.vue')
  },
  {
    path: '/sharePreview',
    name: 'sharePreview',
    component: () => import('../views/sharePreview.vue')
  },
  {
    path: '/shareToUser',
    name: 'shareToUser',
    component: () => import('../views/shareToUser.vue')
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router 