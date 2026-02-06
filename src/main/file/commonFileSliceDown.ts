import {
  getPrivateFileHeadSignature,
  getPrivateFileSignature,
  getFileDownHeaders,
  downLoadChunkOracle,
} from "../http/file";
import { EventEmitter } from "events";
import fs from "fs";
import path from "path"; // 确保引入 path 模块
import { app } from "electron";
import { fileSliceDownloaderMap } from "../ipcMain/ipcMainFile";

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 1MB
let retries = 3; // 最大重试次数

interface ConstructorParams {
  downloadId: string;
  fileUrl: string;
  fileName?: string;
  downloadPath?: string;
  downloadStartFunc?: Function;
  downloadContinueFunc?: Function;
  downloadingFunc?: Function;
  downloadComplateFunc?: Function;
  downloadErrorFunc?: Function;
  isNeedSignature?: boolean;
}

interface SignatureResult {
  url: string;
  headers: Array<Record<string, string>>;
}

export default class FileSliceDownloader extends EventEmitter {
  // 静态方法：检查是否有正在进行的下载并继续
  static async continueDownloadIfExists(downloadId: string): Promise<boolean> {
    if (fileSliceDownloaderMap.has(downloadId)) {
      const downloader = fileSliceDownloaderMap.get(downloadId);
      if (downloader) {
        console.log(`找到下载实例 ${downloadId}，继续下载`);
        await downloader.continue();
        return true;
      }
    }
    console.log(`未找到下载实例 ${downloadId}`);
    return false;
  }

  // 静态方法：获取下载进度
  static getDownloadProgress(downloadId: string): { completed: number; total: number; percentage: number } | null {
    if (fileSliceDownloaderMap.has(downloadId)) {
      const downloader = fileSliceDownloaderMap.get(downloadId);
      if (downloader) {
        const percentage = downloader.totalChunks > 0
          ? Math.floor((downloader.completedChunks / downloader.totalChunks) * 100)
          : 0;
        return {
          completed: downloader.completedChunks,
          total: downloader.totalChunks,
          percentage
        };
      }
    }
    return null;
  }
  private abortController: AbortController;
  private chunkSize: number;
  private totalChunks: number;
  private downQueue: number[];
  private maxConcurrentUploads: number;
  private fileSize: number;
  private isCancelled: boolean;
  private fileUrl: string;
  private fileName: string;
  private signatureUrl: string;
  private completedChunks: number;
  private getPrivateFileSignatureResult: SignatureResult | null;
  private downloadErrorChunks: number[];
  private prefix: string;
  private downloadId: string;
  private downloadPath: string;
  private downloadStartFunc?: Function;
  private downloadContinueFunc?: Function;
  private downloadingFunc?: Function;
  private downloadComplateFunc?: Function;
  private downloadErrorFunc?: Function;
  private downloadLocalPath: string;
  private isNeedSignature: boolean;
  constructor({
    downloadId,
    fileUrl,
    fileName,
    downloadPath = "downloads",
    downloadStartFunc,
    downloadContinueFunc,
    downloadingFunc,
    downloadComplateFunc,
    downloadErrorFunc,
    isNeedSignature = true,
  }: ConstructorParams) {
    super(); // 先调用父类的构造函数
    this.downloadId = downloadId;
    this.abortController = new AbortController(); // 创建 AbortController 实例
    this.chunkSize = DEFAULT_CHUNK_SIZE;
    // 总共的切片
    this.totalChunks = 0;
    // 下载队列
    this.downQueue = [];
    // 最大并发下载数 - 减少并发数避免服务器拒绝
    this.maxConcurrentUploads = 5;
    // 文件大小
    this.fileSize = 0;
    // 是否取消或暂停
    this.isCancelled = false;
    // 文件ulr
    this.fileUrl = fileUrl;
    // 文件
    this.fileName = fileName as string;
    if(!this.fileName){
      this.fileName = Date.now().toString();
    }
    // 保证有文件后缀
    if (!this.fileName.includes(".")) {
      this.fileName = `${this.fileName}.${fileUrl.split(".").pop()}`;
    }
    this.downloadPath = downloadPath;
    this.signatureUrl = "";
    this.completedChunks = 0; // Track completed chunks
    this.getPrivateFileSignatureResult = null;
    this.downloadErrorChunks = [];
    this.prefix = Date.now() + "_";
    this.downloadStartFunc = downloadStartFunc;
    this.downloadContinueFunc = downloadContinueFunc
    this.downloadingFunc = downloadingFunc;
    this.downloadComplateFunc = downloadComplateFunc;
    this.downloadErrorFunc = downloadErrorFunc;
    this.downloadLocalPath = ''
    this.isNeedSignature = isNeedSignature
  }
  // 开始新的下载
  async start(): Promise<void> {
    this.isCancelled = false;
    this.downQueue = [];
    // 文件名 添加时间戳,防止文件名重复，同时下载，下载合并失败的情况
    this.fileName = this.prefix + this.fileName;
    this.downloadStartFunc ? this.downloadStartFunc() : "";

    if (fileSliceDownloaderMap.has(this.downloadId)) {
      fileSliceDownloaderMap.delete(this.downloadId);
    }
    fileSliceDownloaderMap.set(this.downloadId, this);

    try {
      const signature = await this.getPrivateFileHeadSignature();
      console.log('signature',signature)
      const signatureHeaders = signature.headers;
      this.signatureUrl = signature.url;
      const headers = await this.getFileHeaders(
        signature.url,
        signatureHeaders
      );
      this.fileSize = parseInt(headers["content-length"], 10);
      this.computedTotalChunks();
      this.getDownQueue();
      await this.processQueue();
    } catch (error: any) {
      console.log("文件下载出现错误", error.message);
      fileSliceDownloaderMap.delete(this.downloadId);
      this.downloadErrorFunc ? this.downloadErrorFunc(error) : "";
    }
  }

  // 继续下载（断点续传）
  async continue(): Promise<void> {
    console.log("开始继续下载，从断点恢复");
    this.isCancelled = false;

    // 重新创建 AbortController，因为之前可能被取消了
    this.abortController = new AbortController();

    this.downloadContinueFunc ? this.downloadContinueFunc() : "";

    // 确保实例在 Map 中
    if (!fileSliceDownloaderMap.has(this.downloadId)) {
      fileSliceDownloaderMap.set(this.downloadId, this);
    }

    try {
      // 如果文件信息不完整，重新获取
      if (this.fileSize === 0 || this.totalChunks === 0) {
        console.log("文件信息不完整，重新获取文件头信息");
        const signature = await this.getPrivateFileHeadSignature();
        const signatureHeaders = signature.headers;
        this.signatureUrl = signature.url;
        const headers = await this.getFileHeaders(
          signature.url,
          signatureHeaders
        );
        this.fileSize = parseInt(headers["content-length"], 10);
        this.computedTotalChunks();
      }

      // 重新扫描已下载的切片并构建下载队列
      this.rescanAndBuildQueue();

      // 如果所有切片都已下载完成，直接合并
      if (this.downQueue.length === 0 && this.completedChunks === this.totalChunks) {
        console.log("所有切片已下载完成，开始合并文件");
        await this.performMerge();
        return;
      }

      console.log(`继续下载，剩余 ${this.downQueue.length} 个切片，已完成 ${this.completedChunks}/${this.totalChunks}`);
      await this.processQueue();
    } catch (error: any) {
      console.log("继续下载出现错误", error.message);
      fileSliceDownloaderMap.delete(this.downloadId);
      this.downloadErrorFunc ? this.downloadErrorFunc(error) : "";
    }
  }
  // 计算总切片数
  private computedTotalChunks(): void {
    ///总切片
    this.totalChunks = Math.ceil(this.fileSize / this.chunkSize);
  }

  // 初始下载时构建队列（所有切片都需要下载）
  private getDownQueue(): void {
    this.downQueue = [];
    this.completedChunks = 0;
    const userDataPath = app.getPath("userData"); // 获取用户数据路径
    for (let i = 0; i < this.totalChunks; i++) {
      const tempFilePath = path.join(
        userDataPath,
        "temp",
        `${this.fileName}.part${i}`
      );
      // 检查切片文件是否存在
      if (!fs.existsSync(tempFilePath)) {
        this.downQueue.push(i); // 仅将未下载的切片添加到队列
      } else {
        this.completedChunks++; // 如果切片已存在，增加已完成的切片计数
      }
    }
  }

  // 继续下载时重新扫描并构建队列
  private rescanAndBuildQueue(): void {
    this.downQueue = [];
    let completedChunks = 0;
    const userDataPath = app.getPath("userData");

    console.log(`重新扫描切片文件，总切片数: ${this.totalChunks}`);

    for (let i = 0; i < this.totalChunks; i++) {
      const tempFilePath = path.join(
        userDataPath,
        "temp",
        `${this.fileName}.part${i}`
      );

      // 检查切片文件是否存在且有效
      if (fs.existsSync(tempFilePath)) {
        const stats = fs.statSync(tempFilePath);
        if (stats.size > 0) {
          completedChunks++;
          console.log(`切片 ${i} 已存在，大小: ${stats.size} 字节`);
        } else {
          // 文件存在但大小为0，需要重新下载
          console.log(`切片 ${i} 文件损坏（大小为0），需要重新下载`);
          this.downQueue.push(i);
        }
      } else {
        console.log(`切片 ${i} 不存在，需要下载`);
        this.downQueue.push(i);
      }
    }
    this.completedChunks = completedChunks
    console.log(`扫描完成，已完成: ${this.completedChunks}，待下载: ${this.downQueue.length}`);
  }

  private async processQueue(): Promise<void> {
    while (this.downQueue.length > 0) {
      if (this.isCancelled) {
        break;
      }

      // 在开始并发下载前，先获取签名
      if (!this.getPrivateFileSignatureResult) {
        this.getPrivateFileSignatureResult =
          await this.getPrivateFileSignature();
      }
      const promises: any = [];
      for (
        let i = 0;
        i < this.maxConcurrentUploads && this.downQueue.length > 0;
        i++
      ) {
        const chunkIndex = this.downQueue.shift() as number;
        promises.push(
          this.downChunk({ chunkIndex, signal: this.abortController.signal })
        );
      }
      await Promise.all(promises);
    }
    // 所有切片下载完成后合并
    if (!this.isCancelled) {
      await this.performMerge();
    }
  }
  private async getPrivateFileSignature(): Promise<SignatureResult> {
    const result = await getPrivateFileSignature({
      fileName: this.signatureUrl,
    });
    if (result.resultCode == 200) {
      return result.content;
    }
    throw new Error("Failed to get file  signature");
  }

  //下载文件
  private async downChunk({
    signal,
    chunkIndex,
    retryCount = 0,
  }: {
    signal: AbortSignal;
    chunkIndex: number;
    retryCount?: number;
  }): Promise<void> {
    console.log("start down chunk");
    const maxRetries = 3;
    const start = this.chunkSize * chunkIndex;
    const end = Math.min(
      (chunkIndex + 1) * this.chunkSize - 1,
      this.fileSize - 1
    );

    try {
      // 使用已经获取的签名
      const result: any = this.getPrivateFileSignatureResult;
      const headers = {};
      if(this.isNeedSignature){
        result.headers.forEach((header) => {
        const [key, value] = Object.entries(header)[0];
          headers[key] = value;
        });
      }
      headers["Range"] = `bytes=${start}-${end}`;

      const data = await downLoadChunkOracle({
        url: result.url,
        headers,
        signal,
        responseType: "arraybuffer",
      });

      if (data) {
        //本地写相关逻辑
        // 将切片数据写入临时文件
        const userDataPath = app.getPath("userData");
        const tempDirPath = path.join(userDataPath, "temp");
        // 创建临时文件夹（如果不存在）
        if (!fs.existsSync(tempDirPath)) {
          fs.mkdirSync(tempDirPath, { recursive: true });
        }
        // 将切片数据写入临时文件
        const tempFilePath = path.join(
          tempDirPath,
          `${this.fileName}.part${chunkIndex}`
        );
        fs.writeFileSync(tempFilePath, data); // 使用同步写入
        console.log(`切片 ${chunkIndex} 下载并保存到 ${tempFilePath}`);
        // 更新已下载的切片数量并输出进度
        this.completedChunks++;
        this.logProgress();
      } else {
        // 检查是否是因为请求被取消
        if (signal.aborted) {
          console.log(`切片 ${chunkIndex} 下载被取消`);
          return; // 如果被取消，直接返回，不添加到错误队列
        } else {
          console.log(`切片 ${chunkIndex} 下载返回空数据，可能是网络问题`);
          this.downloadErrorChunks.push(chunkIndex);
        }
      }
    } catch (error: any) {
      console.log(`切片 ${chunkIndex} 下载失败:`, error.message);

      // 如果不是取消操作且还有重试次数，则重试
      if (!signal.aborted && retryCount < maxRetries) {
        console.log(`切片 ${chunkIndex} 重试第 ${retryCount + 1} 次`);
        await new Promise((resolve) =>
          setTimeout(resolve, 1000 * (retryCount + 1))
        ); // 递增延迟
        return this.downChunk({
          signal,
          chunkIndex,
          retryCount: retryCount + 1,
        });
      } else {
        // 重试次数用完或被取消，加入错误队列
        this.downloadErrorChunks.push(chunkIndex);
      }
    }
  }

  private logProgress(): void {
    console.log('completedChunks',this.completedChunks)
    const progressPercentage = Math.floor(
      (this.completedChunks / this.totalChunks) * 100
    );
    console.log(
      `下载进度: ${progressPercentage} (${this.completedChunks}/${this.totalChunks} 切片)`
    );
    this.downloadingFunc ? this.downloadingFunc(progressPercentage) : "";
  }

  private async mergeChunks(finalFilePath: string): Promise<void> {
    while (this.downloadErrorChunks.length > 0 && retries) {
      const chunkIndex = this.downloadErrorChunks.shift() as number;
      await this.downChunk({ chunkIndex, signal: this.abortController.signal });
      retries--;
    }
    if (this.downloadErrorChunks.length > 0) {
      console.log("重试三次下载失败，结束下载");
      return;
    }
    retries = 3;
    const userDataPath = app.getPath("userData");
    const tempDirPath = path.join(userDataPath, "temp");
    const finalDirPath = path.dirname(finalFilePath);
    if (!fs.existsSync(finalDirPath)) {
      fs.mkdirSync(finalDirPath, { recursive: true });
    }
    const writeStream = fs.createWriteStream(finalFilePath);
    for (let i = 0; i < this.totalChunks; i++) {
      const tempFilePath = path.join(tempDirPath, `${this.fileName}.part${i}`);
      // 检查切片文件是否存在
      if (fs.existsSync(tempFilePath)) {
        const data = fs.readFileSync(tempFilePath); // 读取切片数据
        writeStream.write(data); // 写入到最终文件
        console.log(`合并切片 ${i} 到 ${finalFilePath}`);
      } else {
        console.warn(`切片 ${i} 不存在，无法合并。`);
      }
    }
    this.downloadLocalPath = finalFilePath

    writeStream.end(); // 结束写入
    writeStream.on("finish", async () => {
      console.log("文件下载完成:", finalFilePath);

      this.downloadComplateFunc ? this.downloadComplateFunc(finalFilePath) : "";
      this.cleanUp(); // 清理临时文件
      // 从Map中删除下载器实例
      if (fileSliceDownloaderMap.has(this.downloadId)) {
        fileSliceDownloaderMap.delete(this.downloadId);
      }
    });
  }
  private cleanUp(): void {
    for (let i = 0; i < this.totalChunks; i++) {
      const userDataPath = app.getPath("userData");
      const tempFilePath = path.join(
        userDataPath,
        "temp",
        `${this.fileName}.part${i}`
      );
      // 检查切片文件是否存在
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath); // 删除临时文件
        console.log(`删除临时文件 ${tempFilePath}`);
      } else {
        console.log(`临时文件 ${tempFilePath} 不存在，跳过删除。`);
      }
    }
  }

  private async getPrivateFileHeadSignature(
    url?: string
  ): Promise<SignatureResult> {
    const result = await getPrivateFileHeadSignature({
      fileName: url ? url : this.fileUrl,
    });
    if (result && result.resultCode == 200) {
      return result.content;
    }
    throw new Error("Failed to get file head signature");
  }

  private async getFileHeaders(
    url: string,
    signatureHeaders: Array<Record<string, string>>
  ): Promise<Record<string, string>> {
    const headers = {};
    signatureHeaders.forEach((header) => {
      const [key, value] = Object.entries(header)[0];
      headers[key] = value;
    });
    return await getFileDownHeaders(headers, url) as Record<string, string>;
  }

  // 暂停下载（保留状态以便继续）
  async pause(cb?: Function): Promise<void> {
    console.log("暂停下载，保留状态以便继续");
    this.isCancelled = true;
    this.abortController.abort(); // 取消所有下载请求
    // 暂停时不清空状态，保留以便继续下载
    this.downQueue = []; // 只清空当前队列
    cb && typeof cb === 'function' && cb();
  }

  // 完全取消下载（清理所有状态和临时文件）
  async cancel(cb?: Function): Promise<void> {
    console.log("完全取消下载，清理所有临时文件和状态");
    this.isCancelled = true;
    this.abortController.abort();

    // 清理临时文件
    this.cleanUp();

    // 重置所有状态
    this.downQueue = [];
    this.completedChunks = 0;
    this.fileSize = 0;
    this.totalChunks = 0;
    this.getPrivateFileSignatureResult = null;
    this.downloadErrorChunks = [];

    // 从 Map 中删除实例
    fileSliceDownloaderMap.delete(this.downloadId);

    cb && typeof cb === 'function' && cb();
  }

  // 执行文件合并的通用方法
  private async performMerge(): Promise<void> {
    const userDataPath = app.getPath("userData");
    const mouth = new Date().getFullYear() + "-" + (new Date().getMonth() + 1);
    let finalFilePath = path.join(
      userDataPath,
      this.downloadPath,
      `${mouth}`,
      `${this.fileName}`
    );

    console.log("prefix", this.prefix, finalFilePath);
    finalFilePath = finalFilePath.replace(this.prefix, "");

    // 检查是否存在重复文件
    if (fs.existsSync(finalFilePath)) {
      let suffix = 2;
      let fileName = this.fileName.replace(this.prefix, "");
      const { name: baseName, ext: extension } = path.parse(fileName);

      while (fs.existsSync(finalFilePath)) {
        const newFileName = `${baseName}（${suffix}）${extension}`;
        finalFilePath = path.join(path.dirname(finalFilePath), newFileName);
        suffix++;
      }
    }

    await this.mergeChunks(finalFilePath);
  }
  // 获取下载后的本地路径
  getDownloadLocalPath(): string|null {
    return this.downloadLocalPath
  }
}
