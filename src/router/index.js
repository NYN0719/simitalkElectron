import { createRouter, createWebHistory,createWebHashHistory } from 'vue-router'
import { getUserShareInfo } from '@/api/home'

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
    component: () => import('../views/shareToUser.vue'),
    beforeEnter: async (to, from, next) => {
      console.log('[ROUTER DEBUG] beforeEnter triggered, to=', to.path, 'query=', to.query)
      try {
        let id = to.query?.id
        console.log('[ROUTER DEBUG] initial id from query:', id)
        if (!id && typeof window !== 'undefined') {
          const match = window.location.href.match(/[?&]id=([^&#]*)/)
          if (match) id = match[1]
          console.log('[ROUTER DEBUG] id from URL match:', id)
        }
        if (!id) {
          console.log('[ROUTER DEBUG] no id found, continuing')
          return next()
        }
        console.log('[ROUTER DEBUG] calling getUserShareInfo with id:', id)
        const res = await getUserShareInfo(id)
        console.log('[ROUTER DEBUG] API response:', res?.data?.content?.contentType)
        console.log('[ROUTER DEBUG] Full API response:', res)
        const contentType = res?.data?.content?.contentType
        const contentData = res?.data?.content
        
        // 当contentType为none或API返回异常数据时，都跳转到download页面
        if (contentType === 'none' || !contentType || !res?.data?.content) {
          console.log('[ROUTER DEBUG] contentType invalid, redirecting all devices to download')
          console.log('[ROUTER DEBUG] contentData:', contentData)
          console.log('[ROUTER DEBUG] sareText value:', contentData?.sareText)
          console.log('[ROUTER DEBUG] userNick value:', contentData?.userNick)
          console.log('[ROUTER DEBUG] userHeadUrl value:', contentData?.userHeadUrl)
          return next({ 
            path: '/download', 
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
  history: createWebHashHistory(),
  routes
})

export default router 