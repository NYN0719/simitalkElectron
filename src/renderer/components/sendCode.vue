<script setup>
import { ref } from 'vue'
import { useAsyncData } from '@/api'
import { displacementEncrypt } from '@/common/utils/encrypt'
import useI18nPath from "@/hook/useI18n";
import SlideVerifyImg  from 'vue3-slide-verify'
import 'vue3-slide-verify/dist/style.css'
import { createMessage } from '@/common/plugins/globalMessage'

import verify01 from '@/assets/images/verify-01.png'
import verify02 from '@/assets/images/verify-02.png'
import verify03 from '@/assets/images/verify-03.png'
import verify04 from '@/assets/images/verify-04.png'

const slideImages = [verify01, verify02, verify03, verify04]


const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps(['phone', 'type', 'countryCode', 'isSignup', 'accountType', 'emailCodeType'])
const btnText = ref(getI18nPath('sendCode'))
const isDisabled = ref(false)
const sendCodeInput = ref('')
const showCaptcha = ref(false)
const emailSessionId = ref('')

function openCaptchaThenSend() {
	if (isDisabled.value) return
	if (!props.phone) {
		createMessage(getI18nPath('phoneErrorTips'))
		return
	}
	
	// 开启拼图滑动验证码
	showCaptcha.value = true
}

const onCaptchaSuccess = () => {
	showCaptcha.value = false
	// 成功提示改为在接口返回200后再提示
	sendCode()
}

const onCaptchaFail = () => {
	createMessage(getI18nPath('VerifyError'))
}

// 仅允许数字，且最多6位
function handleCodeInput(event) {
	const raw = event?.target?.value ?? ''
	sendCodeInput.value = String(raw).replace(/\D/g, '').slice(0, 6)
}

const sendCode = async () => {
	if (props.phone) {
		countdown(60)

		// 判断是邮箱还是手机号
		if (props.accountType === 1) {
			// 邮箱验证码
			// 生成随机的 requestSessionId
			emailSessionId.value = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
			const reData = {
				email: props.phone,
				type: props.emailCodeType || 'register',
				requestSessionId: emailSessionId.value
			}
			let sendEmailCodeObj = await useAsyncData('sendEmailCode', reData)
			console.log('sendEmailCodeObj==>', sendEmailCodeObj)
			if (sendEmailCodeObj?.resultCode === 'ER558') {
				createMessage(getI18nPath('reGetCodeTips'))
			} else if (sendEmailCodeObj?.resultCode === '200') {
				createMessage(getI18nPath('sendSuccess'))
			}
		} else {
			// 手机号验证码
			const reData = {
				type: props.type,
				countryCode: props.countryCode,
				phone: displacementEncrypt(props.phone),
			}
			let sendSmsCodeObj = await useAsyncData('userSendSmsCodeByChainless', reData)
			console.log('sendSmsCodeObj==>', sendSmsCodeObj)
			if (sendSmsCodeObj?.resultCode === 'ER558') {
				createMessage(getI18nPath('reGetCodeTips'))
			} else if (sendSmsCodeObj?.resultCode === '200') {
				createMessage(getI18nPath('sendSuccess'))
			}
		}
	} else {
		createMessage(getI18nPath('phoneErrorTips'))
	}
}

function countdown(second) {
	btnText.value = `${second}s`
	isDisabled.value = true
	let t = setInterval(() => {
		second--
		if (second <= 0) {
			btnText.value = getI18nPath('reSend')
			isDisabled.value = false
			clearInterval(t)
		} else {
			btnText.value = `${second}s`
		}
	}, 1000)
}

// 向父组件暴露方法：获取当前输入的验证码
defineExpose({
	getCode: () => sendCodeInput.value,
	getRequestSessionId: () => emailSessionId.value
})
</script>
<template>
	<div class="sendcode">
		<div class="input-wrapper">
			<input 
				type="text" 
			
				v-model="sendCodeInput" 
				@input="handleCodeInput"
				@keyup.enter="openCaptchaThenSend"
				class="send-code-input"
				maxlength="6"
				inputmode="numeric"
				pattern="\\d*"
			/>
			<div 
				class="clickable-text" 
				:class="{ disabled: isDisabled }"
				:style="{ top: props.isSignup ? '50%' : '50%', right: props.isSignup ? '15px' : '80px' }"
				@click="openCaptchaThenSend"
			>
				{{ btnText }}
			</div>
		</div>
		<el-dialog v-model="showCaptcha" width="360px" :close-on-click-modal="false" destroy-on-close class="no-close-style" align-center>
			<template #header>
				<span>{{ getI18nPath('verifyTittle') }}</span>
			</template>
			<div style="display:flex;justify-content:center;">
				<SlideVerifyImg 
					:w="310" 
					:h="155" 
					:l="42" 
					:r="10"
					:slider-text='getI18nPath("verifyTips")'
					:imgs="slideImages"
					@success="onCaptchaSuccess" 
					@fail="onCaptchaFail" 
				/>
			</div>
		</el-dialog>
	</div>
</template>
<style scoped lang="less">
.input-wrapper {
	position: relative;
	width: 100%;
}

.send-code-input {
	width: 100%;
	// height: 46px;
	border: 1px solid #3D8AF5;
	border-radius: 20px;
	padding: 0 15px;
	font-size: 14px;
	outline: none;
	
	&:focus {
		border-color: #3D8AF5;
	}
	
	&:focus {
		border-color: #3D8AF5;
	}
	
	&::placeholder {
		color: #657787;
		font-size: 16px;
		text-align: left !important;
	}
}

.clickable-text {
	position: absolute;
	right: 80px;
	top: 34%;
	transform: translateY(-50%);
	color: #3D8AF5;
	font-size: 16px;
	cursor: pointer;
	user-select: none;
	pointer-events: auto;
	
	&.disabled {
		color: #c0c4cc;
		cursor: not-allowed;
		pointer-events: none;
	}
}
:deep(.no-close-style) .el-dialog__headerbtn {
	position: absolute !important;
	top: 8px !important;
	right: 12px !important;
	z-index: 2 !important;
	width: 36px !important;
	height: 36px !important;
	display: flex !important;
	align-items: center !important;
	justify-content: center !important;
	padding: 0 !important;
	margin: 0 !important;
	border: none !important;
	background: transparent !important;
	box-shadow: none !important;
	cursor: pointer !important;
}
:deep(.no-close-style) .el-dialog__headerbtn .el-dialog__close {
	font-size: 18px !important;
	color: #909399 !important;
}
:deep(.no-close-style) .el-dialog__headerbtn:hover .el-dialog__close {
	color: #606266 !important;
}
</style>