import {
  initSensitiveWordsDb,
  clearSensitiveWordsTable,
  getSensitiveWordsAllFromTable,
  insertSensitiveWordsToTable
} from "./SQLite/sensitiveWordsSQLiteManager";
import { useAsyncData } from "./http/index";
import { Worker } from "worker_threads";
import { app } from "electron";
import path from "path";
import { store } from "./ele-store";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
/**
 * 敏感词管理类
 * 负责初始化敏感词数据库和检查文本中的敏感词
 */
class SensitiveWordsManager {
  constructor() {
    this.updateInterval = null;
    this.initialized = false;
  }

  /**
   * 初始化敏感词数据库
   * 1. 创建敏感词数据表
   * 2. 从接口获取敏感词列表
   * 3. 将敏感词插入数据库
   */
  async initialize() {
    try {
      // 创建敏感词表
      await initSensitiveWordsDb();
      // 从接口获取敏感词
      const sensitiveWords = await this.pullSensitiveWords();

      if (sensitiveWords && sensitiveWords.length > 0) {
        console.log(`获取到${sensitiveWords.length}条敏感词数据`);
        // 清空现有数据
        await this.clearSensitiveWordsTable();
        console.log('start: 敏感词开始插入')
        // // 阻塞后续代码执行，暂时废弃
        // for (const word of sensitiveWords) {
        //   await insertSensitiveWordsToTable(word);
        // }
        // console.log('finish: 敏感词插入完成')

        // worker版本 耗时10s左右
        const worker = new Worker(
          `${__dirname}/workers/sensitiveWordsWorker.js`
        );
        const userDataPath = app.getPath("userData");
        // 初始化数据库,worker 和主进程隔离，所以需要传入数据，initDB
        worker.postMessage({
          type: "initDB",
          userDataPath: userDataPath,
          userId: store.get(`state.userInfo.id`),
        });
        console.log("敏感词开始插入");
        // 插入敏感词
        worker.postMessage({
          type: "insertSensitiveWords",
          words: sensitiveWords,
        });
        // 监听 Worker 的错误事件
        worker.on("message", (message) => {
          console.log("Received message from worker:",message);
        });

        worker.on("error", (error) => {
          console.error("Worker error:", error);
        });

        worker.on("exit", (code) => {
          console.log(`Worker exited with code ${code}`);
        });
      } else {
        console.warn("未获取到敏感词数据");
      }

      this.startAutoUpdateTask();
      this.initialized = true;
    } catch (error) {
      console.error("初始化敏感词数据库失败:", error);
      this.initialized = false;
    }
  }

  /**
   * 从接口获取敏感词
   * @returns {Promise<Array>} 返回敏感词列表
   */
  async pullSensitiveWords() {
    try {
      const response = await useAsyncData("getSensitiveWords", {});
      if (response.resultCode == "200") {
        const sensitiveWords = response.content.data;
        return sensitiveWords;
      } else {
        return [];
      }
    } catch (error) {
      console.error("获取敏感词失败:", error);
      return [];
    }
  }

  /**
   * 清空敏感词表
   */
  async clearSensitiveWordsTable() {
    try {
      await clearSensitiveWordsTable();
      console.log("敏感词表已清空");
      return true;
    } catch (error) {
      console.error("清空敏感词表失败:", error);
      return false;
    }
  }

  /**
   * 启动定时更新任务，每3小时自动更新一次敏感词
   */
  startAutoUpdateTask() {
    if (this.updateInterval) {
      return;
    }
    console.log("启动敏感词自动更新任务");

    // 设置3小时定时器 (3 * 60 * 60 * 1000 = 10800000毫秒)
    const threeHoursInMs = 3 * 60 * 60 * 1000;
    this.updateInterval = setInterval(() => this.initialize(), threeHoursInMs);

    console.log("敏感词自动更新任务启动成功，间隔时间：3小时");
  }

  /**
   * 停止定时更新任务
   */
  stopAutoUpdateTask() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
      console.log("敏感词自动更新任务已停止");
    }
  }

  /**
   * 检查文本是否包含敏感词
   * @param {string} text 需要检查的文本
   * @returns {Array|null} 匹配到的敏感词信息数组，如果没有匹配则返回null
   */
  // 预期：转账，转@账，转1张，转 账，下方都会出现提示，转sss账不会出现提示 ，中间出现特殊字符或者数字也要匹配，出现字母不匹配
  async checkText(text) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      // 从数据库获取所有敏感词
      const sensitiveWords = await getSensitiveWordsAllFromTable();
      console.log("sensitiveWords", sensitiveWords);
      if (!sensitiveWords || sensitiveWords.length === 0) {
        return null;
      }

      // 存储所有匹配结果
      const matches = [];

      // 检查文本是否包含敏感词
      for (const word of sensitiveWords) {
        // 创建正则表达式，i表示忽略大小写，g表示全局匹配
        const regex = new RegExp(word.word, "ig");

        // 查找所有匹配
        let match;
        while ((match = regex.exec(text)) !== null) {
          matches.push({
            matched: true,
            word: word.word,
            matchedText: match[0],
            position: match.index,
            typeId: word.typeId,
            typeName: word.typeName,
            warnLevel: word.warnLevel,
          });
        }
      }

      // 如果有匹配结果，则返回匹配数组，否则返回null
      return matches.length > 0 ? matches : null;
    } catch (error) {
      console.error("检查敏感词失败:", error);
      return null;
    }
  }

  /**
   * 使用模糊匹配检查文本是否包含敏感词
   * @param {string} text 需要检查的文本
   * @param {number} similarity 相似度阈值(0-1之间)，默认0.8
   * @returns {Array|null} 匹配到的敏感词信息数组，如果没有匹配则返回null
   */
  async fuzzyCheckText(text, similarity = 0.8) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      // 从数据库获取所有敏感词
      const sensitiveWords = await getSensitiveWordsAllFromTable();

      if (!sensitiveWords || sensitiveWords.length === 0) {
        return null;
      }

      // 存储所有匹配结果
      const matches = [];

      // 遍历文本中的每个可能的子串
      for (const word of sensitiveWords) {
        const sensitiveWord = word.word;
        const wordLength = sensitiveWord.length;

        // 对于较短的词不进行模糊匹配
        if (wordLength < 2) {
          continue;
        }

        // 滑动窗口检查
        for (let i = 0; i <= text.length - wordLength; i++) {
          const subText = text.substring(i, i + wordLength);

          // 计算相似度
          const similarityScore = this.calculateSimilarity(
            subText,
            sensitiveWord
          );

          if (similarityScore >= similarity) {
            matches.push({
              matched: true,
              word: sensitiveWord,
              matchedText: subText,
              position: i,
              similarity: similarityScore,
              typeId: word.typeId,
              typeName: word.typeName,
              warnLevel: word.warnLevel,
            });
          }
        }
      }

      // 如果有匹配结果，则返回匹配数组，否则返回null
      return matches.length > 0 ? matches : null;
    } catch (error) {
      console.error("模糊检查敏感词失败:", error);
      return null;
    }
  }

  /**
   * 计算两个字符串的相似度（使用Levenshtein距离）
   * @param {string} str1 第一个字符串
   * @param {string} str2 第二个字符串
   * @returns {number} 相似度(0-1)
   */
  calculateSimilarity(str1, str2) {
    const len1 = str1.length;
    const len2 = str2.length;

    // 创建矩阵
    const matrix = Array(len1 + 1)
      .fill()
      .map(() => Array(len2 + 1).fill(0));

    // 初始化第一行和第一列
    for (let i = 0; i <= len1; i++) {
      matrix[i][0] = i;
    }
    for (let j = 0; j <= len2; j++) {
      matrix[0][j] = j;
    }

    // 填充矩阵
    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1, // 删除
          matrix[i][j - 1] + 1, // 插入
          matrix[i - 1][j - 1] + cost // 替换
        );
      }
    }

    // 计算最大可能的距离
    const maxDistance = Math.max(len1, len2);

    // Levenshtein距离
    const distance = matrix[len1][len2];

    // 计算相似度 (1 - 归一化的距离)
    return maxDistance === 0 ? 1 : 1 - distance / maxDistance;
  }
}

// 创建单例
const sensitiveWordsManager = new SensitiveWordsManager();

export default sensitiveWordsManager;
