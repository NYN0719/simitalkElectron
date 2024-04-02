<script setup></script>
<template>
	<li>
		<el-image class="img-head" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg" fit="cover" />
		<div class="chat-list-box">
			<p class="chat-list-info">
				<span class="chat-list-info-name">十万个为什么</span>
				<span class="chat-list-info-time">2020/03/22</span>
			</p>
			<p class="chat-list-msg">
				Upgrade to the latest version to get Telegram Business, free premium giveaways, name and profile colors, improved call quality, new
				features for stories including stories from channels and groups, read time for private messages, plenty of battery optimizations and
				much more.
			</p>
		</div>
	</li>
</template>
<style scoped lang="less">
li {
	display: flex;
	justify-content: flex-start;
	align-items: center;
	width: 100%;
	box-sizing: border-box;
	padding: 8px 6px;
	.img-head {
		width: 60px;
		height: 60px;
		border-radius: 50%;
		margin-right: 10px;
	}
	.chat-list-box {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: space-around;
		width: calc(100% - 70px);
		height: 60px;
		.chat-list-info {
			display: flex;
			align-items: center;
			justify-content: space-between;
			width: 100%;
			.chat-list-info-name {
				width: calc(100% - 70px);
				font-size: 14px;
				color: #585858;
				font-weight: 600;
				text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
				white-space: nowrap; /*让文字不换行*/
				overflow: hidden; /*超出要隐藏*/
			}
			.chat-list-info-time {
				width: 70px;
				font-size: 12px;
				color: #ccc;
			}
		}
		.chat-list-msg {
			width: 100%;
			font-size: 12px;
			color: #ccc;
			text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
			white-space: nowrap; /*让文字不换行*/
			overflow: hidden; /*超出要隐藏*/
		}
	}
}
</style>
