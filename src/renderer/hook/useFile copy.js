// /*
//  * @Author: your name
//  * @Date: 2024-12-03 17:52:05
//  * @LastEditTime: 2024-12-05 10:57:58
//  * @LastEditors: localhost
//  * @Description: In User Settings Edit
//  * @FilePath: /SimiTalk-electron/src/renderer/hook/useFile copy.js
//  */
// /*
//  * @Author: your name
//  * @Date: 2024-10-29 11:09:16
//  * @LastEditTime: 2024-12-03 17:47:20
//  * @LastEditors: localhost
//  * @Description: In User Settings Edit
//  * @FilePath: /SimiTalk-electron/src/renderer/hook/useFile.js
//  */
// // 文件上传钩子
// import { ref, computed, getCurrentInstance } from "vue";
// import {
//   sendMessage,
//   insertFileChatSync,
// } from "@/common/utils/ipcRendererEvents";
// import { useChatStore } from "@/store/pinia";
// import { uploadFile } from "@/api";
// import { messageIdGenerator } from "@/common/utils/encrypt";
// import { formatBytes } from "@/common/utils";


// export default function useFile() {
//   const { proxy } = getCurrentInstance();
//   const $message = proxy?.$message;
//   const chatStore = useChatStore();
//   const sendFileVisible = ref(false);
//   const file = ref({});
//   const fileInput = ref(null);
//   const fileMessage = ref("");
//   const progress = ref(-1); //文件上传进度
//   const nowSession = computed(() => {
//     return ref(chatStore.nowSession).value;
//   });
//   //发送文件
//   const selectAndSendFile = async () => {
//     if (fileMessage.value) {
//       const sendData = {
//         messageType: 0,
//         chartType: nowSession.value.thirdType,
//         msgContent: fileMessage.value,
//         targetID: nowSession.value.thirdID,
//       };
//       sendMessage(sendData);
//     }
//     //文件消息入库
//     const clientMessageId = messageIdGenerator();
//     const fileData = {
//       messageType: 5,
//       chartType: nowSession.value.thirdType,
//       targetID: nowSession.value.thirdID,
//       msgState: 1,
//       messageBody: {
//         clientMessageId,
//         localUrl: file.value.path,
//         fileName: file.value.name,
//         fileUrl: file.value.path,
//         fileUrlCdn: "", //暂时不使用cdn
//         fileType: getFileType(file.value.name),
//         fileSuffix: getFileSuffix(file.value.name),
//         fileSize: formatBytes(file.value.size),
//         // 1, 上传中, 2, 上传成功, 3, 上传失败
//         uploadState: 1
//       },
//     };
//     await insertFileChatSync(fileData);
//     //更新聊天列表
//     chatStore.setChatList({ thirdId: nowSession.value.thirdID })
//     sendFileVisible.value = false;
//     //上传文件并发送socket消息
//     if (fileInput.value) {
//       fileInput.value.value = null;
//     }
//     try {
//       let userUploadFileObj = await uploadFile(file.value, updateProgress);
//       if (userUploadFileObj.resultCode === "200") {
//         fileData.messageBody.uploadState = 2;
//         fileData.msgState = 2;
//         fileData.messageBody.fileUrlCdn = userUploadFileObj.content.fileUrl;
//         sendMessage(fileData);
//       } else {
//         fileData.msgState = 3
//         await insertFileChatSync(fileData);
//       }
//     } catch (error) {
//       fileData.msgState = 3;
//       await insertFileChatSync(fileData);
//     }
//     fileMessage.value = "";
//     // file.value = null;
//   };
//   // 取消发送文件
//   const cancelSendFile = () => {
//     sendFileVisible.value = false;
//     // setTimeout(() => {
//     //   fileMessage.value = "";
//     //   file.value = null;
//     // }, 300);
//   };
//   // const handleFileChange = (event) => {
//   //   file.value = event.target.files[0];
//   //   if (file.value.size > 200 * 1024 * 1024) {
//   //     // $message.error("文件大小超过200M，请重新选择！");
//   //     console.log('文件大小超过200M，请重新选择！')
//   //   } else {
//   //     //展开发送文件框
//   //     sendFileVisible.value = true;
//   //   }
//   // };
//   const triggerFileInput = async () => {
//     // console.log("fileInput", fileInput.value);
//     // fileInput.value.click();
//     const data = await window.api.openFileDialog()
//     console.log('---data---', data)
//     file.value.name = data.fileName

//     sendFileVisible.value = true;
//   };

//   const updateProgress = (value) => {
//     console.log("进度：", value);
//     progress.value = value;
//     //实时修改上传进度，100时修改消息状态
//   };
//   const getFileSuffix = (filename) => {
//     const parts = filename.split(".");
//     return parts[parts.length - 1];
//   };
//   const getFileType = (filename) => {
//     const suffix = getFileSuffix(filename);
//     if (
//       suffix === "jpg" ||
//       suffix === "png" ||
//       suffix === "jpeg" ||
//       suffix === "gif"
//     ) {
//       return 0;
//     } else if (
//       suffix === "mp4" ||
//       suffix === "avi" ||
//       suffix === "mov" ||
//       suffix === "wmv" ||
//       suffix === "flv" ||
//       suffix === "mkv" ||
//       suffix === "rmvb" ||
//       suffix === "rm" ||
//       suffix === "3gp" ||
//       suffix === "webm" ||
//       suffix === "m4v" ||
//       suffix === "mpg"
//     ) {
//       return 1;
//     } else if (
//       suffix === "mp3" ||
//       suffix === "wav" ||
//       suffix === "wma" ||
//       suffix === "aac" ||
//       suffix === "flac" ||
//       suffix === "ogg" ||
//       suffix === "m4a" ||
//       suffix === "aiff" ||
//       suffix === "wma" ||
//       suffix === "amr" ||
//       suffix === "mid" ||
//       suffix === "ape"
//     ) {
//       return 1;
//     } else if (suffix === "doc" || suffix === "docx") {
//       return 2;
//     } else if (suffix === "xls" || suffix === "xlsx") {
//       return 3;
//     } else if (suffix === "pdf") {
//       return 4;
//     } else if (
//       suffix === "zip" ||
//       suffix === "rar" ||
//       suffix === "7z" ||
//       suffix === "tar" ||
//       suffix === "gz" ||
//       suffix === "iso" ||
//       suffix === "cab" ||
//       suffix === "dmg" ||
//       suffix === "lzh" ||
//       suffix === "arj" ||
//       suffix === "z" ||
//       suffix === "ace" ||
//       suffix === "lz"
//     ) {
//       return 6;
//     } else {
//       return 5;
//     }
//   };

//   return {
//     sendFileVisible,
//     file,
//     fileInput,
//     fileMessage,
//     progress,
//     selectAndSendFile,
//     cancelSendFile,
//     // handleFileChange,
//     triggerFileInput,
//     getFileType,
//   };
// }
