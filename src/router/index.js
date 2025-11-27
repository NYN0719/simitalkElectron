import { createRouter, createWebHistory } from 'vue-router'
import { getUserShareInfo } from '@/api/home'

const routes = [
  {
    path: '/',
    name: 'home',
    alias: ['/overView'],
    component: () => import('../views/overView.vue'),
    // 为了兼容现有代码，添加一个命名路由的重定向处理
    // 当跳转到 homeView 时，实际会跳转到 home（主页）
  },
  // 兼容无链社区的homeView
  {
    path: '/chainless',
    name: 'chainless',
    redirect: (to) => {
      return {
        path: '/communityHome',
        query: { communityId: '1', ...to.query }
      }
    }
  },
  {
    path: '/communityHome',
    name: 'communityHome',
    component: () => import('../views/communityHome/homeView.vue')
  },
  {
    path: '/topic',
    name: 'topic',
    component: () => import('../components/overView/topic.vue')
  },
  {
    path: '/appdownload',
    name: 'appdownload',
    component: () => import('../views/communityHome/downView.vue')
  },
  {
    path: '/articledetail/:id',
    name: 'articledetail',
    component: () => import('../views/communityHome/detailsView.vue')
  },
  {
    path: '/sharePreview',
    name: 'sharePreview',
    component: () => import('../views/sharePreview.vue')
  },
  {
    path:'/communityAdmin',
    name: 'communityAdmin',
    component: () => import('../views/communityHome/communityAdmin.vue')
  },
  {
    path:'/communityList/:type?',
    name: 'communityList',
    component: () => import('../views/communityHome/communityList.vue')
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('../views/communityManage/communityManage.vue')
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
  },
  // 发布页面
  {
    path:'/releaseArticle',
    name: 'releaseArticle',
    component: () => import('../views/releaseArticle.vue')
  },
  // 发布页面--选择群组
  {
    path:'/grounpList',
    name: 'grounpList',
    component: () => import('../views/grounpList.vue')
  },
  // 发布页面--选择社区
  {
    path:'/relesaseCommunityList',
    name: 'relesaseCommunityList',
    component: () => import('../views/relesaseCommunityList.vue')
  },
  // 主页 更多社区
  {
    path:'/moreCommunity',
    name: 'moreCommunity',
    component: () => import('../views/moreCommunity.vue')
  }
]

const router = createRouter({
  history: createWebHistory('/h5/community'),
  routes
})

export default router 