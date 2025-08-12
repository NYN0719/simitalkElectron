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
    name: 'download',
    component: () => import('../views/downView.vue')
  },
  {
    path: '/details/:id',
    name: 'details',
    component: () => import('../views/detailsView.vue')
  },
  {
    path: '/shareMedia',
    name: 'shareMedia',
    component: () => import('../views/shareMedia.vue')
  },
  {
    path: '/shareFile',
    name: 'shareFile',
    component: () => import('../views/shareFile.vue')
  },
  {
    path: '/shareArcitle',
    name: 'shareArcitle',
    component: () => import('../views/shareArcitle.vue')
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router 