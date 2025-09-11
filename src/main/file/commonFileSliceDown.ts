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
  downloadingFunc?: Function;
  downloadComplateFunc?: Function;
  downloadErrorFunc?: Function;
}

interface SignatureResult {
  url: string;
  headers: Array<Record<string, string>>;
}

export default class FileSliceDownloader extends EventEmitter {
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
  private downloadingFunc?: Function;
  private downloadComplateFunc?: Function;
  private downloadErrorFunc?: Function;
  constructor({
    downloadId,
    fileUrl,
    fileName,
    downloadPath = "downloads",
    downloadStartFunc,
    downloadingFunc,
    downloadComplateFunc,
    downloadErrorFunc,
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
    this.downloadingFunc = downloadingFunc;
    this.downloadComplateFunc = downloadComplateFunc;
    this.downloadErrorFunc = downloadErrorFunc;
  }
  //开始下载和继续下载一个逻辑
  async downloadFile(): Promise<void> {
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
  // 计算总切片数
  private computedTotalChunks(): void {
    ///总切片
    this.totalChunks = Math.ceil(this.fileSize / this.chunkSize);
  }

  private getDownQueue(): void {
    this.downQueue = [];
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
      //获取当前时间戳
      const userDataPath = app.getPath("userData");
      const mouth =
        new Date().getFullYear() + "-" + (new Date().getMonth() + 1);
      let finalFilePath = path.join(
        userDataPath,
        this.downloadPath,
        `${mouth}`,
        `${this.fileName}`
      ); // 最终文件路径
      console.log("prefix", this.prefix, finalFilePath);
      finalFilePath = finalFilePath.replace(this.prefix, "");
      // 检查是否存在
      if (fs.existsSync(finalFilePath)) {
        // 存在重复的文件，后缀拼接（2）递增
        let suffix = 2;
        let fileName = this.fileName;
        fileName = fileName.replace(this.prefix, "");
        const originalFileName = fileName;
        const { name: baseName, ext: extension } = path.parse(originalFileName);

        while (fs.existsSync(finalFilePath)) {
          const newFileName = `${baseName}（${suffix}）${extension}`;
          finalFilePath = path.join(path.dirname(finalFilePath), newFileName);
          suffix++;
        }
      }
      await this.mergeChunks(finalFilePath);
    }
  }
  private async getPrivateFileSignature(): Promise<SignatureResult> {
    console.log("get PrivateFil Signature");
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
      result.headers.forEach((header) => {
        const [key, value] = Object.entries(header)[0];
        headers[key] = value;
      });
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
    console.log("getPrivateFileHeadSignature");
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
    console.log("get File Headers");
    const headers = {};
    signatureHeaders.forEach((header) => {
      const [key, value] = Object.entries(header)[0];
      headers[key] = value;
    });
    return await getFileDownHeaders(headers, url);
  }

  // 取消下载 或取消
  async cancelOrPause(cb:Function): Promise<void> {
    console.log("file down pause or cancel 下载暂停或取消");
    this.isCancelled = true;
    this.abortController.abort(); // 取消所有上传请求
    // this.fileData = fileData;
    // 释放实例的其他资源
    this.downQueue = []; // 清空下载队列
    this.completedChunks = 0; // 重置已完成的切片计数
    this.fileSize = 0; // 重置文件大小
    this.totalChunks = 0; // 重置总切片数
    fileSliceDownloaderMap.delete(this.downloadId);
    cb && typeof cb === 'function'&& cb()
  }
}
