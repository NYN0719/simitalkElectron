import { useAsyncData } from "./http/index";
import { Worker } from "worker_threads";
import { app } from "electron";
import path from "path";
import { store } from "./ele-store";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { MESSAGETYPE } from "./constant";

import sqlite from "sqlite3";
import { resolve as pathResolve } from "path";
const sqlite3 = sqlite.verbose();
let db = undefined;

const defaultMsgRiskInfo = JSON.stringify({
  isRisk: false,
  warningText: "",
  matches: [],
});

const earlywarningKeywordToMsgRiskInfo = (earlywarningKeyword) => {
  try {
    const warningWordConfig = store.get("state.warningWordConfig");
    const json = JSON.parse(earlywarningKeyword);
    const res = {
      isRisk: true,
      warningText: warningWordConfig[json.typeId]?.zh_CN,
      matches: [json],
    };
    return JSON.stringify(res);
  } catch (error) {
    return defaultMsgRiskInfo;
  }
};
/**
 * 敏感词管理类
 * 负责初始化敏感词数据库和检查文本中的敏感词
 */
class SensitiveWordsManager {
  constructor() {
    this.updateInterval = null;
    this.initialized = false;
    this.sensitiveWords = [];
    // 当前发送人是否在白名单
    this.isCurrentSenderInWhiteList = false;
    // 添加正则表达式缓存
    this.regexCache = new Map();
  }

  // 获取或创建正则表达式
  getRegex(word) {
    if (this.regexCache.has(word)) {
      return this.regexCache.get(word);
    }

    try {
      // 检查是否为纯中文字符
      const isChineseOnly = /^[\u4e00-\u9fa5]+$/.test(word);
      // 检查是否为纯英文字符
      const isEnglishOnly = /^[a-zA-Z]+$/.test(word);
      
      if (isChineseOnly) {
        // 对于纯中文敏感词，直接进行精确匹配
        // 转义特殊字符
        const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escapedWord, "i");
        this.regexCache.set(word, regex);
        return regex;
      } else if (isEnglishOnly) {
        // 对于纯英文敏感词，创建一个更灵活的正则表达式
        // 1. 分解敏感词为单个字符
        const chars = Array.from(word);
        
        // 2. 转义每个字符中的特殊字符
        const escapedChars = chars.map(char => 
          char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        );
        
        // 3. 构建模式：允许字符之间插入非字母字符（数字、符号、空格等）
        // 使用非贪婪匹配，避免过度匹配
        const pattern = escapedChars.join("[^a-zA-Z]*?");
        
        // 4. 创建不区分大小写的正则表达式
        const regex = new RegExp(pattern, "i");
        this.regexCache.set(word, regex);
        return regex;
      } else {
        // 对于混合敏感词，保留原有的灵活匹配逻辑
        // 1. 分解敏感词为单个字符
        const chars = Array.from(word);
        
        // 2. 转义每个字符中的特殊字符
        const escapedChars = chars.map(char => 
          char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        );
        
        // 3. 构建模式：允许字符之间插入非字母字符（数字、符号、空格等）
        // 使用非贪婪匹配，避免过度匹配
        const pattern = escapedChars.join("[^a-zA-Z\\u4e00-\\u9fa5]*?");
        
        // 4. 创建不区分大小写的正则表达式
        const regex = new RegExp(pattern, "i");
        this.regexCache.set(word, regex);
        return regex;
      }
    } catch (error) {
      console.error("正则表达式创建失败:", error, "敏感词:", word);
      // 返回一个永远不会匹配的安全正则表达式
      return /^\b$/;
    }
  }

  /**
   * 初始化敏感词数据库
   * 1. 创建敏感词数据表
   * 2. 从接口获取敏感词列表
   * 3. 将敏感词插入数据库
   */
  async initialize() {
    try {
      this.initialized = false;
      // 先从数据库获取敏感词
      const dbSensitiveWords = await this.getSensitiveWordsFromDB();
      this.sensitiveWords = dbSensitiveWords;
      // 从接口获取敏感词
      const sensitiveWords = await this.pullSensitiveWords();
      this.sensitiveWords = sensitiveWords;
      if (sensitiveWords && sensitiveWords.length > 0) {
        console.log(`获取到${sensitiveWords.length}条敏感词数据`);
        console.log("start: 敏感词开始插入");
        // worker版本 耗时500ms左右
        const worker = new Worker(
          `${__dirname}/workers/sensitiveWordsWorker.js`
        );
        const userDataPath = app.getPath("userData");
        // worker 和主进程隔离，所以需要传入userDataPath，initDB
        // 插入敏感词
        worker.postMessage({
          userDataPath: userDataPath,
          words: sensitiveWords,
        });
        // 监听 Worker
        worker.on("message", (message) => {
          this.initialized = true;
          console.log("Received message from worker:", message);
        });
      } else {
        console.warn("未获取到敏感词数据");
      }

      this.startAutoUpdateTask();
    } catch (error) {
      console.error("初始化敏感词数据库失败:", error);
      this.initialized = false;
    }
  }

  async getSensitiveWordsFromDB() {
    let sensitiveWords = [];
    return new Promise((resolve, reject) => {
      const userDataPath = app.getPath("userData");
      const dbPath = pathResolve(userDataPath, `sensitiveWords.sqlite`);
      db = new sqlite3.Database(
        dbPath,
        sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
        (err) => {
          if (err) {
            console.error("Failed to create/open database:", err.message);
            reject(err);
          } else {
            // 设置繁忙超时
            db.configure("busyTimeout", 5000);
          }
        }
      );
      db.all("SELECT * FROM sensitiveWords", (err, rows) => {
        if (err) {
          console.error("Failed to query sensitive words:", err.message);
          resolve(sensitiveWords);
        } else {
          sensitiveWords = rows;
          resolve(sensitiveWords);
        }
      });
    });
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
   * 启动定时更新任务，每3小时自动更新一次敏感词
   */
  startAutoUpdateTask() {
    if (this.updateInterval) {
      return;
    }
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
   * 检查消息是否包含敏感词
   * @param {Object} msg 消息对象
   * @returns {Promise<Object>} 检查结果
   */
   checkMsg(msg, chartType = "user") {
    const { msgContent, text, msgType, messageType, senderID } = msg;
    // 获取白名单
    const whiteList = store.get("state.whiteList");

    // 当前发送人是否在白名单
    this.isCurrentSenderInWhiteList = whiteList.includes(senderID);

    let msgTypeValue = msgType !== undefined ? msgType : messageType;
    let msgContentValue = msgContent !== undefined ? msgContent : text;
    switch (msgTypeValue) {
      case MESSAGETYPE.TEXT:
        return this.checkText(msgContentValue, chartType);
      case MESSAGETYPE.QUOTE:
        return this.checkQuote(msg, chartType);
      case MESSAGETYPE.FORWARD:
        return this.checkForward(msg, chartType);
      default:
        return defaultMsgRiskInfo;
    }
  }
  /**
   * 检查文本是否包含敏感词
   * @param {string} text 需要检查的文本
   * @returns {Array|null} 匹配到的敏感词信息数组，如果没有匹配则返回null
   */
  // 风险词：转账，转@账，转1张，转 账，下方都会出现提示，转sss账不会出现提示 ，中间出现特殊字符或者数字也要匹配，出现字母不匹配
  checkText(text, chartType = "user") {
    if (!text || typeof text !== "string") {
      return defaultMsgRiskInfo;
    }
    try {
      const sensitiveWords = this.sensitiveWords;
      if (!sensitiveWords || sensitiveWords.length === 0) {
        return defaultMsgRiskInfo;
      }

      let matches = [];
      
      // 预处理文本，移除一些可能用于规避检测的特殊字符
      // 但保留原始文本用于显示
      const normalizedText = text
        .replace(/\s+/g, "") // 移除空白字符
        .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, ""); // 移除非中文、英文、数字的字符
      
      for (const wordItem of sensitiveWords) {
        const { equalsType, word } = wordItem;
        try {
          // 检查是否为纯中文敏感词
          const isChineseOnly = /^[\u4e00-\u9fa5]+$/.test(word);
          // 检查是否为纯英文敏感词
          const isEnglishOnly = /^[a-zA-Z]+$/.test(word);
          
          if (equalsType === 1) {
            // 完全匹配模式
            if (text.toLowerCase() === word.toLowerCase()) {
              matches.push({
                word: word,
                matchedText: text,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
              continue;
            }
          }
          
          // 中文敏感词直接检查是否包含在文本中
          if (isChineseOnly) {
            if (text.includes(word)) {
              matches.push({
                word: word,
                matchedText: word,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
              continue;
            }
            
            // 如果直接匹配失败，尝试在规范化后的文本中查找
            if (normalizedText.includes(word)) {
              matches.push({
                word: word,
                matchedText: word,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
              continue;
            }
          } else if (isEnglishOnly) {
            // 对于英文敏感词，使用更灵活的匹配规则
            // 1. 首先尝试直接匹配（区分大小写）
            if (text.toLowerCase() === word.toLowerCase()) {
              matches.push({
                word: word,
                matchedText: word,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
              continue;
            }
            
            // 2. 检查文本中是否包含敏感词（不区分大小写）
            const lowerText = text.toLowerCase();
            const lowerWord = word.toLowerCase();
            if (lowerText.includes(lowerWord)) {
              matches.push({
                word: word,
                matchedText: word,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
              continue;
            }
            
            // 3. 检查是否有特殊变体形式（如"yys"、"syy"对于"yy"）
            // 创建一个正则表达式，允许在开头或结尾添加字母，但不允许在中间插入字母
            const wordChars = Array.from(lowerWord);
            
            // 检查前缀变体（如"syy"对于"yy"）
            for (let i = 1; i <= 2; i++) { // 最多允许2个前缀字母
              const prefixRegex = new RegExp(`[a-zA-Z]{1,${i}}${lowerWord}`, 'i');
              if (prefixRegex.test(lowerText)) {
                matches.push({
                  word: word,
                  matchedText: word,
                  typeId: wordItem.typeId,
                  typeName: wordItem.typeName,
                  warnLevel: wordItem.warnLevel,
                });
                continue;
              }
            }
            
            // 检查后缀变体（如"yys"对于"yy"）
            for (let i = 1; i <= 2; i++) { // 最多允许2个后缀字母
              const suffixRegex = new RegExp(`${lowerWord}[a-zA-Z]{1,${i}}`, 'i');
              if (suffixRegex.test(lowerText)) {
                matches.push({
                  word: word,
                  matchedText: word,
                  typeId: wordItem.typeId,
                  typeName: wordItem.typeName,
                  warnLevel: wordItem.warnLevel,
                });
                continue;
              }
            }
            
            // 4. 然后尝试使用正则表达式进行匹配（允许字符之间有特殊字符）
            const regex = this.getRegex(word);
            const match = text.match(regex);
            if (match) {
              // 验证匹配结果，确保没有额外的字母插入在敏感词字符之间
              const matchedText = match[0].trim();
              // 移除所有非字母字符后，确保剩下的字母与敏感词相同
              const lettersOnly = matchedText.replace(/[^a-zA-Z]/gi, "").toLowerCase();
              
              // 检查提取出的字母是否包含原始敏感词（作为一个连续序列）
              if (lettersOnly.includes(lowerWord)) {
                matches.push({
                  word: word,
                  matchedText: matchedText,
                  typeId: wordItem.typeId,
                  typeName: wordItem.typeName,
                  warnLevel: wordItem.warnLevel,
                });
              }
            }
          } else {
            // 对于混合敏感词，使用正则表达式进行更灵活的匹配
            // 直接使用String.includes进行初步筛选
            if (text.toLowerCase().includes(word.toLowerCase())) {
              matches.push({
                word: word,
                matchedText: word,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
              continue;
            }
            
            // 如果简单匹配失败，尝试使用正则表达式进行更复杂的匹配
            const regex = this.getRegex(word);
            if (regex.test(text)) {
              matches.push({
                word: word,
                matchedText: word,
                typeId: wordItem.typeId,
                typeName: wordItem.typeName,
                warnLevel: wordItem.warnLevel,
              });
            }
          }
        } catch (itemError) {
          console.error("处理单个敏感词出错:", itemError, "敏感词:", word);
          // 继续处理下一个敏感词
          continue;
        }
      }

      console.log("matches", matches);
      // 根据敏感词类型id，获取敏感词配置
      const warningWordConfig = store.get("state.warningWordConfig");
      let warningText = "";
      // 政治敏感 typeId = 6
      if (matches.length > 0) {
        // 判断是否有政治敏感词
        const isPolitical = matches.some((item) => item.typeId === 6);
        if (isPolitical) {
          // 有政治敏感词，则根据敏感词类型id，获取敏感词配置
          warningText = warningWordConfig?.[6]?.zh_CN;
        } else {
          let firstMatch = matches[0];
          // 没有政治敏感词，则根据敏感词类型id，获取敏感词配置
          warningText = warningWordConfig[firstMatch.typeId]?.zh_CN;
        }

        if (chartType == "user") {
          // 用户私聊，发送人或者好友是白名单用户，只进行政治敏感词检查
          if (this.isCurrentSenderInWhiteList && !isPolitical) {
            return defaultMsgRiskInfo;
          }
        }
        const isCurrentGroupManagerInWhiteList = store.get(
          "state.isCurrentGroupManagerInWhiteList"
        );
        // 群聊，白名单用户只进行政治敏感词检查
        if (chartType == "group") {
          // 发送人是白名单用户，或者群管理员是白名单用户，则只进行政治敏感词检查
          if (
            (isCurrentGroupManagerInWhiteList ||
              this.isCurrentSenderInWhiteList) &&
            !isPolitical
          ) {
            return defaultMsgRiskInfo;
          }
        }
      }
      const msgRiskInfo = {
        isRisk: matches.length > 0,
        warningText,
        matches,
      };
      // 如果有匹配结果，则返回匹配数组，否则返回null
      return JSON.stringify(msgRiskInfo);
    } catch (error) {
      console.error("检查敏感词失败:", error);
      return defaultMsgRiskInfo;
    }
  }
  // 检查引用消息
   checkQuote(msg, chartType = "user") {
    try {
      const msgContent = JSON.parse(msg.msgContent);
      const text = msgContent.text ?? "";
      let finalMsgRiskInfo = defaultMsgRiskInfo;
      let msgRiskInfoJson = JSON.parse(this.checkText(text, chartType));
      let quoteDataMsgRiskInfoJson = {};

      // 如果有风险，则返回消息的风险信息
      if (msgRiskInfoJson.isRisk) {
        let match = msgRiskInfoJson.matches[0];
        // 政治类的风险，优先级最高，直接返回
        if (match.typeId === 6) {
          return JSON.stringify(msgRiskInfoJson);
        }
        finalMsgRiskInfo = JSON.stringify(msgRiskInfoJson);
      }
      // 如果引用消息有风险，则返回引用消息的风险信息
      // 引用消息类型为文本,目前只支持文本
      if (msgContent?.quoteData?.messageType == MESSAGETYPE.TEXT) {
        let quoteRiskInfo = this.checkText(
          msgContent.quoteData?.text ?? "",
          chartType
        );

        quoteDataMsgRiskInfoJson = JSON.parse(quoteRiskInfo);
        let match = quoteDataMsgRiskInfoJson.isRisk
          ? quoteDataMsgRiskInfoJson.matches[0]
          : {};
        // 引用的是政治类的风险,优先返回
        if (match.typeId === 6) {
          return quoteRiskInfo;
        }
        // 当前消息和引用都有，优先当前消息
        finalMsgRiskInfo = msgRiskInfoJson.isRisk
          ? JSON.stringify(msgRiskInfoJson)
          : quoteRiskInfo;
        return finalMsgRiskInfo;
      }

      return finalMsgRiskInfo;
    } catch (error) {
      console.error("检查引用消息失败:", error);
      return defaultMsgRiskInfo;
    }
  }

  // 检查合并转发消息
   checkForward(msg, chartType) {
    try {
      const msgContent = JSON.parse(msg.msgContent);
      console.log("msgContent", msgContent);
      if (Array.isArray(msgContent)) {
        for (const item of msgContent) {
          // 使用移动端的检查
          if (item.earlywarningKeyword) {
            item.msgRiskInfo = earlywarningKeywordToMsgRiskInfo(
              item.earlywarningKeyword
            );
          } else if (item.quoteData) {
            const quoteDataJson = JSON.parse(item.quoteData);
            let earlywarningKeyword = quoteDataJson?.earlywarningKeyword
              ? quoteDataJson.earlywarningKeyword
              : "";
            item.msgRiskInfo =
              earlywarningKeywordToMsgRiskInfo(earlywarningKeyword);
          }
          // 自己检查
          // const msgRiskInfo = this.checkText(item.text, chartType);
          // const msgRiskInfoJson = JSON.parse(msgRiskInfo);
          // item.msgRiskInfo = msgRiskInfo;
          // // 如果文本没有风险，则检查引用消息
          // if (!msgRiskInfoJson.isRisk) {
          //   if (item.quoteData) {
          //     const quoteData = JSON.parse(item.quoteData);
          //     const quoteDataMsgRiskInfo = this.checkMsg(
          //       quoteData,
          //       chartType
          //     );
          //     item.msgRiskInfo = quoteDataMsgRiskInfo;
          //   }
          // }
        }
      }
      return JSON.stringify(msgContent);
    } catch (error) {
      console.log("检查合并转发消息失败:", error);
      return defaultMsgRiskInfo;
    }
  }
}

// 创建单例
const sensitiveWordsManager = new SensitiveWordsManager();

export default sensitiveWordsManager;
