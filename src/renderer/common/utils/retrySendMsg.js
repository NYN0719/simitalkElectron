import useFile from "@/hook/useFile";

const retrySendVideoMsg = async(data) => {
  const { retryUploadFile } = useFile();
  let fileData = {
    chartType: data.thirdType,
    targetID: data.thirdID,
    messageType: data.msgType,
    msgState: 1,
    clientMessageId: data.clientMsgID,
    path: data.fileUrl,
    messageBody: {
      ...data,
      clientMessageId: data.clientMsgID,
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
      isUpload: true,
      videoImageLocalUrl: data.videoImageLocalUrl,
    },
  };
  let params = {
    ...data,
    messageType: data.msgType,
    filePath: data.fileUrl,
    fileName: data.fileName,
    clientMsgID: data.clientMessageId,
    fileData,
  };

  await retryUploadFile(params);
};

export { retrySendVideoMsg };
