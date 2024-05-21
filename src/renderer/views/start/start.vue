<!-- 判断是否登录 两个token是否失效， -->
<script setup>
import { useRouter } from 'vue-router'
import { getState } from '@/store'
import init from '@/common/utils/init'
import judgeRefreshToken from '@/common/utils/judgeToken'
import refreshToken from '@/common/utils/refreshToken'
const router = useRouter()

const checkToken = async () => {
	const global = await getState()
	if (global) {
    if(judgeRefreshToken(global.token)){
      const refreshTokenObj = await refreshToken()
      if(refreshTokenObj.type === 1){
        init(global.userInfo.id)
		    router.push({ name: 'home', replace: true })
      }else if(refreshTokenObj.type === 0){
        router.push({ name: 'login', replace: true })
      }
    }else{
      init(global.userInfo.id)
		  router.push({ name: 'home', replace: true })
    }
	} else {
		router.push({ name: 'login', replace: true })
	}
}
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
