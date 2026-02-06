import { createRouter, createWebHashHistory } from 'vue-router'
import Start from '@/views/start/start.vue'
import Home from '@/views/home/home.vue'
import Search from '@/views/searchWindow.vue';
import sessionHistory from '../views/sessionHistory.vue';
import MediaPreview from '@/views/MediaPreview.vue';
import QrCodePreview from '@/views/QrCodePreview.vue';
import VoiceCall from '@/views/voiceCall.vue';
import SetupWindow from '@/views/SetupWindow.vue';
import ChatMessagesPreview from '@/views/ChatMessagesPreview.vue';
import TrayHover from '@/views/TrayHover.vue';
import groupNameCard from '@/views/groupNameCard.vue';
import SystemNoticeInfo from '@/views/systemNoticeInfo.vue';
import Community from '@/views/community.vue';
import CommunityManage from '@/views/communityManage.vue';
import CommunityList from '@/views/communityList.vue';
const routes = [
	{ path: '/', name: 'start', component: Start, exact: true },
	{ path: '/login', name: 'login', component: Start, exact: true },
	{ path: '/home', name: 'home', component: Home, exact: true },
	{ path: '/chatWindow', name: 'chatWindow', component: () => import('@/views/chatWindow.vue'), exact: true },
	{ path: '/searchWindow', name: 'searchWindow', component: Search, exact: true },
	{ path: '/sessionHistory', name: 'sessionHistory', component: sessionHistory, exact: true },
	// 空hash，则跳转至Login页面
	// { path: '', redirect: 'login' },
	// 未匹配，则跳转至404页面
	{ path: '/:pathMatch(.*)', redirect: 'start' },
	// 添加预览页面路由
	{
		path: '/preview',
		name: 'Preview',
		component: MediaPreview,
		exact: true
	},
	// 添加二维码预览页面路由
	{
		path: '/QrCodePreview',
		name: 'QrCodePreview',
		component: QrCodePreview,
		exact: true
	},
	// 添加群名片预览页面路由
	{
		path: '/groupNameCard',
		name: 'groupNameCard',
		component: groupNameCard,
		exact: true
	},
	{
		path: '/voiceCall',
		name: 'voiceCall',
		component: VoiceCall,
	},
	// 添加设置窗口路由
	{
		path: '/setup',
		name: 'Setup',
		component: SetupWindow,
		exact: true
	},
	// 添加添加好友窗口路由
	{
		path: '/addFriend',
		name: 'AddFriend',
		component: () => import('@/views/addFriendWindow.vue'),
		exact: true
	},
	// 添加群管理窗口路由
	{
		path: '/groupManagement',
		name: 'GroupManagement',
		component: () => import('@/views/GroupManagement.vue'),
		exact: true
	},
	// 添加聊天记录预览窗口路由
	{
		path: '/chatPreview',
		name: 'ChatPreview',
		component: ChatMessagesPreview,
	},
	// 添加托盘悬停窗口路由
	// 添加通讯录管理窗口路由
	{
		path: '/addressBook',
		name: 'AddressBook',
		component: () => import('@/views/AddressBook.vue'),
		exact: true
	},
	{
		path: '/tray-hover',
		name: 'TrayHover',
		component: TrayHover,
		exact: true
	},
	{
		path: '/systemNoticeInfo',
		name: 'SystemNoticeInfo',
		component: SystemNoticeInfo,
		exact: true
	},
	{
		path: '/announcement',
		name: 'Announcement',
		component: () => import('@/views/announcementWindow.vue'),
		exact: true
	},
	// 添加好友通知窗口路由
	{
		path: '/friendNotice',
		name: 'FriendNotice',
		component: () => import('@/views/friendNoticeWindow.vue'),
		exact: true
	},
	// 举报
	{
		path: '/report',
		name: 'Report',
		component: () => import('@/views/reportNoticeWindow.vue'),
		exact: true
	},
	// H5转发窗口
	{
		path: '/h5Forward',
		name: 'H5Forward',
		component: () => import('@/views/h5ForwardWindow.vue'),
		exact: true
	},
	// 新消息管理窗口路由
	{
		path: '/newMessageManage',
		name: 'NewMessageManage',
		component: () => import('@/views/newMessageManageWindow.vue'),
		exact: true
	},
	// 社区页面路由
	{
		path: '/community',
		name: 'Community',
		component: Community,
		exact: true
	},
	{
		path: '/communityManage',
		name: 'CommunityManage',
		component: CommunityManage,
		exact: true
	},
	{
		path: '/communityList',
		name: 'CommunityList',
		component: CommunityList,
		exact: true
	},
	// 收藏窗口路由
	{
		path: '/collect',
		name: 'Collect',
		component: () => import('@/views/collectWindow.vue'),
		exact: true
	},
	// 群文件
	{
		path: '/groupFiles',
		name: 'GroupFiles',
		component: () => import('@/views/groupFiles.vue'),
		exact: true
	},
]

const router = createRouter({
	history: createWebHashHistory(),
	routes,
})

export default router
