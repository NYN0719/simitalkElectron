/*
 * 消息
 */

import { messageIdGenerator } from "@/common/utils/encrypt";
import {
    sendMessage,
} from "@/common/utils/ipcRendererEvents";

class BaseMsg {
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
class TextMsg extends BaseMsg {
    messageType = 0;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
    }
}

// 图片消息
class ImageMsg extends BaseMsg {
    messageType = 1;
    localUrl;
    constructor(data) {
        super(data)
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
            imageSuffix: picSuffix,
            isDownloadBigImage: data.msgContent.isDownloadBigImage
        }
    }
}

class FileMsg extends BaseMsg {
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
            localUrl: data.msgContent.localUrl,
            //文件下载地址
            fileSuffix: data.msgContent.fileSuffix,
            // 文件的本地地址
            fileUrlCdn: data.msgContent.fileUrlCdn || data.msgContent.fileURL,
            fileIcon: '',
            fileType: data.msgContent.fileType,
            fileState: data.msgContent.fileState,
            fileIsPay: data.msgContent.fileIsPay,
            isUpload: data.msgContent.isUpload,
        };
    }
}

class CardMsg extends BaseMsg {
    messageType = 6;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
    }
}

class VideoMsg extends BaseMsg {
    messageType = 13;
    constructor(data) {
        super(data)
        data.msgContent = JSON.parse(data.msgContent);
        this.fileSuffix = data.msgContent.fileSuffix;
        this.fileUrl = data.msgContent.fileURL;
        this.fileUrlCdn = data.msgContent.fileURL;
        this.fileState = 1;
        this.localUrl = data.msgContent.localUrl;
        // msgContent 是字符串需要格式化一下
        this.messageBody = {
            ...this.messageBody,
            ...data.msgContent,
            fileUrl: data.msgContent.fileURL,
        };
    }
}

// 引用类型的消息
class QuoteMsg extends BaseMsg {
    messageType = 25;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
        const messageBody = this.getMessageBody(data)
        this.messageBody = {
            ...this.messageBody,
            ...messageBody,
            callIdList: data.callIdList,
            callNameList: data.callNameList
        }
    }
    // 获取messageBody 的内容
    getMessageBody({ nowSession, quoteObj, msgContent }) {
        //thirdType: 会话类型
        //thirdID: 会话ID
        const { thirdID, thirdType } = nowSession
        const { avatar, clientMsgID, msgBelong, msgContent: chartMsgContent, msgState, msgTime, msgType, nickName, senderID, userNick, msgRiskInfo } = quoteObj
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
                name: userNick || nickName,
                avatar: avatar,
                userGroupNick: "", //用户群昵称
                userNick: userNick || nickName,
            },
            msgRiskInfo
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
            // console.log('---msgContent---',msgContent)
            const newQuoteData = {
                image: thumbURL,
                originalURL: picOriginalURL,
                imageHeight: picHeight,
                imageWidth: picWidth,
                isState: msgState,
                picSuffix,
                picName: '',
                fileReduceUrl: picOriginalURL,
                thumbWidth: thumbWidth,
                thumbHeight: thumbHeight,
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
                    type: fileType,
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

// 系统通知转发消息
class SystemNoticeForwardMsg extends BaseMsg {
    messageType = 71;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
        this.simiOfficialContent = data.msgContent;
        this.messageBody = {
            ...this.messageBody,
            messageContent: data.msgContent
        }
    }
}

// 外部转发消息
class OutLinkMsg extends BaseMsg {
    messageType = 70;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
        this.messageBody = {
            ...this.messageBody,
            messageContent: data.msgContent
        }
    }
}

// 文章消息
class ArticleMsg extends BaseMsg {
    messageType = 69;
    msgContent;
    constructor(data) {
        super(data);
        this.msgContent = data.msgContent;
        this.messageBody = {
            ...this.messageBody,
            messageContent: data.msgContent
        }
        // 如果有 thumbnailImagesPreview，添加到 messageBody
        if (data.thumbnailImagesPreview && data.thumbnailImagesPreview.length > 0) {
            this.messageBody.thumbnailImagesPreview = data.thumbnailImagesPreview;
        }
    }
}

//消息控制
class MessageManager {
    message = null;
    //发送消息
    sendMessage(message) {
        sendMessage(message || this.message);
    }
    getMessage(data) {
        let message = null;
        switch (data.msgType) {
            // 文本
            case 0:
                message = new TextMsg(data);
                break;
            //图片
            case 1:
                message = new ImageMsg(data);
                break;
            //文件   
            case 5:
                message = new FileMsg(data);
                break;
            // 名片
            case 6:
                message = new CardMsg(data);
                break;
            // 视频
            case 13:
                message = new VideoMsg(data);
                break;
            //引用    
            case 25:
                message = new QuoteMsg(data);
                break;
            //转发消息
            case 30:
                message = new ForwardMessage(data);
                break;
            // 文章消息
            case 69:
                message = new ArticleMsg(data);
                break;
            //外部转发消息
            case 70:
                message = new OutLinkMsg(data);
                break;
            case 71:
                message = new SystemNoticeForwardMsg(data);
                break;
            default:
                break;
        }
        this.message = message;
        return message;
    }
}




//获取消息
function getMessage(data) {
    let message = null;
    switch (data.msgType) {
        // 文本
        case 0:
            message = new TextMsg(data);
            break;
        //图片
        case 1:
            message = new ImageMsg(data);
            break;
        //文件   
        case 5:
            message = new FileMsg(data);
            break;
        //引用    
        case 25:
            message = new QuoteMsg(data);
            break;
        //转发消息
        case 30:
            message = new ForwardMessage(data);
            break;
        //外部转发消息
        case 70:
            message = new OutLinkMsg(data);
            break;
        default:
            break;
    }
    return message;

}

// 转发消息
class ForwardMessage {
    messageList = [];
    messageType = 30;

}

export {
    BaseMsg,
    TextMsg,
    ImageMsg,
    FileMsg,
    getMessage,
    ForwardMessage,
    MessageManager
}