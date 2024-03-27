<script setup>
import { ref, inject } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

import { useGlobal } from '@/store'
import { useAsyncData } from '@/api'
import { displacementEncrypt } from '@/common/utils/encrypt'

import privacyCheck from '@/components/privacycheck.vue'
const account = ref('18800106053')
const password = ref('923229780wc')
const privacyChecked = ref(false)

// router钩子，返回路由器实例
const router = useRouter()

// 登录
const onLogin = async () => {
	const reData = {
		userName: displacementEncrypt(account.value),
		password: password.value,
	}
	let loginObj = await useAsyncData('userLoginByChainless', reData)
	console.log('loginObj===>', loginObj)
	if (loginObj.resultCode == '345') {
		//未注册
		showMyAlert()
	} else if (loginObj.resultCode == '200') {
		//登录成功，存储token及用户信息 跳转主页
		const { state: global, updateState } = useGlobal()
		let newGlobal = Object.assign({}, global)
		newGlobal.token = loginObj.content.token
		newGlobal.refreshToken = loginObj.content.refreshToken
		newGlobal.userInfo = loginObj.content.data
		updateState(newGlobal)
		console.log('newGlobal==>', newGlobal)
		router.push({ name: 'home', replace: true })
	} else {
		ElMessage.error(loginObj.resultDesc)
	}
}

const toPath = path => {
	router.push({ name: path })
}
const getPrivacyChecked = e => {
	privacyChecked.value = e
}

// const popupData = ref({
// 	popupTitle: '手机号未注册',
// 	popupMessage: '我们没有查询到您的手机号请您根据 提示进行注册',
// 	confirmText: '去注册',
// 	callback: () => {
// 		console.log(111)
// 	},
// })
// const { showAlert } = inject('globalPopup')
const showMyAlert = () => {
	// showAlert(
	// 	'这是一个全局提示框',
	// 	() => {
	// 		console.log('用户点击了确认')
	// 	},
	// 	() => {
	// 		console.log('用户点击了取消')
	// 	}
	// )
}
</script>

<template>
	<div class="P-login">
		<img src="@/assets/images/logo.png" class="logo" />
		<p class="app-name">CLChat</p>
		<div class="ipt-con">
			<el-input v-model="account" placeholder="账号">
				<template #prefix>
					<el-icon><Iphone /></el-icon>
				</template>
			</el-input>
		</div>
		<div class="ipt-con">
			<el-input v-model="password" type="password" placeholder="密码" show-password>
				<template #prefix>
					<el-icon><Unlock /></el-icon>
				</template>
			</el-input>
		</div>
		<div class="ipt-con">
			<el-button style="width: 100%" @click="onLogin">登录</el-button>
		</div>
		<div class="ipt-con">
			<el-button text @click="toPath('signup')">注册</el-button>
		</div>
		<div class="ipt-con">
			<el-button text tag="a" href="https://github.com/element-plus/element-plus" target="_blank" rel="noopener noreferrer">
				忘记密码？
			</el-button>
		</div>
		<privacy-check @getPrivacyChecked="getPrivacyChecked"></privacy-check>
	</div>
</template>

<style scoped lang="less">
.P-login {
	position: absolute;
	top: 0;
	bottom: 0;
	width: 100%;
	background: linear-gradient(45deg, #d66524, #fe9c23);
	.logo {
		display: block;
		margin: 50px auto 20px;
		height: 128px;
	}
	.app-name {
		width: 100%;
		text-align: center;
		font-size: 44px;
		margin: 12px 0 24px 0;
		color: #fff;
	}
	.ipt-con {
		margin: 0 auto 20px;
		width: 360px;
		text-align: center;
	}
}
</style>
