/*
 * 发送消息的基本类型
 */

import { messageIdGenerator } from "@/common/utils/encrypt";

class SendBaseMsg {
    chartType;
    targetID;
    messageBody = {
        // 唯一id，用于标识消息
        clientMessageId: ''
    };
    msgID = "";
    constructor(data) {
        this.chartType = data.chartType;
        this.targetID = data.targetID;
        const id = messageIdGenerator();
        this.messageBody.clientMessageId = id;
        this.msgID = id
        if (data.messageBody) {
            this.messageBody = { ...this.messageType, ...data.messageBody }
        }

    }
}
// 文本消息
class SendTextMsg extends SendBaseMsg {
    messageType = 0;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
    }
}

// 图片消息
class SendImageMsg extends SendBaseMsg {
    messageType = 1;
    localUrl;
    constructor(data) {
        super(data)
        console.log('---data---',data)
        this.localUrl = data.localUrl;
        data.msgContent = JSON.parse(data.msgContent);
        const { thumbURL, thumbWidth, thumbHeight, picWidth, picHeight, picSuffix, picOriginalURL } = data.msgContent;
        this.messageBody = {
            ...this.messageBody,
            smallImageUrl: thumbURL,
            smallImageWide: thumbWidth,
            smallImageHeight: thumbHeight,
            imageUrl: picOriginalURL,
            imageWide: picWidth,
            imageHeight: picHeight,
            imageSuffix: picSuffix
        }
    }
}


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

const getFileSuffix = (filename) => {
    const parts = filename.split(".");
    return parts[parts.length - 1];
};
class SendFileMsg extends SendBaseMsg {
    messageType = 5;
    constructor(data) {
        super(data)
        // msgContent 是字符串需要格式化一下
        data.msgContent = JSON.parse(data.msgContent);
        this.messageBody = {
            ...this.messageBody,
            fileUrl: data.msgContent.fileURL,
            fileName: data.msgContent.fileName,
            fileSize: data.msgContent.fileSize,
            //文件下载地址
            fileSuffix: data.msgContent.fileSuffix,
            // 文件的本地地址
            fileUrlCdn: data.msgContent.fileUrlCdn,
            fileIcon: '',
            fileType: data.msgContent.fileType,
            fileState: data.msgContent.fileState,
            fileIsPay: data.msgContent.fileIsPay,
        };
    }
}

//获取消息
function getMessage(data) {
    let message = null;
    switch (data.msgType) {
        case 0:
            message = new SendTextMsg(data);
            break;
        case 1:
            message = new SendImageMsg(data);
            break;
        case 5:
            message = new SendFileMsg(data);
            break;
        default:
            break;
    }
    return message;

}

// 转发消息
class SendForwardMessage {
    messageList = [];
    messageType = 30;

}

export {
    SendBaseMsg,
    SendTextMsg,
    SendImageMsg,
    SendFileMsg,
    getMessage,
    SendForwardMessage
}