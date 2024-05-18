<script setup>
import { ref,computed } from 'vue'
import { sendMessage } from '@/common/utils/ipcRendererEvents'
import { useChatStore } from '@/store/pinia';
import { uploadFile } from '@/api'
import base64ToFile from '@/common/utils/base64ToFile';
const chatStore = useChatStore();
const nowSession = computed(() => {
  return ref(chatStore.nowSession).value;
});
const editor = ref(null);
const handlePaste = (event) => {
  event.preventDefault();
  const items = (event.clipboardData || window.clipboardData).items;
  for (let item of items) {
    if (item.type.indexOf('image') !== -1) {
      const file = item.getAsFile();
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = document.createElement('img');
        img.src = event.target.result;
        img.setAttribute('style', 'max-width: 70%; max-height: 100%; height: auto;');
        insertNodeAtCaret(img);
      };
      reader.readAsDataURL(file);
    } else if (item.kind === 'string') {
      item.getAsString((text) => {
        insertTextAtCaret(text);
      });
    }
  }
};

const insertNodeAtCaret = (node) => {
  const sel = window.getSelection();
  if (sel.rangeCount) {
    const range = sel.getRangeAt(0);
    range.deleteContents();
    range.insertNode(node);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
};

const insertTextAtCaret = (text) => {
  const sel = window.getSelection();
  if (sel.rangeCount) {
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(text);
    range.insertNode(textNode);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
};
const sendContent = async () => {
  const messageContent = editor.value.innerHTML; // 获取HTML内容
  const messages = parseMessages(messageContent);
  for(let i = 0;i<messages.length;i++){
    if(messages[i].type === 'image'){
      const file = base64ToFile(messages[i].content, 'chatImage.png');
		  let userUploadIOSFileObj = await uploadFile(file)
      if(userUploadIOSFileObj.resultCode === '200'){
        const sendData = {
          messageType: 1,
          chartType: nowSession.value.thirdType,
          targetID: nowSession.value.thirdID,
          messageBody: {
            smallImageUrl: userUploadIOSFileObj.content.fileThumbnailUrl,
            smallImageWide: userUploadIOSFileObj.content.thumbnailFileWidth,
            smallImageHeight: userUploadIOSFileObj.content.thumbnailFileHeight,
            imageUrl: userUploadIOSFileObj.content.fileUrl,
            imageWide: userUploadIOSFileObj.content.fileWidth,
            imageHeight: userUploadIOSFileObj.content.fileHeight,
            imageSuffix: userUploadIOSFileObj.content.fileSuffix,
          }
        };
        sendMessage(sendData)
      }else{
        console.log('图片上传失败')
      }
    }else if(messages[i].type === 'text'){
      const sendData = {
        messageType:0,
        chartType:nowSession.value.thirdType,
        msgContent:messages[i].content,
        targetID:nowSession.value.thirdID
      }
      sendMessage(sendData)
    }
  }
  editor.value.innerHTML = '';
};
const parseMessages = (messageContent) => {
  const regex = /(<img[^>]+>)/g; // 匹配所有&lt;img&gt;标签
  const messages = messageContent.split(regex).filter(item => item.trim()); // 分割字符串并去除空白项
  return messages.map(item => {
    if (item.startsWith('<img')) {
      const srcRegex = /src="([^"]*)"/;
      const match = item.match(srcRegex);
      return { type: 'image', content: match?.[1] || '' };
    } else {
      return { type: 'text', content: item };
    }
  });
};
</script>
<template>
  <div class="editor">
    <div class="tool">
      <img src="../assets/images/svg/emoji.svg" alt="" />
      <img src="../assets/images/svg/folder.svg" alt="" />
      <img src="../assets/images/svg/jq.svg" alt="" />
    </div>
    <div
      ref="editor"
      contenteditable="true"
      @paste="handlePaste"
      class="editormain"
    ></div>
    <div class="submit">
      <el-button type="primary" plain class="submit-button" @click="sendContent">发送</el-button>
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
          overflow-y: scroll;
          white-space: pre-wrap; /* 保留换行符并自动换行 */
          word-wrap: break-word; /* 长单词换行 */
          .dynamic-img{
            max-width: 70% !important; /* 确保图片宽度不超过容器宽度 */
            max-height: 70% !important; /* 确保图片高度不超过容器高度 */
            height: auto !important;
          }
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