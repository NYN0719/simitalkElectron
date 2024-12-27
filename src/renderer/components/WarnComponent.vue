<!--
 * @Author: your name
 * @Date: 2024-11-25 17:34:08
 * @LastEditTime: 2024-12-27 19:09:39
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/components/warnComponent.vue 
-->
<template>
  <div @click="reStart">
    <img src="@/assets/warn.jpg" alt="" />
  </div>
</template>
<script setup>
import {
  viewDataMergeNowSession,
  dBDataToViewData,
} from "@/common/utils/index";
import { useChatStore } from "@/store/pinia";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { updateImageChat } from "@/common/utils/ipcRender/ipcRenderImg";
import { uploadFile } from "@/api";
import { ElMessage } from "element-plus";

const props = defineProps(["chatItem"]);
const chatStore = useChatStore();
import { useOnline } from "@vueuse/core";
const online = useOnline();
const reStart = async () => {
  if (!online.value) {
    return ElMessage({
      type: "error",
      message: "请连接网络后重试",
    });
  }
  const nowSession = chatStore.nowSession;
  //普通消息文字消息
  if (props.chatItem.msgType === 0) {
    const viewData = dBDataToViewData(props.chatItem);
    const data = viewDataMergeNowSession(viewData, nowSession);
    console.log('data', data)
    data.isReStart = true;
    sendMessage(data);
  } else if (props.chatItem.msgType === 1) {
    updateImageChat({
      thirdID: chatStore.nowSession.thirdID,
      thirdType: chatStore.nowSession.thirdType,
      clientMsgID: props.chatItem.clientMsgID,
      msgState: 1,
    });
    const msgContent = JSON.parse(props.chatItem.msgContent);
    const result = await window.api.readFile(msgContent.localUrl);
    const { code, data } = result;
    const blob = new Blob([data], { type: "image/png" }); // 创建 Blob 对象
    const file = new File([blob], "chatImage.png", { type: "image/png" });

    if (code == 200) {
      try {
        let userUploadFileObj = await uploadFile(file);
        if (userUploadFileObj.resultCode === "200") {
          const sendData = {
            messageType: 1,
            chartType: chatStore.nowSession.thirdType,
            targetID: chatStore.nowSession.thirdID,
            localUrl: msgContent.localUrl,
            messageBody: {
              clientMessageId: props.chatItem.clientMsgID,
              smallImageUrl: userUploadFileObj.content.fileThumbnailUrl,
              smallImageWide: userUploadFileObj.content.thumbnailFileWidth,
              smallImageHeight: userUploadFileObj.content.thumbnailFileHeight,
              imageUrl: userUploadFileObj.content.fileUrl,
              imageWide: userUploadFileObj.content.fileWidth,
              imageHeight: userUploadFileObj.content.fileHeight,
              imageSuffix: userUploadFileObj.content.fileSuffix,
            },
          };
          sendMessage(sendData);
        } else {
          updateImageChat({
            thirdID: chatStore.nowSession.thirdID,
            thirdType: chatStore.nowSession.thirdType,
            clientMsgID: props.chatItem.clientMsgID,
            msgState: 3,
          });
        }
      } catch (error) {
        updateImageChat({
          thirdID: chatStore.nowSession.thirdID,
          thirdType: chatStore.nowSession.thirdType,
          clientMsgID: props.chatItem.clientMsgID,
          msgState: 3,
        });
      }
    }
  } else if (props.chatItem.msgType === 5) {
    if (props.chatItem.isUpload) {
      window.api.continueUploadFile({
        ...props.chatItem,
        ...chatStore.nowSession,
      });
    } else {
      window.api.continueDownFile({
        ...props.chatItem,
        ...chatStore.nowSession,
        fileName: props.chatItem.fileName,
        fileUrl: props.chatItem.fileURL,
      });
    }
  } else if (props.chatItem.msgType === 25) {
    const msgContent = JSON.parse(props.chatItem.msgContent);
    //引用消息重发
    const data = {
      messageType: props.chatItem.msgType,
      targetID: chatStore.nowSession.thirdID,
      chartType: chatStore.nowSession.thirdType,
      clientMsgID: props.chatItem.clientMsgID,
      msgContent: msgContent.text,
      messageBody: {
        clientMessageContent: msgContent.text,
        quoteData: JSON.stringify(msgContent.quoteData),
        cryptoVersion: 1,
        clientMessageId: "",
      },
    };

    sendMessage(data);
  }
};
</script>
<style lang="less" scoped>
img {
  width: 20px;
  margin-right: 10px;
  cursor: pointer;
}
</style>
