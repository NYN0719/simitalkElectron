<!--
 * @Author: your name
 * @Date: 2024-11-25 17:34:08
 * @LastEditTime: 2025-01-15 11:03:55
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
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline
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
    data.isReStart = true;
    sendMessage(data);
  } else if (props.chatItem.msgType === 1) {
    await updateImageChat({
      thirdID: chatStore.nowSession.thirdID,
      thirdType: chatStore.nowSession.thirdType,
      clientMsgID: props.chatItem.clientMsgID,
      msgState: 1,
    });
    if (!props.chatItem.localUrl && !props.chatItem.isUpload) {
      window.api.downloadImage({
        ...props.chatItem,
        thirdType: chatStore.nowSession.thirdType,
        thirdID: chatStore.nowSession.thirdID,
        groupId:chatStore.nowSession.thirdID
      });
      return
    }

    async function uploadImg(nowSession, clientMsgID) {
      const msgContent = JSON.parse(props.chatItem.msgContent);
      const result = await window.api.readFile(msgContent.localUrl);
      const { code, data } = result;
      if (code == 200) {
        const blob = new Blob([data], { type: "image/png" }); // 创建 Blob 对象
        const file = new File([blob], "chatImage.png", { type: "image/png" });
        try {
          let userUploadFileObj = await uploadFile(file);
          if (userUploadFileObj.resultCode === "200") {
            const sendData = {
              messageType: 1,
              chartType: nowSession.thirdType,
              targetID: nowSession.thirdID,
              localUrl: msgContent.localUrl,
              messageBody: {
                clientMessageId: clientMsgID,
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
              thirdID: nowSession.thirdID,
              thirdType: nowSession.thirdType,
              clientMsgID: clientMsgID,
              msgState: 3,
            });
          }
        } catch (error) {
          updateImageChat({
            thirdID: nowSession.thirdID,
            thirdType: nowSession.thirdType,
            clientMsgID: clientMsgID,
            msgState: 3,
          });
        }
      }
    }
    uploadImg(nowSession, props.chatItem.clientMsgID);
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
