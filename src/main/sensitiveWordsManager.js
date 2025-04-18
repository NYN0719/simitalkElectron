import {
  initSensitiveWordsDb,
  clearSensitiveWordsTable,
  insertSensitiveWordsToTable
} from "./SQLite/sensitiveWordsSQLiteManager";
import { useAsyncData } from "./http/index";
import { Worker } from "worker_threads";
import { app } from "electron";
import path from "path";
import { store } from "./ele-store";
import { fileURLToPath } from "url";
import { ipcMain } from "electron";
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
    this.sensitiveWords = [];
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
      this.sensitiveWords = sensitiveWords;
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
  // 风险词：转账，转@账，转1张，转 账，下方都会出现提示，转sss账不会出现提示 ，中间出现特殊字符或者数字也要匹配，出现字母不匹配
  async checkText(msg) {
    if (!this.initialized) {
      await this.initialize();
    }

    const isInWhiteList = await store.get('state.userInfo.isInWhiteList')
    // 白名单用户只进行政治敏感词检查
    console.log('isInWhiteList111',isInWhiteList)
    const { msgContent, msgType } = msg;
    const text = msgContent;
    console.log('text',text)
    try {
      // 从数据库获取所有敏感词
      const sensitiveWords = this.sensitiveWords;
      if (!sensitiveWords || sensitiveWords.length === 0) {
        return null;
      }

      // 存储所有匹配结果
      const matches = [];

      // 检查文本是否包含敏感词
      for (const wordItem of sensitiveWords) {
        const { equalsType, word } = wordItem;
        
        if (equalsType === 1) {
          // 完全匹配模式 - 使用简单的字符串比较
          if (text.toLowerCase() === word.toLowerCase()) {
            matches.push({
              matched: true,
              word: word,
              matchedText: text,
              position: 0,
              typeId: wordItem.typeId,
              typeName: wordItem.typeName,
              warnLevel: wordItem.warnLevel,
            });
          }
        } else {
          // 模糊匹配模式 - 使用更高效的方式
          const lowerText = text.toLowerCase();
          const lowerWord = word.toLowerCase();
          const wordLength = lowerWord.length;
          
          // 遍历文本中的每个可能的位置
          for (let i = 0; i <= lowerText.length - wordLength; i++) {
            let match = true;
            let currentPos = i;
            let matchedText = '';
            
            // 检查每个字符
            for (let j = 0; j < wordLength; j++) {
              const wordChar = lowerWord[j];
              const textChar = lowerText[currentPos];
              
              // 如果字符匹配，继续检查下一个字符
              if (textChar === wordChar) {
                matchedText += text[currentPos];
                currentPos++;
                continue;
              }
              
              // 如果当前字符不匹配，检查是否是允许的非字母字符
              while (currentPos < lowerText.length && 
                     /[^a-zA-Z]/.test(text[currentPos]) && 
                     text[currentPos] !== wordChar) {
                matchedText += text[currentPos];
                currentPos++;
              }
              
              // 如果找到了匹配的字符
              if (currentPos < lowerText.length && text[currentPos] === wordChar) {
                matchedText += text[currentPos];
                currentPos++;
              } else {
                match = false;
                break;
              }
            }
            
            // 如果匹配成功且不包含字母
            if (match && !/[a-zA-Z]/.test(matchedText)) {
              matches.push({
                matched: true,
                word: word,
                matchedText: matchedText,
                position: i,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
            }
          }
        }
      }

      console.log('matches',matches)
      // 如果有匹配结果，则返回匹配数组，否则返回null
      return matches.length > 0 ? matches : null;
    } catch (error) {
      console.error("检查敏感词失败:", error);
      return null;
    }
  }
}

// 创建单例
const sensitiveWordsManager = new SensitiveWordsManager();

export default sensitiveWordsManager;
