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
import { MESSAGE_TYPE } from "@/constants/index";
import useFile from "@/hook/useFile";
const { retryUploadFile } = useFile();
const props = defineProps(["chatItem","nowSession"]);

const chatStore = useChatStore();
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline
const isClick = ref(false)
const reStart = async () => {
  if (!online.value) {
    return ElMessage({
      type: "error",
      message: "请连接网络后重试",
    });
  }
  if(isClick.value){
    return
  }
  const nowSession = chatStore.nowSession;
  
  switch (props.chatItem.msgType) {
    case MESSAGE_TYPE.TEXT: {
      const viewData = dBDataToViewData(props.chatItem);
      const data = viewDataMergeNowSession(viewData, nowSession);
      data.isReStart = true;
      sendMessage(data);
      break;
    }
    case MESSAGE_TYPE.IMAGE: {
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
          groupId: chatStore.nowSession.thirdID
        });
        return;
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
      break;
    }
    case MESSAGE_TYPE.FILE: {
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
      break;
    }
    case MESSAGE_TYPE.QUOTE: {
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
      break;
    }
    case MESSAGE_TYPE.VIDEO: {
      // 没有上传封面，消息没有发送出去，重新上传
      if(props.chatItem.fileState==0&&!props.chatItem.videoImageUrl){
        isClick.value = true
        const data = {
          ...props.chatItem,
          ...props.nowSession,
        }
        let fileData = {
        chartType: data.thirdType,
        targetID: data.thirdID,
        messageType: data.msgType,
        msgState: 1,
        clientMessageId:data.clientMsgID,
        path:data.fileUrl,
        messageBody: {
          ...props.chatItem,
          clientMessageId:data.clientMsgID,
          localUrl: data.localUrl,
          fileName: data.fileName,
          fileUrl: data.fileURL,
          fileUrlCdn: "", //暂时不使用cdn
          fileType: data.fileType,
          fileSuffix: data.fileSuffix,
          fileSize: data.fileSize,
          // 0 未上传 上传中, 1, 上传成功, 2, 上传暂停
          fileState: 0,
          percentage: 1,
          isUpload:true,
          videoImageLocalUrl:data.videoImageLocalUrl
        }
      }
        let params = {
          ...data,
          messageType:data.msgType,
          filePath:data.fileUrl,
          fileName:data.fileName,
          clientMsgID:data.clientMessageId,
          fileData
        }
      
        retryUploadFile(params);
      }
      break;
    }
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
