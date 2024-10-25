/*
 * 发送消息的基本类型
 */

import { messageIdGenerator } from "@/common/utils/encrypt";
import {
    sendMessage,
} from "@/common/utils/ipcRendererEvents";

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
        console.log('---data---', data)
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

//文字图片和文件合并
function mergeQuoteData() {

}

// 引用类型的消息
class SendQuoteMsg extends SendBaseMsg {
    messageType = 25;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
        const messageBody = this.getMessageBody(data)
        this.messageBody = {
            ...this.messageBody,
            ...messageBody
        }
    }
    // 获取messageBody 的内容
    getMessageBody({ nowSession, quoteObj, msgContent }) {
        //thirdType: 会话类型
        const { thirdID, thirdType } = nowSession
        const { avatar, clientMsgID, msgBelong, msgContent: chartMsgContent, msgState, msgTime, msgType, nickName, senderID } = quoteObj
        //id 这一块比较乱
        this.chartType = thirdType
        this.targetID = thirdID;
        let quoteData = {
            messageType: msgType,
            // 消息的ID
            _id: clientMsgID,
            createdAt: msgTime,
            user: {
                // 消息所属人的id
                _id: senderID,
                name: nickName,
                avatar: avatar,
                userGroupNick: "", //用户群昵称
            }
        }

        if (msgType === 0) {
            const newQuoteData = {
                translateStatus: 0,
                "contentLanguage": "",
                "translationLanguage": "",
                isState: msgState,
                withdrawText: "",
                text: chartMsgContent
            }
            quoteData = { ...quoteData, ...newQuoteData }
        } else if (msgType === 1) {
            //图片
            const msgContent = JSON.parse(chartMsgContent);
            const { thumbURL, thumbWidth, thumbHeight, picWidth, picHeight, picSuffix, picOriginalURL } = msgContent;
            const newQuoteData = {
                image: picOriginalURL,
                originalURL: picOriginalURL,
                imageHeight: picHeight,
                imageWidth: picWidth,
                isState: msgState,
                picSuffix,
                picName: '',
            }
            quoteData = { ...quoteData, ...newQuoteData }

        } else if (msgType === 5) {
            //文本
            // msgContent 是字符串需要格式化一下
            const msgContent = JSON.parse(chartMsgContent);
            const { fileURL, fileName, fileSize, fileSuffix, fileUrlCdn, fileType, fileState, fileIsPay } = msgContent;
            const newQuoteData = {
                File: {
                    clicked: '',
                    fileName,
                    localFileName: fileURL,
                    fileSize,
                    isDownload: false,
                    type: 0,
                    uri: fileUrlCdn ? fileUrlCdn : fileURL,
                }
            }
            quoteData = { ...quoteData, ...newQuoteData }
        } else if (msgType === 25) {
            //引用消息
            const msgContent = JSON.parse(chartMsgContent)
            quoteData.text = msgContent.text;
        } else if (msgType === 30) {
            // 转发消息

        }
        const messageBody = {
            clientMessageContent: msgContent,
            quoteData: JSON.stringify(quoteData),
            cryptoVersion: 1
        }
        return messageBody
    }
}



//获取消息
function getMessage(data) {
    let message = null;
    switch (data.msgType) {
        // 文本
        case 0:
            message = new SendTextMsg(data);
            break;
        //图片
        case 1:
            message = new SendImageMsg(data);
            break;
        //文件   
        case 5:
            message = new SendFileMsg(data);
            break;
        //引用    
        case 25:
            message = new SendQuoteMsg(data);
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