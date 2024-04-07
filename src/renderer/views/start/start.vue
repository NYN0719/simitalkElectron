<!-- 判断是否登录 两个token是否失效， -->
<script setup>
import { useRouter } from 'vue-router'
import { getState } from '@/store'
import judgeRefreshToken from '@/common/utils/judgeToken'
import refreshToken from '@/common/utils/refreshToken'
import getHeader from '@/common/utils/getHeader'

const { ipcRenderer } = window.electron
const router = useRouter()

const checkToken = async () => {
	const global = await getState()
	console.log('global===>', global)
	if (judgeRefreshToken(global.token)) {
		//访问token已过期
		const refreshTokenObj = await refreshToken()
		console.log('refreshTokenObj==>', refreshTokenObj)
	} else {
		router.push({ name: 'home', replace: true })
	}
}

//测试socket
const testSocket = async () => {
	const headers = await getHeader({}, 'socket')
	ipcRenderer.send('createWebSocket', { headers })
}
testSocket()
checkToken()
</script>
<template>
	<div class="start">
		<img src="@/assets/images/logo.png" alt="" class="logo" />
		<p class="app-name">CLChat</p>
	</div>
</template>
<style scoped lang="less">
.start {
	width: 100%;
	height: 100%;
	position: absolute;
	top: 0;
	bottom: 0;
	background: linear-gradient(45deg, #d66524, #fe9c23);
	display: flex;
	align-items: center;
	justify-content: center;
	flex-direction: column;
	.logo {
		width: 128px;
		height: 128px;
		margin-bottom: 12px;
	}
	.app-name {
		font-size: 44px;
		color: #fff;
	}
}
</style>
