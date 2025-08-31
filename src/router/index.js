import { createRouter, createWebHistory } from 'vue-router'
import { getUserShareInfo } from '@/api/home'

const routes = [
  {
    path: '/',
    name: 'homeView',
    component: () => import('../views/homeView.vue')
  }
  ,
  {
    path: '/appdownload',
    name: 'appdownload',
    component: () => import('../views/downView.vue')
  },
  {
    path: '/download',
    redirect: '/appdownload'
  },
  {
    path: '/articledetail/:id',
    name: 'articledetail',
    component: () => import('../views/detailsView.vue')
  },
  {
    path: '/sharePreview',
    name: 'sharePreview',
    component: () => import('../views/sharePreview.vue')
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
        
        // 当contentType为none或API返回异常数据时，都跳转到download页面
        if (contentType === 'none' || !contentType || !res?.data?.content) {
          
          return next({ 
            path: '/appdownload', 
            query: { 
              ct: 'none',
              shareText: contentData?.sareText || '',
              userNick: contentData?.userNick || '',
              userHeadUrl: contentData?.userHeadUrl || ''
            }, 
            replace: true 
          })
        }
        return next()
      } catch (e) {
        return next()
      }
    }
  }
]

const router = createRouter({
  history: createWebHistory('/h5/community/chainless/'),
  routes
})

export default router 