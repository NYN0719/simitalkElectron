<script setup>
import { onMounted, ref } from 'vue'
import { useAsyncData } from '@/api'
import { getState } from '@/store'

const notificationList = ref([])
//获取好友请求列表
async function getFriendReqList() {
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
	}
	const userFriendReqListObj = await useAsyncData('userFriendReqList', reData)
	console.log('userFriendReqList==>', userFriendReqListObj)
	notificationList.value = userFriendReqListObj.content.data
}

//验证好友请求
const handleFriendReq = async id => {
	const global = await getState()
	const reData = {
		userId: global.userInfo.id,
		friendUserId: id,
		verifyState: 1, //验证状态(1:同意，2:拒绝)
	}
	const userVerifyFriendObj = await useAsyncData('userVerifyFriend', reData)
	console.log('userVerifyFriendObj==>', userVerifyFriendObj)
}
onMounted(() => {
	getFriendReqList()
})
</script>
<template>
	<el-scrollbar>
		<ul class="notification-list">
			<li v-for="item in notificationList" :key="item.id">
				<el-image class="img-head" :src="item.userHeadUrl" fit="cover" />
				<div class="notification-content">
					<p>{{ item.userNick }}</p>
					<p>{{ item.reqContent }}</p>
				</div>
				<el-button type="success" round class="notification-btn" @click="handleFriendReq(item.userId)">接受</el-button>
			</li>
			<li v-if="notificationList.length === 0">
				<el-empty description="暂无消息" />
			</li>
		</ul>
	</el-scrollbar>
</template>
<style scoped lang="less">
.notification-list {
	width: 360px;
	margin: 0 auto;
	li {
		display: flex;
		align-items: center;
		justify-content: center;
		border-bottom: 1px solid rgba(0, 0, 0, 0.2);
		padding: 12px 0;
		.img-head {
			width: 50px;
			height: 50px;
			border-radius: 50%;
			margin-right: 10px;
		}
		.notification-content {
			width: 230px;
			height: 50px;
			margin-right: 10px;
			display: flex;
			flex-direction: column;
			justify-content: space-around;
			align-items: flex-start;
			box-sizing: border-box;
			padding-right: 30px;
			p {
				width: 100%;
				font-size: 14px;
				font-weight: 500;
				text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
				white-space: nowrap; /*让文字不换行*/
				overflow: hidden; /*超出要隐藏*/
			}
		}
	}
	li:last-child {
		border-bottom: none;
	}
}
</style>
