/*
 * @Author: your name
 * @Date: 2024-10-29 11:09:16
 * @LastEditTime: 2024-11-05 20:05:50
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useFile.js
 */
// 文件上传钩子
import { ref, computed } from 'vue'
import {
    sendMessage,
    insertImageChat,
    insertFileChat,
    updateChartItem,
} from "@/common/utils/ipcRendererEvents";
import { useChatStore } from "@/store/pinia";
import { uploadFile } from "@/api";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { formatBytes } from "@/common/utils";

export default function useFile() {
    const chatStore = useChatStore();
    const sendFileVisible = ref(false);
    const loading = ref(false);
    const file = ref(null);
    const fileInput = ref(null);
    const fileMessage = ref("");
    const progress = ref(-1);//文件上传进度
    const nowSession = computed(() => {
        return ref(chatStore.nowSession).value;
    });
    const selectAndSendFile = async () => {
        console.log('111',fileInput.value)
        loading.value = true;
        if (fileMessage.value) {
            const sendData = {
                messageType: 0,
                chartType: nowSession.value.thirdType,
                msgContent: fileMessage.value,
                targetID: nowSession.value.thirdID,
            };
            sendMessage(sendData);
        }
        //文件消息入库
        const clientMessageId = messageIdGenerator();
        const fileDataLocal = {
            messageType: 5,
            chartType: nowSession.value.thirdType,
            targetID: nowSession.value.thirdID,
            messageBody: {
                clientMessageId,
                localUrl: file.value.path,
                fileName: file.value.name,
                fileUrl: file.value.path,
                fileType: getFileType(file.value.name),
                fileSuffix: getFileSuffix(file.value.name),
                fileSize: formatBytes(file.value.size),
                // fileUrlCdn: userUploadFileObj.content.fileUrl,
                fileUrlCdn: "", //暂时不使用cdn
            },
        };
        insertFileChat(fileDataLocal);
        loading.value = false;
        sendFileVisible.value = false;
        //上传文件并发送socket消息
        if (fileInput.value) {
            fileInput.value.value = null;
        }
        let userUploadFileObj = await uploadFile(file.value, updateProgress);

        if (userUploadFileObj.resultCode === "200") {

            const fileData = {
                messageType: 5,
                chartType: nowSession.value.thirdType,
                targetID: nowSession.value.thirdID,
                messageBody: {
                    clientMessageId,
                    fileName: file.value.name,
                    fileUrl: file.value.path,
                    fileUrlCdn: userUploadFileObj.content.fileUrl,
                    fileType: getFileType(file.value.name),
                    fileSuffix: getFileSuffix(file.value.name),
                    fileSize: formatBytes(file.value.size),
                },
            };
            sendMessage(fileData);
            // fileData.fileUrlCdn = userUploadFileObj.content.fileUrl
        }
        loading.value = false;
        fileMessage.value = "";
        file.value = null;
       
    };
    const cancelSendFile = () => {
        sendFileVisible.value = false;
        setTimeout(() => {
            fileMessage.value = "";
            file.value = null;
            loading.value = false
        }, 300);
    };
    const handleFileChange = (event) => {
        file.value = event.target.files[0];
        if (file.value.size > 200 * 1024 * 1024) {
            $message.error("文件大小超过200M，请重新选择！");
        } else {
            //展开发送文件框
            sendFileVisible.value = true;
        }
    };
    const triggerFileInput = () => {
        console.log('fileInput', fileInput.value);
        fileInput.value.click();
    };

    const updateProgress = (value) => {
        console.log("进度：", value);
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
        loading,
        file,
        fileInput,
        fileMessage,
        progress,
        selectAndSendFile,
        cancelSendFile,
        handleFileChange,
        triggerFileInput,
        getFileType
    }
}