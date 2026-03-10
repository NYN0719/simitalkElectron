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
    <img src="@/assets/images/retry.png" alt="" />
  </div>
</template>
<script setup>
import { ref } from "vue";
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
import { retrySendVideoMsg } from "@/common/utils/retrySendMsg";
const props = defineProps(["chatItem","nowSession"]);

const chatStore = useChatStore();
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const online = useOnlineStore.getterIsOnline
const isClick = ref(false)
const reStart = async () => {
  if (!online.value) {
    return ElMessage({
      type: "error",
      message: getI18nPath("noNetworkTips"),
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
      // 关键：复用原 clientMsgID，避免重发生成新气泡
      data.msgID = props.chatItem.clientMsgID || data.msgID;
      data.clientMsgID = props.chatItem.clientMsgID || data.clientMsgID;
      data.msgState = 2; // 发送中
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
                
              });
            }
          } catch (error) {
            updateImageChat({
              thirdID: nowSession.thirdID,
              thirdType: nowSession.thirdType,
              clientMsgID: clientMsgID,
            });
          }
        }
      }
      uploadImg(nowSession, props.chatItem.clientMsgID);
      break;
    }
    case MESSAGE_TYPE.FILE: {
      // 处理文件消息重试
      if (props.chatItem.msgState === 3) {
        if (isClick.value) {
          return;
        }
        isClick.value = true;
        
        // 重置消息状态为发送中
        props.chatItem.msgState = 2;
        props.chatItem.fileState = 0;
        props.chatItem.isUpload = true;
        props.chatItem.percentage = 1
        if(props.chatItem.isUpload){
          console.log('重新上传文件')
          
          // 构建正确的 fileData 结构
          const fileData = {
            chartType: props.nowSession.thirdType,
            targetID: props.nowSession.thirdID,
            messageType: props.chatItem.msgType,
            msgState: 2, // 发送中
            clientMsgID: props.chatItem.clientMsgID,
            messageBody: {
              clientMessageId: props.chatItem.clientMsgID,
              localUrl: props.chatItem.localUrl,
              fileName: props.chatItem.fileName,
              fileUrl: props.chatItem.fileURL || props.chatItem.fileUrl,
              fileUrlCdn: "",
              fileType: props.chatItem.fileType,
              fileSuffix: props.chatItem.fileSuffix,
              fileSize: props.chatItem.fileSize,
              fileState: 0, // 未上传
              percentage: 0, // 进度重置
              isUpload: true,
            }
          };
          
          window.api.startUploadFile({
            clientMsgID: props.chatItem.clientMsgID,
            fileData: JSON.stringify(fileData),
            filePath: props.chatItem.localUrl || props.chatItem.fileUrl,
            fileName: props.chatItem.fileName,
            thirdID: props.nowSession.thirdID,
            thirdType: props.nowSession.thirdType,
          });
        } else {
          props.chatItem.isUpload = false;
          window.api.startDownFile({
            ...props.chatItem,
            ...props.nowSession,
            
          });
        }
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
    case MESSAGE_TYPE.ARTICLE: {
      const thumbnailImagesPreview = (() => {
        const raw = props.chatItem.thumbnailImagesPreview;
        if (!raw) return undefined;
        if (Array.isArray(raw)) return raw;
        try {
          return JSON.parse(raw);
        } catch (e) {
          return undefined;
        }
      })();
      console.log('[Article Retry] payload', {
        clientMessageId: props.chatItem.clientMsgID,
        messageContent: props.chatItem.msgContent,
        thumbnailImagesPreview,
        targetID: chatStore.nowSession.thirdID,
        chartType: chatStore.nowSession.thirdType,
      });
      props.chatItem.msgState = 1;
      const data = {
        messageType: MESSAGE_TYPE.ARTICLE,
        targetID: chatStore.nowSession.thirdID,
        chartType: chatStore.nowSession.thirdType,
        isReStart: true,
        messageBody: {
          clientMessageId: props.chatItem.clientMsgID,
          messageContent: props.chatItem.msgContent,
          thumbnailImagesPreview,
        },
      };
      console.log('[Article Retry] sendMessage', data);
      sendMessage(data);
      break;
    }
    case MESSAGE_TYPE.VIDEO: {
      // 处理视频消息重试
      if(props.chatItem.msgState === 3){
        isClick.value = true
        // 将消息状态重置为发送中
        props.chatItem.msgState = 2
        props.chatItem.fileState = 0
        props.chatItem.isUpload = true
        props.chatItem.percentage = 0
        const data = {
          ...props.chatItem,
          ...props.nowSession,
        }
        retrySendVideoMsg(data);
        // 防止重复点击，2秒后重置
        setTimeout(() => {
          isClick.value = false
        }, 2000)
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
