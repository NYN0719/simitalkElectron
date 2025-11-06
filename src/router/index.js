import { createRouter, createWebHistory } from 'vue-router'
import { getUserShareInfo } from '@/api/home'

const routes = [
  {
    path: '/',
    name: 'homeView',
    component: () => import('../views/chainless/homeView.vue')
  }
  ,
  {
    path: '/appdownload',
    name: 'appdownload',
    component: () => import('../views/chainless/downView.vue')
  },
  {
    path: '/articledetail/:id',
    name: 'articledetail',
    component: () => import('../views/chainless/detailsView.vue')
  },
  {
    path: '/sharePreview',
    name: 'sharePreview',
    component: () => import('../views/sharePreview.vue')
  },
  {
    path:'/communityAdmin',
    name: 'communityAdmin',
    component: () => import('../views/chainless/communityAdmin.vue')
  },
  {
    path:'/communityList/:type?',
    name: 'communityList',
    component: () => import('../views/chainless/communityList.vue')
  },
  {
    path: '/overView',
    name: 'overView',
    component: () => import('../views/overView.vue')
  },
  {
    path: '/personal/:id',
    name: 'personalCenter',
    component: () => import('../views/personalCenter.vue')
  },
  {
    path: '/sharetarget',
    name: 'sharetarget',
    component: () => import('../views/shareToUser.vue'),
    beforeEnter: async (to, from, next) => {
      try {
        let id = to.query?.id
        if (!id && typeof window !== 'undefined') {
          const match = window.location.href.match(/[?&]id=([^&#]*)/)
          if (match) id = match[1]
        }
        if (!id) {
          return next()
        }
        const res = await getUserShareInfo(id)
        
        const contentType = res?.data?.content?.contentType
        const contentData = res?.data?.content
        
        // 当contentType为none或API返回异常数据时，都跳转到外部下载页面
        if (contentType === 'none' || !contentType || !res?.data?.content) {
          // window.location.href = 'https://simitalk.top/appdownload'
          window.open('https://simitalk.top/appdownload', '_blank')
          return
        }
        return next()
      } catch (e) {
        return next()
      }
    }
  }
]

const router = createRouter({
  history: createWebHistory('/h5/community/chainless'),
  routes
})

export default router 