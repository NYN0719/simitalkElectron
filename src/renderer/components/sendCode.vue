<script setup>
import { ref } from 'vue'
import { useAsyncData } from '@/api'
import { displacementEncrypt } from '@/common/utils/encrypt'
import { ElMessage } from 'element-plus'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps(['phone', 'type', 'countryCode'])
const btnText = ref(getI18nPath('sendCode'))
const isDisabled = ref(false)
const sendCode = async () => {
	if (props.phone) {
		countdown(60)
		const reData = {
			type: props.type,
			countryCode: props.countryCode,
			phone: displacementEncrypt(props.phone),
		}
		let sendSmsCodeObj = await useAsyncData('userSendSmsCodeByChainless', reData)
		console.log('sendSmsCodeObj==>', sendSmsCodeObj)
	} else {
		//popup 手机号验证失败
		ElMessage.error(getI18nPath('phoneErrorTips'))
	}
}
function countdown(second) {
	btnText.value = second
	isDisabled.value = true
	let t = setInterval(() => {
		second--
		if (second <= 0) {
			btnText.value = getI18nPath('reSend')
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
  white-space: pre-wrap;
}
.send-btn:hover{
  background-color: transparent;
}
</style>
