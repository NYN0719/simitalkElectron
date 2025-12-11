import { MESSAGE_TYPE } from "@/constants";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { uploadImageToOSS } from "@/api";
const { ipcRenderer } = window.electron;
const { saveImageByBase64 } = window.api;
const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".bmp",
  ".webp",
  ".heic",
  ".heif",
  ".tiff",
]);

const VIDEO_EXTENSIONS = new Set([
  ".mp4",
  ".mov",
  ".avi",
  ".mkv",
  ".flv",
  ".wmv",
  ".m4v",
  ".webm",
]);

const DEFAULT_IMAGE_SIZE = 200;

const stripFileProtocol = (p) =>
  typeof p === "string" ? p.replace(/^file:\/\//, "") : "";

const getBaseName = (p) => {
  const normalized = stripFileProtocol(p);
  if (!normalized) return "";
  const parts = normalized.split(/[/\\]/);
  return parts.pop() || "";
};

const getExtName = (p) => {
  const normalized = stripFileProtocol(p);
  if (!normalized) return "";
  const lastDot = normalized.lastIndexOf(".");
  if (lastDot === -1) return "";
  return normalized.slice(lastDot);
};

const safeDecodeURIComponent = (value) => {
  try {
    return decodeURIComponent(value);
  } catch (error) {
    return value;
  }
};

/**
 * 将分享协议里的 data 转换为可直接用于转发的消息结构
 */
export class ShareForwardBuilder {
  constructor(rawData) {
    this.rawData = rawData || "";
  }

  normalizeRaw() {
    const decoded = safeDecodeURIComponent(this.rawData);
    return decoded?.trim() || "";
  }

  normalizeLocalPath(rawPath) {
    if (!rawPath) return "";
    const withoutProtocol = stripFileProtocol(rawPath);
    const restoredPath = withoutProtocol.replace(/\+/g, "%20");
    return safeDecodeURIComponent(restoredPath);
  }

  async ensureLocalPath(raw) {
    const candidate = this.normalizeLocalPath(raw);
    if (!candidate) return null;
    try {
      const result = await window.api.checkFileExists(candidate);
      return result?.exists ? candidate : null;
    } catch (error) {
      console.error("检查本地文件失败:", error);
      return null;
    }
  }

  async getFileSizeSafe(filePath) {
    try {
      const result = await window.api.getFileSize(filePath);
      if (result && typeof result === "number") {
        return result;
      }
    } catch (error) {
      console.error("获取文件大小失败:", error);
    }
    return 0;
  }

  buildBasePayload(msgType, extra = {}) {
    const now = Date.now();
    const clientMsgID = messageIdGenerator();
    return {
      _id: clientMsgID,
      clientMsgID,
      messageType: msgType,
      msgType,
      createdAt: now,
      msgTime: now,
      ...extra,
    };
  }

  buildText(content) {
    return this.buildBasePayload(MESSAGE_TYPE.TEXT, {
      msgContent: content,
    });
  }

  async buildImage(filePath, ext) {
    const fileName = getBaseName(filePath);
    const suffix = (ext || "").replace(".", "");
    const msgContent = JSON.stringify({
      picWidth: DEFAULT_IMAGE_SIZE,
      picHeight: DEFAULT_IMAGE_SIZE,
      thumbWidth: DEFAULT_IMAGE_SIZE,
      thumbHeight: DEFAULT_IMAGE_SIZE,
      picSuffix: suffix,
      thumbURL: filePath,
      picOriginalURL: filePath,
      localUrl: filePath,
      isDownloadBigImage: true,
    });

    return this.buildBasePayload(MESSAGE_TYPE.IMAGE, {
      localUrl: filePath,
      fileName,
      fileSuffix: suffix,
      msgContent,
    });
  }

  async buildVideo(filePath, ext) {
    const fileName = getBaseName(filePath);
    const suffix = (ext || "").replace(".", "");
    const fileSize = await this.getFileSizeSafe(filePath);
    const base64Data = await ipcRenderer.invoke('capture-first-frame', filePath);
    const videoImageResult = await saveImageByBase64(base64Data);
    const videoImageLocalUrl = videoImageResult.filePath;
    const { width, height } = await ipcRenderer.invoke('getImageWidthAndHeight', videoImageLocalUrl);
    const result = await uploadImageToOSS({
        fileName: fileName,
        videoImageLocalUrl: videoImageLocalUrl,
    });
    let videoImageUrl = "";
    if(result && result.success){
        videoImageUrl = result.uploadUrl;
    }
   const videoResult = await ipcRenderer.invoke('start-common-upload-file', {
        uploadId: fileName+new Date().getTime(),
        filePath: filePath,
        fileName: fileName,
        chunkSize: 5 * 1024 * 1024,
      });
    let videoUrl = "";
    if(videoResult && videoResult.success){
        videoUrl = videoResult.uploadUrl;
    }
    const msgContent = JSON.stringify({
      fileName,
      fileSize,
      fileSuffix: suffix,
      fileType: suffix ? `video/${suffix}` : "video",
      localUrl: filePath,
      fileURL: videoUrl,
      videoImageLocalUrl: videoImageLocalUrl,
      videoImageUrl: videoImageUrl,
      videoImageHeight: height,
      videoImageWidth: width,
      isUpload: false,
      fileState: 1,
    });

    return this.buildBasePayload(MESSAGE_TYPE.VIDEO, {
      localUrl: filePath,
      fileName,
      fileSize,
      fileSuffix: suffix,
      msgContent,
    });
  }

  async buildFile(filePath, ext) {
    const fileName = getBaseName(filePath);
    const suffix = (ext || "").replace(".", "");
    const fileSize = await this.getFileSizeSafe(filePath);
    const fileResult = await ipcRenderer.invoke('start-common-upload-file', {
        uploadId: fileName+new Date().getTime(),
        filePath: filePath,
        fileName: fileName,
        chunkSize: 5 * 1024 * 1024,
      });
    console.log('result',fileResult,filePath,fileSize)
    let fileUrl = "";
    if(fileResult && fileResult.success){
        fileUrl = fileResult.uploadUrl;
    }
    const msgContent = JSON.stringify({
      fileName,
      fileSize,
      fileSuffix: suffix,
      fileType: suffix ? `.${suffix}` : "",
      localUrl: filePath,
      fileURL: fileUrl,
      isUpload: false,
      fileState: 1,
    });

    return this.buildBasePayload(MESSAGE_TYPE.FILE, {
      localUrl: filePath,
      fileName,
      fileSize,
      fileSuffix: suffix,
      msgContent,
    });
  }

  async build() {
    const normalized = this.normalizeRaw();
    if (!normalized) {
      return null;
    }

    const localPath = await this.ensureLocalPath(normalized);
    if (!localPath) {
      return this.buildText(normalized);
    }

    const ext = getExtName(localPath).toLowerCase();

    if (IMAGE_EXTENSIONS.has(ext)) {
      return this.buildImage(localPath, ext);
    }

    if (VIDEO_EXTENSIONS.has(ext)) {
      return this.buildVideo(localPath, ext);
    }

    return this.buildFile(localPath, ext);
  }
}

export const isShareImage = (ext) =>
  IMAGE_EXTENSIONS.has(ext?.toLowerCase?.() || "");
export const isShareVideo = (ext) =>
  VIDEO_EXTENSIONS.has(ext?.toLowerCase?.() || "");

