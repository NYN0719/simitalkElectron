/*
 * @Author: your name
 * @Date: 2024-10-29 11:09:16
 * @LastEditTime: 2025-01-21 22:38:03
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useFile.js
 */
// 文件上传钩子
import { ref, computed, getCurrentInstance, nextTick } from "vue";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { insertChatSync } from "@/common/utils/ipcRender/ipcRenderChat";
import { useChatStore } from "@/store/pinia";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { formatBytes, isVideoFile, isImgFile } from "@/common/utils";
import { ElMessage } from "element-plus";
const { saveImageByBase64 } = window.api;
import base64ToFile from "@/common/utils/base64ToFile";
import { uploadImge } from "@/api";
import { updateImageChat } from "@/common/utils/ipcRender/ipcRenderImg";

export default function useFile() {
  const { proxy } = getCurrentInstance();
  const chatStore = useChatStore();
  const sendFileVisible = ref(false);
  const file = ref([]);
  const fileMessage = ref("");
  const progress = ref(-1); //文件上传进度
  const nowSession = computed(() => {
    return ref(chatStore.nowSession).value;
  });
  // 选择文件并且发送
  const selectAndSendFile = async () => {
    const clientMessageId = messageIdGenerator();
    if (fileMessage.value) {
      const sendData = {
        messageType: 0,
        chartType: nowSession.value.thirdType,
        msgContent: fileMessage.value,
        targetID: nowSession.value.thirdID,
        messageBody: {
          callNameList: [],
          callIdList: [],
        },
      };
      sendMessage(sendData);
    }
    const filesToProcess = [...file.value];
    sendFileVisible.value = false;
    fileMessage.value = "";
    file.value = [];

    // 限制一次最多处理的文件数量
    const maxFilesToProcess =
      filesToProcess.length > 9 ? 9 : filesToProcess.length;
    for (let i = 0; i < maxFilesToProcess; i++) {
      const currentFile = filesToProcess[i];
      const clientMessageId = messageIdGenerator();
      await new Promise((resolve) => setTimeout(resolve, 100));
      let fileData = {
        chartType: nowSession.value.thirdType,
        targetID: nowSession.value.thirdID,
        messageType: 5,
        msgState: 1,
        messageBody: {
          clientMessageId,
          localUrl: currentFile.path,
          fileName: currentFile.name,
          fileUrl: currentFile.path,
          fileUrlCdn: "", //暂时不使用cdn
          fileType: getFileType(currentFile.name),
          fileSuffix: getFileSuffix(currentFile.name),
          fileSize: formatBytes(currentFile.size),
          // 0 未上传 上传中, 1, 上传成功, 2, 上传暂停
          fileState: 0,
          percentage: 1,
        },
      };
      if (isVideoFile(fileData.messageBody.fileSuffix)) {
        fileData.messageType = 13;
      } else if (isImgFile(fileData.messageBody.fileSuffix)) {
        fileData = {
          chartType: nowSession.value.thirdType,
          targetID: nowSession.value.thirdID,
          messageType: 1,
          msgState: 1,
          messageBody: {
            clientMessageId,
            smallImageUrl: "",
            smallImageWide: "",
            smallImageHeight: "",
            imageUrl: "",
            imageWide: "",
            imageHeight: "",
            imageSuffix: getFileSuffix(currentFile.name),
            localUrl: currentFile.path,
          },
        };
      }
      await insertChatSync(fileData);
      if (fileData.messageType === 13) {
        processVideoFile(fileData, currentFile, clientMessageId);
      } else if (fileData.messageType === 1) {
        processImageFile(currentFile, nowSession.value, clientMessageId);
      } else {
        window.api.startUploadFile({
          clientMsgID: clientMessageId,
          thirdID: nowSession.value.thirdID,
          thirdType: nowSession.value.thirdType,
          fileData: JSON.stringify(fileData),
          filePath: currentFile.path,
          fileName: currentFile.name,
        });
      }
      // 处理完所有文件后，重置状态
      sendFileVisible.value = false;
      fileMessage.value = "";
      file.value = [];
    }
  };
  // 处理图片文件的函数
  const processImageFile = async (currentFile, nowSession, clientMessageId) => {
    const result = await window.api.readFile(currentFile.path);
    const { code, data } = result;
    if (code == 200) {
      try {
        const blob = new Blob([data], { type: "image/png" });
        const imgFile = new File([blob], "chatImage.png", {
          type: "image/png",
        });

        let userUploadFileObj = await uploadImge(imgFile);
        if (userUploadFileObj.resultCode === "200") {
          const sendData = {
            messageType: 1,
            chartType: nowSession.thirdType,
            targetID: nowSession.thirdID,
            messageBody: {
              clientMessageId,
              smallImageUrl: userUploadFileObj.content.fileThumbnailUrl,
              smallImageWide: userUploadFileObj.content.thumbnailFileWidth,
              smallImageHeight: userUploadFileObj.content.thumbnailFileHeight,
              imageUrl: userUploadFileObj.content.fileUrl,
              imageWide: userUploadFileObj.content.fileWidth,
              imageHeight: userUploadFileObj.content.fileHeight,
              imageSuffix: userUploadFileObj.content.fileSuffix,
              localUrl: currentFile.path,
            },
          };
          sendMessage(sendData);
        } else {
          updateImageChat({
            thirdID: nowSession.thirdID,
            thirdType: nowSession.thirdType,
            clientMsgID: clientMessageId,
            msgState: 3,
          });
        }
      } catch (error) {
        console.log("error", error);
        updateImageChat({
          thirdID: nowSession.thirdID,
          thirdType: nowSession.thirdType,
          clientMsgID: clientMessageId,
          msgState: 3,
        });
      }
    }
  };
  // 处理视频文件的函数
  const processVideoFile = (fileData, currentFile, clientMessageId) => {
    nextTick(() => {
      function videoToCanvas(localUrl, fileName, nowSession) {
        setTimeout(async () => {
          const video = document.getElementById(`video_${clientMessageId}`);
          const canvas = document.getElementById(`canvas_${clientMessageId}`);
  
          if (!video || !canvas) {
            console.error("视频或画布元素未找到");
            return;
          }
  
          // 确保视频已加载足够的数据
          if (video.readyState < 2) {
            console.log("视频尚未准备好，等待加载...");
            // 增加等待时间，给视频更多加载时间
            setTimeout(() => videoToCanvas(localUrl, fileName, nowSession), 1000);
            return;
          }
  
          // 确保视频尺寸有效
          if (video.videoWidth <= 0 || video.videoHeight <= 0) {
            console.error("视频尺寸无效", video.videoWidth, video.videoHeight);
            // 尝试再次加载或使用默认尺寸
            canvas.width = 640;
            canvas.height = 360;
          } else {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }
  
          const context = canvas.getContext("2d");
          
          // 先用灰色背景填充canvas，确保有内容
          context.fillStyle = "#f0f0f0";
          context.fillRect(0, 0, canvas.width, canvas.height);
          
          try {
            // 将视频的当前帧绘制到 canvas 上
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // 检查canvas是否有内容（简单检查非空像素）
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const hasContent = imageData.data.some(pixel => pixel !== 0);
            
            if (!hasContent) {
              console.warn("Canvas内容为空，可能是视频第一帧为空");
              // 可以在这里绘制一个默认图像或文字
              context.fillStyle = "#3e3e3e";
              context.fillRect(0, 0, canvas.width, canvas.height);
              context.fillStyle = "#ffffff";
              context.font = "20px Arial";
              context.fillText("视频预览", canvas.width/2 - 50, canvas.height/2);
            }
            
            // 将 canvas 转换为图像数据 URL
            const base64Data = canvas.toDataURL("image/png");
            
            // 检查base64数据是否有效
            if (!base64Data || base64Data === "data:,") {
              throw new Error("生成的base64数据无效");
            }
            
            let videoImageLocalUrl;
            try {
                const maxRetries = 3;
                let retryCount = 0;
                
                while(retryCount < maxRetries) {
                    try {
                        videoImageLocalUrl = await saveImageByBase64(base64Data);
                        break;
                    } catch (error) {
                        retryCount++;
                        if(retryCount >= maxRetries) {
                            console.error('视频封面生成失败，使用默认封面', error);
                            videoImageLocalUrl = { filePath: 'default_thumbnail.jpg' };
                            break;
                        }
                        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
                    }
                }
            } catch (error) {
                console.error('视频封面生成失败，使用默认封面', error);
                videoImageLocalUrl = { filePath: 'default_thumbnail.jpg' };
            }
            fileData.messageBody.videoImageLocalUrl = videoImageLocalUrl.filePath;
            
            // 添加封面上传重试机制
            const uploadThumbnail = async (maxRetries = 3) => {
              let retryCount = 0;
              
              while (retryCount < maxRetries) {
                try {
                  const imgfile = base64ToFile(base64Data, "chatImage.png");
                  const result = await uploadImge(imgfile);
                  
                  // 确保 result 存在且有 resultCode 属性
                  if (result && result.resultCode === "200") {
                    console.log("视频封面上传成功:", result.content.fileUrl);
                    fileData.messageBody.videoImageUrl = result.content.fileUrl;
                    fileData.messageBody.videoImageWidth = result.content.fileWidth;
                    fileData.messageBody.videoImageHeight = result.content.fileHeight;
                    return true;
                  } else {
                    throw new Error("上传结果无效或上传失败");
                  }
                } catch (error) {
                  retryCount++;
                  console.error(`视频封面上传失败(第${retryCount}次尝试):`, error);
                  
                  if (retryCount >= maxRetries) {
                    console.error("视频封面上传失败，达到最大重试次数");
                    return false;
                  }
                  
                  // 指数退避策略
                  await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, retryCount - 1)));
                }
              }
            };
            
            // 尝试上传封面
            await uploadThumbnail();
            
          } catch (error) {
            console.error("视频截图过程出错:", error);
            // 出错时使用默认封面
            fileData.messageBody.videoImageLocalUrl = 'default_thumbnail.jpg';
            
            // 添加截图失败后的重试机制
            const retryScreenshot = async (maxRetries = 2) => {
              let retryCount = 0;
              
              while (retryCount < maxRetries) {
                try {
                  console.log(`尝试重新截取视频封面(第${retryCount + 1}次)...`);
                  await new Promise(resolve => setTimeout(resolve, 1000));
                  
                  // 重新设置canvas尺寸
                  if (video.videoWidth > 0 && video.videoHeight > 0) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                  } else {
                    canvas.width = 640;
                    canvas.height = 360;
                  }
                  
                  // 重新绘制视频帧
                  context.fillStyle = "#f0f0f0";
                  context.fillRect(0, 0, canvas.width, canvas.height);
                  context.drawImage(video, 0, 0, canvas.width, canvas.height);
                  
                  // 重新生成base64数据
                  const newBase64Data = canvas.toDataURL("image/png");
                  if (!newBase64Data || newBase64Data === "data:,") {
                    throw new Error("重试生成的base64数据无效");
                  }
                  
                  // 保存新的封面图片
                  const newImageLocalUrl = await saveImageByBase64(newBase64Data);
                  fileData.messageBody.videoImageLocalUrl = newImageLocalUrl.filePath;
                  
                  // 上传新的封面图片
                  const imgfile = base64ToFile(newBase64Data, "chatImage.png");
                  const result = await uploadImge(imgfile);
                  
                  if (result && result.resultCode === "200") {
                    console.log("重试视频封面上传成功:", result.content.fileUrl);
                    fileData.messageBody.videoImageUrl = result.content.fileUrl;
                    fileData.messageBody.videoImageWidth = result.content.fileWidth;
                    fileData.messageBody.videoImageHeight = result.content.fileHeight;
                    return true;
                  }
                  
                  return false;
                } catch (retryError) {
                  retryCount++;
                  console.error(`重试截取视频封面失败(第${retryCount}次):`, retryError);
                  
                  if (retryCount >= maxRetries) {
                    console.error("重试截取视频封面失败，达到最大重试次数");
                    return false;
                  }
                  
                  await new Promise(resolve => setTimeout(resolve, 1500));
                }
              }
              
              return false;
            };
            
            // 执行重试
            await retryScreenshot();
          }
          
          // 无论截图成功与否，都继续上传视频文件
          window.api.startUploadFile({
            clientMsgID: clientMessageId,
            thirdID: nowSession.thirdID,
            thirdType: nowSession.thirdType,
            fileData: JSON.stringify(fileData),
            filePath: currentFile.path,
            fileName: fileName,
          });
        }, 800); // 增加初始等待时间
      }
      
      // 确保视频元素有足够时间加载
      videoToCanvas(
        fileData.messageBody.localUrl,
        fileData.messageBody.fileName,
        nowSession.value
      );
    });
  };
  // 取消发送文件
  const cancelSendFile = () => {
    sendFileVisible.value = false;
    fileMessage.value = "";
  };
  const triggerFileInput = async () => {
    
    // 清空已有文件数据
    file.value = [];
    sendFileVisible.value = false;
    fileMessage.value = "";
    
    const data = await window.api.openFileDialog();
    if (!data) return;
    if (data.length > 9) {
      ElMessage.error("一次最多只能发送9个文件");
      return;
    }
    // 创建一个新的文件对象来存储文件信息
    // 全量文件大小校验
    const hasOversizeFile = data.some(item => item.fileSizeInBytes > 2000 * 1024 * 1024);
    if (hasOversizeFile) {
      ElMessage.error("所选文件中包含超过2GB的文件，请重新选择！");
      sendFileVisible.value = false;
      file.value = [];
      return;
    }

    for (let i = 0; i < data.length; i++) {
      const fileInfo = {
        name: data[i].fileName,
        size: data[i].fileSizeInBytes,
        id: data[i].id,
        path: data[i].filePath,
        sizeInM: data[i].fileSizeInM,
        data: data[i]
      };

      sendFileVisible.value = true;
      file.value.push(fileInfo);
    }
  };

  const updateProgress = (value) => {
    progress.value = value;
    //实时修改上传进度，100时修改消息状态
  };
  const getFileSuffix = (filename) => {
    const parts = filename.split(".");
    return parts[parts.length - 1];
  };
  const getFileType = (filename) => {
    const suffix = getFileSuffix(filename);
    if (
      suffix === "jpg" ||
      suffix === "png" ||
      suffix === "jpeg" ||
      suffix === "gif"
    ) {
      return 0;
    } else if (
      suffix === "mp4" ||
      suffix === "avi" ||
      suffix === "mov" ||
      suffix === "wmv" ||
      suffix === "flv" ||
      suffix === "mkv" ||
      suffix === "rmvb" ||
      suffix === "rm" ||
      suffix === "3gp" ||
      suffix === "webm" ||
      suffix === "m4v" ||
      suffix === "mpg"
    ) {
      return 1;
    } else if (
      suffix === "mp3" ||
      suffix === "wav" ||
      suffix === "wma" ||
      suffix === "aac" ||
      suffix === "flac" ||
      suffix === "ogg" ||
      suffix === "m4a" ||
      suffix === "aiff" ||
      suffix === "wma" ||
      suffix === "amr" ||
      suffix === "mid" ||
      suffix === "ape"
    ) {
      return 1;
    } else if (suffix === "doc" || suffix === "docx") {
      return 2;
    } else if (suffix === "xls" || suffix === "xlsx") {
      return 3;
    } else if (suffix === "pdf") {
      return 4;
    } else if (
      suffix === "zip" ||
      suffix === "rar" ||
      suffix === "7z" ||
      suffix === "tar" ||
      suffix === "gz" ||
      suffix === "iso" ||
      suffix === "cab" ||
      suffix === "dmg" ||
      suffix === "lzh" ||
      suffix === "arj" ||
      suffix === "z" ||
      suffix === "ace" ||
      suffix === "lz"
    ) {
      return 6;
    } else {
      return 5;
    }
  };

  return {
    sendFileVisible,
    file,
    // fileInput,
    fileMessage,
    progress,
    selectAndSendFile,
    cancelSendFile,
    // handleFileChange,
    triggerFileInput,
    getFileType,
  };
}
