<script setup>
import { ref } from 'vue'
import { useAsyncData } from '@/api'
import { displacementEncrypt } from '@/common/utils/encrypt'
import { ElMessage } from 'element-plus'
const props = defineProps(['phone', 'type', 'countryCode'])
const btnText = ref('发送验证码')
const isDisabled = ref(false)
const sendCode = async () => {
	const phoneNumberRegex = /^\d{10,12}$/
	if (phoneNumberRegex.test(props.phone)) {
		countdown(10)
		const reData = {
			type: props.type,
			countryCode: props.countryCode,
			phone: displacementEncrypt(props.phone),
		}
		let sendSmsCodeObj = await useAsyncData('userSendSmsCodeByChainless', reData)
		console.log('sendSmsCodeObj==>', sendSmsCodeObj)
	} else {
		//popup 手机号验证失败
		ElMessage.error('手机号格式不正确，请重新输入！')
	}
}
function countdown(second) {
	btnText.value = second
	isDisabled.value = true
	let t = setInterval(() => {
		second--
		if (second <= 0) {
			btnText.value = '重新发送'
			isDisabled.value = false
			clearInterval(t)
		} else {
			btnText.value = second
		}
	}, 1000)
}
</script>
<template>
	<div class="sendcode">
		<el-button :text="isDisabled" :disabled="isDisabled" @click="sendCode" class="send-btn">{{ btnText }}</el-button>
	</div>
</template>
<style scoped lang="less">
.send-btn{
  border:none;
}
.send-btn:hover{
  background-color: transparent;
}
</style>
