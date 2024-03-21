<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAsyncData } from '@/api'
import { displacementEncrypt } from '@/common/utils/encrypt'
const account = ref('18800106053')
const password = ref('923229780wc')
const checked1 = ref(false)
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
}

const toPath = path => {
	router.push({ name: path })
}
</script>

<template>
	<div class="P-login">
		<img src="../../assets/images/logo.png" class="logo" />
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
		<div class="ipt-con">
			<el-checkbox v-model="checked1"></el-checkbox>
			<p>我已阅读并同意私米<a href="">《用户服务协议》</a>、<a href="">《隐私政策》</a>并清楚的了解私米的使用条例</p>
		</div>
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
