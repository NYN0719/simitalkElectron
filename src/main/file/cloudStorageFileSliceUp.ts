import {
  createCloudStorageMultipartUploadPartAuthenticationInfo,
  createChatFileMultipartUploadPartAuthenticationInfo,
  uploadOracleAddProgress,
  commitChatFileMultipartUpload,
  listChatFileMultipartUploadParts
} from "../http/file";
import { EventEmitter } from "events";
import fs from "fs";
import path from "path";
import { fileSliceUploaderMap } from "../ipcMain/ipcMainFile";

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 5MB
const MAX_RETRIES = 3; // 最大重试次数
const RETRY_DELAY = 1000; // 重试延迟 (毫秒)

interface ConstructorParams {
  uploadId: string;
  filePath: string;
  fileName?: string;
  chunkSize?: number;
  uploadStartFunc?: Function;
  uploadContinueFunc?: Function;
  uploadingFunc?: Function;
  uploadCompleteFunc?: Function;
  uploadErrorFunc?: Function;
}

interface UploadResult {
  url: string;
  headers: Array<Record<string, string>>;
}

export default class FileSliceUploader extends EventEmitter {
  // 静态方法：检查是否有正在进行的上传并继续
  static async continueUploadIfExists(uploadId: string): Promise<boolean> {
    if (fileSliceUploaderMap.has(uploadId)) {
      const uploader = fileSliceUploaderMap.get(uploadId);
      if (uploader) {
        console.log(`找到上传实例 ${uploadId}，继续上传`);
        await uploader.continue();
        return true;
      }
    }
    console.log(`未找到上传实例 ${uploadId}`);
    return false;
  }

  // 静态方法：获取上传进度
  static getUploadProgress(uploadId: string): { completed: number; total: number; percentage: number } | null {
    if (fileSliceUploaderMap.has(uploadId)) {
      const uploader = fileSliceUploaderMap.get(uploadId);
      if (uploader) {
        const percentage = uploader.totalChunks > 0
          ? Math.floor((uploader.completedChunks / uploader.totalChunks) * 100)
          : 0;
        return {
          completed: uploader.completedChunks,
          total: uploader.totalChunks,
          percentage
        };
      }
    }
    return null;
  }

  private abortController: AbortController;
  private chunkSize: number;
  private totalChunks: number;
  private uploadQueue: number[];
  private maxConcurrentUploads: number;
  private fileSize: number;
  private isCancelled: boolean;
  private filePath: string;
  private fileName: string;
  private completedChunks: number;
  private uploadId: string;
  private taskFileName: string;
  private partInfoList: Array<{ etag: string; partNumber: number }>;
  private uploadErrorChunks: number[];
  private uploadStartFunc?: Function;
  private uploadContinueFunc?: Function;
  private uploadingFunc?: Function;
  private uploadCompleteFunc?: Function;
  private uploadErrorFunc?: Function;
  private uploadUrl: string;
  constructor({
    uploadId,
    filePath,
    fileName,
    chunkSize = DEFAULT_CHUNK_SIZE,
    uploadStartFunc,
    uploadContinueFunc,
    uploadingFunc,
    uploadCompleteFunc,
    uploadErrorFunc,
  }: ConstructorParams) {
    super();
    this.uploadId = uploadId;
    this.filePath = filePath;
    this.fileName = fileName || path.basename(filePath);
    this.chunkSize = chunkSize;
    this.abortController = new AbortController();
    this.totalChunks = 0;
    this.uploadQueue = [];
    this.maxConcurrentUploads = 1; // 上传并发数设为1，避免服务器压力
    this.fileSize = 0;
    this.isCancelled = false;
    this.completedChunks = 0;
    this.taskFileName = "";
    this.partInfoList = [];
    this.uploadErrorChunks = [];
    this.uploadStartFunc = uploadStartFunc;
    this.uploadContinueFunc = uploadContinueFunc;
    this.uploadingFunc = uploadingFunc;
    this.uploadCompleteFunc = uploadCompleteFunc;
    this.uploadErrorFunc = uploadErrorFunc;
    this.uploadUrl = "";
  }

  // 开始新的上传
  async start(): Promise<void> {
    this.isCancelled = false;
    this.uploadQueue = [];
    this.uploadStartFunc ? this.uploadStartFunc() : "";

    if (fileSliceUploaderMap.has(this.uploadId)) {
      fileSliceUploaderMap.delete(this.uploadId);
    }
    fileSliceUploaderMap.set(this.uploadId, this);

    try {
      // 获取文件信息
      const stats = fs.statSync(this.filePath);
      this.fileSize = stats.size;
      this.computedTotalChunks();

      // 创建分片上传
      const timestamp = new Date().getTime();
      const result = await createCloudStorageMultipartUploadPartAuthenticationInfo({ 
        fileName: `${timestamp}.${path.extname(this.fileName).slice(1)}` ,
        contentLength: this.fileSize
      });

      if (result.resultCode == 200) {
        const { uploadId, fileName } = result.content;
        this.uploadId = uploadId;
        this.taskFileName = fileName;
        
        // 初始化上传队列
        for (let i = 0; i < this.totalChunks; i++) {
          this.uploadQueue.push(i);
        }

        await this.processQueue();
      } else {
        throw new Error(`创建分片上传失败，错误码: ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log("文件上传出现错误", error.message);
      fileSliceUploaderMap.delete(this.uploadId);
      this.uploadErrorFunc ? this.uploadErrorFunc(error) : "";
    }
  }

  // 继续上传（断点续传）
  async continue(): Promise<void> {
    console.log("开始继续上传，从断点恢复");
    this.isCancelled = false;

    // 重新创建 AbortController
    this.abortController = new AbortController();

    this.uploadContinueFunc ? this.uploadContinueFunc() : "";

    // 确保实例在 Map 中
    if (!fileSliceUploaderMap.has(this.uploadId)) {
      fileSliceUploaderMap.set(this.uploadId, this);
    }

    try {
      // 如果文件信息不完整，重新获取
      if (this.fileSize === 0 || this.totalChunks === 0) {
        console.log("文件信息不完整，重新获取文件信息");
        const stats = fs.statSync(this.filePath);
        this.fileSize = stats.size;
        this.computedTotalChunks();
      }

      // 重新扫描已上传的切片并构建上传队列
      await this.rescanAndBuildQueue();

      // 如果所有切片都已上传完成，直接提交
      if (this.uploadQueue.length === 0 && this.completedChunks === this.totalChunks) {
        console.log("所有切片已上传完成，开始提交文件");
        await this.performCommit();
        return;
      }

      console.log(`继续上传，剩余 ${this.uploadQueue.length} 个切片，已完成 ${this.completedChunks}/${this.totalChunks}`);
      await this.processQueue();
    } catch (error: any) {
      console.log("继续上传出现错误", error.message);
      fileSliceUploaderMap.delete(this.uploadId);
      this.uploadErrorFunc ? this.uploadErrorFunc(error) : "";
    }
  }

  // 计算总切片数
  private computedTotalChunks(): void {
    this.totalChunks = Math.ceil(this.fileSize / this.chunkSize);
  }

  // 初始上传时构建队列（所有切片都需要上传）
  private getUploadQueue(): void {
    this.uploadQueue = [];
    this.completedChunks = 0;
    for (let i = 0; i < this.totalChunks; i++) {
      this.uploadQueue.push(i);
    }
  }

  // 继续上传时重新扫描并构建队列
  private async rescanAndBuildQueue(): Promise<void> {
    this.uploadQueue = [];
    this.completedChunks = 0;
    this.partInfoList = [];

    console.log(`重新扫描已上传切片，总切片数: ${this.totalChunks}`);

    try {
      // 调用 listChatFileMultipartUploadParts 来获取已上传的切片信息
      const result = await listChatFileMultipartUploadParts({ 
        fileName: this.taskFileName, 
        uploadId: this.uploadId 
      });

      if (result.resultCode == 200) {
        const multipartUploadPartSummaryList = result?.content?.multipartUploadPartSummaryList ?? [];
        
        // 重新构建上传队列
        for (let i = 0; i < this.totalChunks; i++) {
          if (multipartUploadPartSummaryList.filter((item: any) => item.partNumber === i + 1).length === 0) {
            this.uploadQueue.push(i);
          } else {
            // 已上传的切片数量
            this.completedChunks++;
          }
        }

        this.partInfoList = multipartUploadPartSummaryList.map((item: any) => ({ 
          etag: item.etag, 
          partNumber: item.partNumber 
        }));

        console.log(`重新扫描完成，已完成: ${this.completedChunks}，待上传: ${this.uploadQueue.length}`);
      } else {
        throw new Error(`listChatFileMultipartUploadParts code ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log('重新扫描已上传切片失败', error);
      // 如果扫描失败，重新开始所有切片的上传
      for (let i = 0; i < this.totalChunks; i++) {
        this.uploadQueue.push(i);
      }
      this.completedChunks = 0;
      this.partInfoList = [];
    }
  }

  // 设置已上传的切片信息（用于断点续传）
  setUploadedParts(uploadedParts: Array<{ etag: string; partNumber: number }>): void {
    this.partInfoList = uploadedParts;
    this.completedChunks = uploadedParts.length;
    
    // 构建剩余需要上传的切片队列
    for (let i = 0; i < this.totalChunks; i++) {
      if (!uploadedParts.find(part => part.partNumber === i + 1)) {
        this.uploadQueue.push(i);
      }
    }
    
    console.log(`设置已上传切片信息，已完成: ${this.completedChunks}，待上传: ${this.uploadQueue.length}`);
  }

  private async processQueue(): Promise<void> {
    while (this.uploadQueue.length > 0) {
      if (this.isCancelled) {
        break;
      }

      const promises: any = [];
      for (
        let i = 0;
        i < this.maxConcurrentUploads && this.uploadQueue.length > 0;
        i++
      ) {
        const chunkIndex = this.uploadQueue.shift() as number;
        promises.push(
          this.uploadChunk({ chunkIndex, signal: this.abortController.signal })
        );
      }
      await Promise.all(promises);
    }

    // 所有切片上传完成后提交
    if (!this.isCancelled) {
      await this.performCommit();
    }
  }

  // 上传单个切片
  private async uploadChunk({
    signal,
    chunkIndex,
    retryCount = 0,
  }: {
    signal: AbortSignal;
    chunkIndex: number;
    retryCount?: number;
  }): Promise<void> {
    console.log(`开始上传切片 ${chunkIndex}`);
    const maxRetries = 3;
    const start = chunkIndex * this.chunkSize;
    const end = Math.min(start + this.chunkSize, this.fileSize);

    try {
      // 读取文件切片
      const buffer = await this.readFileStream(start, end);

      // 获取上传认证信息
      const result = await createChatFileMultipartUploadPartAuthenticationInfo({
        fileName: this.taskFileName,
        contentLength: end - start,
        uploadPartNum: chunkIndex + 1,
        uploadId: this.uploadId
      });

      if (result.resultCode == 200) {
        const { url, headers } = result.content;
        
        // 上传切片
        const uploadResult = await uploadOracleAddProgress({
          arrayBuffer: buffer,
          url,
          headers,
          signal
        });

        if (uploadResult && uploadResult.status == 200) {
          const { etag } = uploadResult.headers;
          this.partInfoList.push({
            etag,
            partNumber: chunkIndex + 1
          });

          // 更新已上传的切片数量并输出进度
          this.completedChunks++;
          this.logProgress();
        } else {
          // 检查是否是因为请求被取消
          if (signal.aborted) {
            console.log(`切片 ${chunkIndex} 上传被取消`);
            return;
          } else {
            console.log(`切片 ${chunkIndex} 上传返回空数据，可能是网络问题`);
            this.uploadErrorChunks.push(chunkIndex);
          }
        }
      } else {
        throw new Error(`获取上传认证信息失败，错误码: ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log(`切片 ${chunkIndex} 上传失败:`, error.message);

      // 如果不是取消操作且还有重试次数，则重试
      if (!signal.aborted && retryCount < maxRetries) {
        console.log(`切片 ${chunkIndex} 重试第 ${retryCount + 1} 次`);
        await new Promise((resolve) =>
          setTimeout(resolve, RETRY_DELAY * (retryCount + 1))
        );
        return this.uploadChunk({
          signal,
          chunkIndex,
          retryCount: retryCount + 1,
        });
      } else {
        // 重试次数用完或被取消，加入错误队列
        this.uploadErrorChunks.push(chunkIndex);
      }
    }
  }

  // 读取文件流
  private readFileStream(start: number, end: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      let chunks: Buffer[] = [];
      const readStream = fs.createReadStream(this.filePath, { start, end: end - 1 });
      
      readStream.on('data', (chunk) => {
        chunks.push(chunk as Buffer);
      });
      
      readStream.on('end', () => {
        const buffer = Buffer.concat(chunks);
        resolve(buffer);
      });
      
      readStream.on('error', (err) => {
        console.error('读取文件错误:', err);
        reject(new Error('读取文件切片失败'));
      });
    });
  }

  private logProgress(): void {
    console.log('completedChunks', this.completedChunks);
    const progressPercentage = Math.floor(
      (this.completedChunks / this.totalChunks) * 100
    );
    console.log(
      `上传进度: ${progressPercentage}% (${this.completedChunks}/${this.totalChunks} 切片)`
    );
    this.uploadingFunc ? this.uploadingFunc(progressPercentage) : "";
  }

  // 执行文件提交的通用方法
  private async performCommit(): Promise<void> {
    // 处理上传失败的切片
    while (this.uploadErrorChunks.length > 0 && MAX_RETRIES > 0) {
      const chunkIndex = this.uploadErrorChunks.shift() as number;
      await this.uploadChunk({ chunkIndex, signal: this.abortController.signal });
    }

    if (this.uploadErrorChunks.length > 0) {
      console.log("重试三次上传失败，结束上传");
      return;
    }

    try {
      const result = await commitChatFileMultipartUpload({
        uploadId: this.uploadId,
        fileName: this.taskFileName,
        partInfoList: JSON.stringify(this.partInfoList)
      });

      if (result.resultCode == 200) {
        console.log("文件上传完成:", result.content.url);
        this.uploadCompleteFunc ? this.uploadCompleteFunc(result.content.url) : "";
        this.uploadUrl = result.content.url;
        // 从Map中删除上传器实例
        if (fileSliceUploaderMap.has(this.uploadId)) {
          fileSliceUploaderMap.delete(this.uploadId);
        }
      } else {
        throw new Error(`提交文件失败，错误码: ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log("提交文件出现错误", error.message);
      fileSliceUploaderMap.delete(this.uploadId);
      this.uploadErrorFunc ? this.uploadErrorFunc(error) : "";
    }
  }

  // 暂停上传（保留状态以便继续）
  async pause(cb?: Function): Promise<void> {
    console.log("暂停上传，保留状态以便继续");
    this.isCancelled = true;
    this.abortController.abort();
    this.uploadQueue = []; // 只清空当前队列
    cb && typeof cb === 'function' && cb();
  }

  // 完全取消上传（清理所有状态）
  async cancel(cb?: Function): Promise<void> {
    console.log("完全取消上传，清理所有状态");
    this.isCancelled = true;
    this.abortController.abort();

    // 重置所有状态
    this.uploadQueue = [];
    this.completedChunks = 0;
    this.fileSize = 0;
    this.totalChunks = 0;
    this.partInfoList = [];
    this.uploadErrorChunks = [];

    // 从 Map 中删除实例
    fileSliceUploaderMap.delete(this.uploadId);

    cb && typeof cb === 'function' && cb();
  }

  getUploadUrl(): string {
    return this.uploadUrl;
  }

  // 获取上传进度
  getUploadProgress(): { uploadedChunks: number; totalChunks: number; progress: number } {
    const progress = this.totalChunks > 0 ? (this.completedChunks / this.totalChunks) * 100 : 0;
    return {
      uploadedChunks: this.completedChunks,
      totalChunks: this.totalChunks,
      progress: Math.floor(progress)
    };
  }

  // 延迟函数
  delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 取消或暂停上传
  async cancelOrPause(): Promise<void> {
    this.isCancelled = true;
    this.abortController.abort(); // 取消所有上传请求
    console.log("上传已取消或暂停");
  }

  // 继续上传（断点续传的另一种实现）
  async resume(data: {
    uploadId: string;
    taskFileName: string;
    fileName: string;
    fileURL: string;
    msgType: number;
    percentage: number;
  }): Promise<void> {
    const {
      uploadId,
      taskFileName,
      fileName,
    } = data;

    this.fileName = fileName;
    this.taskFileName = taskFileName;
    this.uploadId = uploadId;

    try {
      if (!taskFileName || !uploadId) {
        return;
      }

      const result = await listChatFileMultipartUploadParts({ 
        fileName: taskFileName, 
        uploadId 
      });

      console.log('resume result', result);

      if (result.resultCode == 200) {
        const multipartUploadPartSummaryList = result?.content?.multipartUploadPartSummaryList ?? [];
        this.computedTotalChunks();

        // 重新构建上传队列
        this.uploadQueue = [];
        this.completedChunks = 0;
        this.partInfoList = [];

        for (let i = 0; i < this.totalChunks; i++) {
          if (multipartUploadPartSummaryList.filter((item: any) => item.partNumber === i + 1).length === 0) {
            this.uploadQueue.push(i);
          } else {
            // 已上传的切片数量
            this.completedChunks++;
          }
        }

        this.partInfoList = multipartUploadPartSummaryList.map((item: any) => ({ 
          etag: item.etag, 
          partNumber: item.partNumber 
        }));

        console.log(`断点续传，已完成: ${this.completedChunks}，待上传: ${this.uploadQueue.length}`);
        await this.processQueue();
      } else {
        throw new Error(`listChatFileMultipartUploadParts code ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log('resume error', error);
      this.uploadErrorFunc ? this.uploadErrorFunc(error) : "";
    }
  }

  // 重置切片
  async reset(): Promise<void> {
    this.completedChunks = 0;
    this.uploadQueue = [];
    this.partInfoList = [];
    this.uploadErrorChunks = [];
    
    const stats = fs.statSync(this.filePath);
    this.fileSize = stats.size;
    this.totalChunks = Math.ceil(stats.size / this.chunkSize);
    
    for (let i = 0; i < this.totalChunks; i++) {
      this.uploadQueue.push(i);
    }
    console.log('切片已重置');
  }
}
