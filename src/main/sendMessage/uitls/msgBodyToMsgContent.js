/*
 * @Author: your name
 * @Date: 2025-01-08 15:53:49
 * @LastEditTime: 2025-01-09 10:01:08
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/uitls/msgBodyToMsgContent.js
 */


export function fileMsgBodyToMsgContent(messageBody) {
    const { fileUrl,
        fileName,
        fileSize,
        fileType,
        fileSuffix,
        fileState,
        fileUrlCdn,
        uploadId,
        taskFileName,
        percentage,
        localUrl,
        isUpload
    } = messageBody
    const msgContent = {
        fileURL: fileUrl,
        fileName: fileName,
        fileSize: fileSize,
        fileType: fileType,
        fileSuffix: fileSuffix,
        //上传
        // 0 未上传 上传中 1 上传成功,2,上传暂停  3, 上传失败
        // 下载
        // 0 未下载  下载中 1 下载完成  2 下载暂停  3 下载失败
        fileState: fileState ? fileState : 0,
        fileIsPay: 0,
        filePayPrice: "",
        filePayCurrency: "",
        fileUrlCdn: fileUrlCdn,
        uploadId: uploadId ? uploadId : '',
        taskFileName: taskFileName ? taskFileName : '',
        percentage: percentage ? percentage : 0,
        isUpload: isUpload ?? true,
        localUrl: localUrl ? localUrl : ''
    }
    const msgContentString = JSON.stringify(msgContent)
    return {
        msgContent,
        msgContentString
    }
}


export function videoMsgBodyToMsgContent(messageBody) {
    const { fileUrl,
        fileName,
        fileSize,
        fileType,
        fileSuffix,
        fileState,
        fileUrlCdn,
        uploadId,
        taskFileName,
        percentage,
        localUrl,
        videoImageUrl,
        videoImageWidth,
        videoImageHeight,
        videoImageLocalUrl,
        isUpload
    } = messageBody
    const msgContent = {
        fileURL: fileUrl,
        fileName: fileName,
        fileSize: fileSize,
        fileType: fileType,
        fileSuffix: fileSuffix,
        //上传
        // 0 未上传 上传中 1 上传成功,2,上传暂停  3, 上传失败
        // 下载
        // 0 未下载  下载中 1 下载完成  2 下载暂停  3 下载失败
        fileState: fileState ? fileState : 0,
        fileIsPay: 0,
        filePayPrice: "",
        filePayCurrency: "",
        fileUrlCdn: fileUrlCdn,
        uploadId: uploadId ? uploadId : '',
        taskFileName: taskFileName ? taskFileName : '',
        percentage: percentage ? percentage : 0,
        isUpload: isUpload ?? true,
        localUrl: localUrl ? localUrl : '',
        videoImageUrl,
        videoImageWidth,
        videoImageHeight,
        videoImageLocalUrl
    }
    const msgContentString = JSON.stringify(msgContent)
    return {
        msgContent,
        msgContentString
    }

}

export function imgMsgBodyToMsgContent(data) {
    const msgContent = {
        localUrl: data.messageBody.localUrl || data.localUrl,
        thumbURL: data.messageBody.smallImageUrl,
        thumbWidth: data.messageBody.smallImageWide,
        thumbHeight: data.messageBody.smallImageHeight,
        picWidth: data.messageBody.imageWide,
        picHeight: data.messageBody.imageHeight,
        picSuffix: data.messageBody.imageSuffix,
        picOriginalURL: data.messageBody.imageUrl,
        isDownloadBigImage: data.messageBody.isDownloadBigImage??null
    }

    const msgContentString = JSON.stringify(msgContent)
    return {
        msgContent,
        msgContentString
    }
}