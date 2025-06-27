import { createRouter, createWebHistory } from 'vue-router'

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
  }
]

const router = createRouter({
  history: createWebHistory('/share/'),
  routes
})

export default router 