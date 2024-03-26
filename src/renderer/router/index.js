import { createRouter, createWebHashHistory } from 'vue-router'
import Start from '@/views/start/start.vue'
import Login from '@/views/login/login.vue'
import Home from '@/views/home/home.vue'
import Signup from '@/views/signup/signup.vue'

const routes = [
	{ path: '/', name: 'start', component: Start, exact: true },
	{ path: '/login', name: 'login', component: Login, exact: true },
	{ path: '/home', name: 'home', component: Home, exact: true },
	{ path: '/signup', name: 'signup', component: Signup, exact: true },
	// 空hash，则跳转至Login页面
	// { path: '', redirect: 'login' },
	// 未匹配，则跳转至404页面
	{ path: '/:pathMatch(.*)', redirect: 'login' },
]

const router = createRouter({
	history: createWebHashHistory(),
	routes,
})

export default router
