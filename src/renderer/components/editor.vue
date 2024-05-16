<script setup>
import { ref,computed } from 'vue'
import { sendMessage } from '@/common/utils/ipcRendererEvents'
import { useChatStore } from '@/store/pinia';
const chatStore = useChatStore();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const editormain = ref('')
const saveContent = () => {
  console.log(editormain.value)
  const sendData = {
    messageType:0,
    chartType:nowSession.value.thirdType,
    msgContent:editormain.value,
    targetID:nowSession.value.thirdID
  }
  sendMessage(sendData)
}
</script>
<template>
  <div class="editor">
    <div class="tool">
      <img src="../assets/images/svg/emoji.svg" alt="" />
      <img src="../assets/images/svg/folder.svg" alt="" />
      <img src="../assets/images/svg/jq.svg" alt="" />
    </div>
    <textarea class="editormain" v-model="editormain"></textarea>
    <div class="submit">
      <el-button type="primary" plain class="submit-button" @click="saveContent">发送</el-button>
    </div>
  </div>
</template>
<style scoped lang='less'>
.editor {
				width: 100%;
				height: 174px;
				background: #f3f3f3;
				box-shadow: 0px -1px 0px 0px #e0e0e0;
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: flex-start;
				.tool {
					display: flex;
					align-items: center;
					justify-content: flex-start;
					width: 100%;
					height: 40px;
					padding: 10px;
					box-sizing: border-box;
					img {
						width: 21px;
						height: 21px;
						margin-left: 15px;
						cursor: pointer;
					}
					img:hover {
						fill: red;
					}
				}

				.editormain {
					width: 100%;
					height: calc(100% - 90px);
					border: none;
					outline: none;
					background: none;
					box-sizing: border-box;
					padding: 0 15px;
					margin: 0 0 0 15px;
					font-size: 15px;
					color: #1a1a1a;
					line-height: 24px;
				}
				.submit {
					width: 100%;
					height: 50px;
					display: flex;
					align-items: center;
					justify-content: flex-end;
					box-sizing: border-box;
					padding: 0 30px;
				}
			}
</style>