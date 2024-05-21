<script setup>
import { ref, getCurrentInstance } from 'vue'
import { useRouter } from 'vue-router'
import { md5 } from 'js-md5'

import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'
import { displacementEncrypt } from '@/common/utils/encrypt'
import privacyCheck from '@/components/privacycheck.vue'
import init from '@/common/utils/init'

// router钩子，返回路由器实例
const router = useRouter()

const { proxy } = getCurrentInstance()
const $message = proxy?.$message
// 手机号
const account = ref('18800106053')
// 密码
const password = ref('923229780wc')
//是否勾选隐私协议
const privacyChecked = ref(false)
//弹窗是否展示
const dialogVisible = ref(false)
// 弹窗展示内容
const popupData = ref({
	popupTitle: '手机号未注册',
	popupMessage: '我们没有查询到您的手机号请您根据 提示进行注册',
	confirmText: '去注册',
	callback: () => {
		router.push({ name: 'signup' })
	},
})

// 登录
const onLogin = async () => {
	if (!privacyChecked.value) {
		$message.error('请勾选隐私协议和用户协议')
		return
	}
	const phoneNumberRegex = /^\d{10,12}$/
	if (!phoneNumberRegex.test(account.value)) {
		//判断手机号是否合法
		$message.error('手机号格式不正确，请重新输入！')
		return
	}
	const reData = {
		userName: displacementEncrypt(account.value),
		password: md5(password.value),
	}
	let loginObj = await useAsyncData('userLoginByChainless', reData)
	if (loginObj.resultCode == '345') {
		//未注册
		dialogVisible.value = true
	} else if (loginObj.resultCode == '200') {
		//登录成功，存储token及用户信息 跳转主页
		const global = await getState()
		let newGlobal = Object.assign({}, global)
		newGlobal.token = loginObj.content.token
		newGlobal.refreshToken = loginObj.content.refreshToken
		newGlobal.userInfo = loginObj.content.data
		setState(newGlobal, 'state')
    init(loginObj.content.data.id)
    router.push({ name: 'home', replace: true })
	} else {
		$message.error(loginObj.resultDesc)
	}
}

const toPath = path => {
	router.push({ name: path })
}
const getPrivacyChecked = e => {
	privacyChecked.value = e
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
			<el-button link @click="toPath('signup')">注册</el-button>
		</div>
		<div class="ipt-con">
			<el-button link @click="toPath('signup')"> 忘记密码？ </el-button>
		</div>
		<privacy-check @getPrivacyChecked="getPrivacyChecked"></privacy-check>
		<el-dialog v-model="dialogVisible" :title="popupData.popupTitle">
			<span>{{ popupData.popupMessage }}</span>
			<template #footer>
				<div class="dialog-footer">
					<el-button @click="dialogVisible = false">取消</el-button>
					<el-button type="primary" @click="popupData.callback">
						{{ popupData.confirmText }}
					</el-button>
				</div>
			</template>
		</el-dialog>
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
