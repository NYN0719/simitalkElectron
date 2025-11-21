import { useAsyncData } from "../http/index";
import { uploadOracleAddProgress } from "../http/file";
import { EventEmitter } from "events";
import fs from "fs";
import path from "path";

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 5MB
const MAX_RETRIES = 3; // 最大重试次数

interface ConstructorParams {
  uploadId: string;
  filePath: string;
  fileName?: string;
  chunkSize?: number;
}

export default class H5ImageUploader extends EventEmitter {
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
  private partInfoList: Array<{ etag: string; partNumber: number }>;
  private uploadErrorChunks: number[];
  private uploadUrl: string;
  private taskFileName: string;
  private taskUploadId: string;

  constructor({
    uploadId,
    filePath,
    fileName,
    chunkSize = DEFAULT_CHUNK_SIZE,
  }: ConstructorParams) {
    super();
    this.uploadId = uploadId;
    this.filePath = filePath;
    this.fileName = fileName || path.basename(filePath);
    this.chunkSize = chunkSize;
    this.abortController = new AbortController();
    this.totalChunks = 0;
    this.uploadQueue = [];
    this.maxConcurrentUploads = 1;
    this.fileSize = 0;
    this.isCancelled = false;
    this.completedChunks = 0;
    this.partInfoList = [];
    this.uploadErrorChunks = [];
    this.uploadUrl = "";
    this.taskFileName = "";
    this.taskUploadId = "";
  }

  // 开始上传
  async start(): Promise<void> {
    this.isCancelled = false;
    this.uploadQueue = [];

    try {
      // 获取文件信息
      const stats = fs.statSync(this.filePath);
      this.fileSize = stats.size;
      this.computedTotalChunks();

      // 创建上传任务 - 使用 createCommunityFileAuth
      const timestamp = new Date().getTime();
      const fileExtension = path.extname(this.fileName).slice(1);
      const newFileName = `${timestamp}.${fileExtension}`;
      
      const result = await useAsyncData('createCommunityFileAuth', { 
        fileName: newFileName,
        contentLength: this.fileSize
      });

      if (result.resultCode == 200) {
        const { uploadId, fileName, url, headers } = result.content;
        this.taskUploadId = uploadId;
        this.taskFileName = fileName;
        
        // 如果是小文件，直接上传
        if (this.totalChunks === 1) {
          await this.uploadSingleFile(url, headers);
        } else {
          // 大文件分片上传
          await this.uploadMultipart();
        }
      } else {
        throw new Error(`创建上传任务失败，错误码: ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log("文件上传出现错误", error.message);
      throw error;
    }
  }

  // 单文件上传（不分片）
  private async uploadSingleFile(url: string, headers: any[]): Promise<void> {
    try {
      const buffer = await this.readFileStream(0, this.fileSize);
      
      const uploadResult = await uploadOracleAddProgress({
        arrayBuffer: buffer,
        url,
        headers,
        signal: this.abortController.signal
      });

      if (uploadResult && uploadResult.status == 200) {
        this.uploadUrl = url.split('?')[0]; // 去掉查询参数
        this.completedChunks = 1;
        console.log("文件上传完成:", this.uploadUrl);
      } else {
        throw new Error("上传失败");
      }
    } catch (error: any) {
      console.log("单文件上传失败:", error.message);
      throw error;
    }
  }

  // 分片上传
  private async uploadMultipart(): Promise<void> {
    // 初始化上传队列
    for (let i = 0; i < this.totalChunks; i++) {
      this.uploadQueue.push(i);
    }

    await this.processQueue();
  }

  // 计算总切片数
  private computedTotalChunks(): void {
    this.totalChunks = Math.ceil(this.fileSize / this.chunkSize);
  }

  // 处理上传队列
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

    // 所有切片上传完成
    if (!this.isCancelled && this.uploadErrorChunks.length === 0) {
      console.log("所有切片上传完成");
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
    const start = chunkIndex * this.chunkSize;
    const end = Math.min(start + this.chunkSize, this.fileSize);

    try {
      // 读取文件切片
      const buffer = await this.readFileStream(start, end);

      // 获取上传认证信息
      const result = await useAsyncData('createCommunityFileAuth', {
        fileName: this.taskFileName,
        contentLength: end - start,
        uploadPartNum: chunkIndex + 1,
        uploadId: this.taskUploadId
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

          this.completedChunks++;
          this.logProgress();
        } else {
          if (signal.aborted) {
            console.log(`切片 ${chunkIndex} 上传被取消`);
            return;
          } else {
            console.log(`切片 ${chunkIndex} 上传返回空数据`);
            this.uploadErrorChunks.push(chunkIndex);
          }
        }
      } else {
        throw new Error(`获取上传认证信息失败，错误码: ${result.resultCode}`);
      }
    } catch (error: any) {
      console.log(`切片 ${chunkIndex} 上传失败:`, error.message);

      if (!signal.aborted && retryCount < MAX_RETRIES) {
        console.log(`切片 ${chunkIndex} 重试第 ${retryCount + 1} 次`);
        await new Promise((resolve) =>
          setTimeout(resolve, 1000 * (retryCount + 1))
        );
        return this.uploadChunk({
          signal,
          chunkIndex,
          retryCount: retryCount + 1,
        });
      } else {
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

  // 输出进度
  private logProgress(): void {
    const progressPercentage = Math.floor(
      (this.completedChunks / this.totalChunks) * 100
    );
    console.log(
      `上传进度: ${progressPercentage}% (${this.completedChunks}/${this.totalChunks} 切片)`
    );
  }

  // 获取上传URL
  getUploadUrl(): string {
    return this.uploadUrl;
  }

  // 取消上传
  async cancel(): Promise<void> {
    console.log("取消上传");
    this.isCancelled = true;
    this.abortController.abort();
  }
}
