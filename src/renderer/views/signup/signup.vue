<script setup>
import { ref, getCurrentInstance } from 'vue'
import { useRouter } from 'vue-router'
import intlTelCode from 'intl-tel-code'
import { md5 } from 'js-md5'

import { useAsyncData } from '@/api'
import { setState, getState } from '@/store'
import { displacementEncrypt } from '@/common/utils/encrypt'
import init from '@/common/utils/init'

import sendCode from '@/components/sendCode.vue'
import privacyCheck from '@/components/privacycheck.vue'

const { proxy } = getCurrentInstance()
const $message = proxy?.$message
const account = ref('')
const smsCode = ref('')
const password = ref('')
const countryCode = ref('86')
const privacyChecked = ref(false)

// router钩子，返回路由器实例
const router = useRouter()

const onSignup = async () => {
	// 注册
	if (!privacyChecked.value) {
		//是否勾选了隐私协议
		$message.error('请勾选隐私协议和用户协议')
		return
	}
	const phoneNumberRegex = /^\d{10,12}$/
	if (!phoneNumberRegex.test(account.value)) {
		//判断手机号是否合法
		$message.error('手机号格式不正确，请重新输入！')
		return
	}
	if (smsCode.value.length !== 6) {
		//判断验证码是否是6位
		$message.error('验证码不正确，请重新输入！')
		return
	}
	if (password.value.length < 6) {
		//判断密码是否合法w
		$message.error('至少6位密码，请重新输入！')
		return
	}
	const reData = {
		countryCode: countryCode.value,
		userAccount: displacementEncrypt(account.value),
		userPassWord: md5(password.value),
		smsCode: smsCode.value,
	}
	let registerObj = await useAsyncData('userRegisterByChainless', reData)
	console.log('registerObj===>', registerObj)
	if (registerObj.resultCode == 200) {
		$message({
			message: registerObj.resultDesc,
			type: 'success',
		})

		//注册成功，存储token及用户信息
		const global = await getState()
		let newGlobal = Object.assign({}, global)
		newGlobal.token = registerObj.content.token
		newGlobal.refreshToken = registerObj.content.refreshToken
		newGlobal.userInfo = registerObj.content.data
		setState(newGlobal, 'state')
		//存储用户信息到本地localStorage
		localStorage.setItem('global', JSON.stringify(newGlobal))
		//初始化
		init()
		//跳转首页
		router.push({ name: 'home' })
	} else {
		$message({
			message: registerObj.resultDesc,
			type: 'warning',
		})
	}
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
			<el-input v-model="account" maxlength="11" placeholder="请输入手机号">
				<template #prefix>
					<el-icon><Iphone /></el-icon>
					<el-select v-model="countryCode" size="small" placeholder="Select" style="width: 60px">
						<el-option v-for="item in intlTelCode" :key="item.code" :label="item.code" :value="item.code">
							<span style="float: left">{{ `+${item.code}` }}</span>
							<span style="float: right; color: var(--el-text-color-secondary); font-size: 13px">{{ item.cn }}</span>
						</el-option>
					</el-select>
				</template>
			</el-input>
		</div>
		<div class="ipt-con">
			<el-input v-model="smsCode" maxlength="6" placeholder="请输入验证码">
				<template #prefix>
					<el-icon><Message /></el-icon>
				</template>
				<template #suffix>
					<send-code :phone="account" :type="1" :countryCode="countryCode"></send-code>
				</template>
			</el-input>
		</div>
		<div class="ipt-con">
			<el-input v-model="password" type="password" placeholder="请输入至少6位新密码" show-password>
				<template #prefix>
					<el-icon><Unlock /></el-icon>
				</template>
			</el-input>
		</div>
		<div class="ipt-con">
			<el-button style="width: 100%" @click="onSignup">注册</el-button>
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
