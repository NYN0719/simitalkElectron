<script setup></script>
<template>
	<ul class="session-list">
		<li>
			<el-image class="img-head" src="https://fuss10.elemecdn.com/e/5d/4a731a90594a4af544c0c25941171jpeg.jpeg" fit="cover" />
			<div class="session-list-box">
				<p class="session-list-info">
					<span class="session-list-info-name">十万个为什么</span>
					<span class="session-list-info-time">2020/03/22</span>
				</p>
				<p class="session-list-msg">
					Upgrade to the latest version to get Telegram Business, free premium giveaways, name and profile colors, improved call quality,
					new features for stories including stories from channels and groups, read time for private messages, plenty of battery
					optimizations and much more.
				</p>
			</div>
		</li>
	</ul>
</template>
<style scoped lang="less">
.session-list {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-start;
	height: calc(100% - 56px);
	width: 100%;
	li.act {
		background-color: #dedede;
	}
	li {
		display: flex;
		justify-content: flex-start;
		align-items: center;
		width: 100%;
		height: 74px;
		box-sizing: border-box;
		padding: 10px 15px;
		.img-head {
			width: 39px;
			height: 39px;
			border-radius: 13px;
			margin-right: 10px;
		}
		.session-list-box {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			justify-content: space-around;
			width: calc(100% - 49px);
			height: 39px;
			.session-list-info {
				display: flex;
				align-items: center;
				justify-content: space-between;
				width: 100%;
				.session-list-info-name {
					width: calc(100% - 70px);
					font-size: 16px;
					color: #1a1a1a;
					font-weight: 500;
					text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
					white-space: nowrap; /*让文字不换行*/
					overflow: hidden; /*超出要隐藏*/
				}
				.session-list-info-time {
					width: 70px;
					font-size: 11px;
					color: #737373;
				}
			}
			.session-list-msg {
				width: 100%;
				font-size: 13px;
				color: #737373;
				margin-top: 10px;
				text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
				white-space: nowrap; /*让文字不换行*/
				overflow: hidden; /*超出要隐藏*/
			}
		}
	}
}
</style>
