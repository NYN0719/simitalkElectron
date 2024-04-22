<script setup>
const props = defineProps(['userHeadUrl'])
const test = () => {
	console.log('test')
}
</script>
<template>
	<div class="menu">
		<div class="draggable-region"></div>
		<ul class="menu-list">
			<li>
				<el-image class="img-head" :src="userHeadUrl" fit="cover" />
			</li>
			<li>
				<el-icon class="icon-act" size="26px"><ChatDotRound /></el-icon>
			</li>
			<li>
				<el-icon size="26px"><User /></el-icon>
			</li>
		</ul>
		<el-image class="img-menu" src="../assets/images/svg/menu.svg" fit="cover" @click="test" />
	</div>
</template>
<style scoped lang="less">
.menu {
	width: 64px;
	height: 100%;
	background-color: #e0e1e2;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	align-items: center;
	position: relative;
	.draggable-region {
		width: 100%;
		height: 50%;
		// -webkit-app-region: drag;
		position: relative;
		z-index: 1;
	}
	.menu-list {
		width: 100%;
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		align-items: center;
		position: absolute;
		top: 45px;
		left: 0;
		z-index: 2;
		li {
			margin-bottom: 24px;
			cursor: pointer;
			.img-head {
				width: 39px;
				height: 39px;
				border-radius: 13px;
			}
			.icon-act {
				color: #5388f4;
			}
		}
	}
	.img-menu {
		width: 26px;
		height: 26px;
		position: absolute;
		bottom: 32px;
		left: 19px;
		z-index: 2;
		cursor: pointer;
	}
}
</style>
