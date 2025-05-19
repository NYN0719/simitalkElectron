import { createRouter, createWebHashHistory } from 'vue-router'
import Start from '@/views/start/start.vue'
import Home from '@/views/home/home.vue'
import Search from '@/views/search.vue';

const routes = [
	{ path: '/', name: 'start', component: Start, exact: true },
	{ path: '/home', name: 'home', component: Home, exact: true },
	{ path: '/search', name: 'search', component: Search, exact: true },
	// 空hash，则跳转至Login页面
	// { path: '', redirect: 'login' },
	// 未匹配，则跳转至404页面
	{ path: '/:pathMatch(.*)', redirect: 'start' },
]

const router = createRouter({
	history: createWebHashHistory(),
	routes,
})

export default router
