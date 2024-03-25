<script setup>
import { ref, defineProps, defineEmits } from 'vue'
const visible = ref(true)
const props = defineProps(['message'])
const { emit } = defineEmits(['confirm', 'cancel'])
const onConfirm = () => {
	visible.value = false
	emit('confirm')
}

const onCancel = () => {
	visible.value = false
	emit('cancel')
}
</script>
<template>
	<div class="popup" v-if="visible">
		<div class="popup-box">
			<p class="title">{{ '通知' }}</p>
			<p class="msg">{{ message }}</p>
			<div class="popup-box-btn">
				<p class="cancel" @click="onCancel">取消</p>
				<p class="confirm" @click="onConfirm">{{ '确定' }}</p>
			</div>
		</div>
	</div>
</template>
<style scoped lang="less">
.popup {
	width: 100%;
	height: 100%;
	position: fixed;
	top: 0;
	left: 0;
	z-index: 9999;
	background-color: rgba(30, 30, 30, 0.5);
	.popup-box {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-around;
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 312px;
		min-height: 100px;
		background-color: #fff;
		border-radius: 20px;
		padding: 20px;
		box-sizing: border-box;
		.title {
			font-size: 16px;
			font-weight: bold;
			color: #1e1e1e;
			text-align: center;
			margin-bottom: 20px;
		}
		.msg {
			font-size: 14px;
			color: #1e1e1e;
			line-height: 20px;
			margin-bottom: 20px;
		}
		.popup-box-btn {
			display: flex;
			align-items: center;
			justify-content: space-between;
			width: 100%;
			p {
				width: 100px;
				height: 36px;
				background-color: #f5f5f5;
				text-align: center;
				line-height: 36px;
				border-radius: 7px;
				font-size: 16px;
				color: #999;
				cursor: pointer;
			}
			p.confirm {
				background: linear-gradient(90deg, #d66524 0%, #fe9c23 100%);
				color: #fff;
			}
		}
	}
}
</style>
