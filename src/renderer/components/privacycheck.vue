<script setup>
import { ref, defineEmits } from 'vue'

const privacyCheck = ref(false)
const emit = defineEmits(['getPrivacyChecked'])
const privacyCheckChange = e => {
	emit('getPrivacyChecked', e)
}
</script>
<template>
	<div class="privacy">
		<el-checkbox v-model="privacyCheck" @change="privacyCheckChange"></el-checkbox>
		<p>我已阅读并同意私米<a href="">《用户服务协议》</a>、<a href="">《隐私政策》</a>并清楚的了解私米的使用条例</p>
	</div>
</template>
<style scoped lang="less">
.privacy {
	display: flex;
	align-items: center;
	justify-content: center;
	p {
		color: #fff;
	}
}
</style>
