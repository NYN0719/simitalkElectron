<script setup>
const privacyCheck = ref(false)
</script>
<template>
	<div class="ipt-con">
		<el-checkbox v-model="privacyCheck"></el-checkbox>
		<p>我已阅读并同意私米<a href="">《用户服务协议》</a>、<a href="">《隐私政策》</a>并清楚的了解私米的使用条例</p>
	</div>
</template>
<style scoped lang="less"></style>
