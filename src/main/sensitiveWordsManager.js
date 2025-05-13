import { useAsyncData } from "./http/index";
import { Worker } from "worker_threads";
import { app } from "electron";
import path from "path";
import { store } from "./ele-store";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { MESSAGETYPE } from "./constant";
import { aesDecrypt } from "./utils";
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
    this.currentMsg = {};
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
        const escapedChars = chars.map((char) =>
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
        const escapedChars = chars.map((char) =>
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
    this.currentMsg = msg;
    const { msgContent, text, msgType, messageType, senderID } = msg;
    // 获取白名单
    const whiteList = store.get("state.whiteList") || [];
    // 当前发送人是否在白名单
    this.isCurrentSenderInWhiteList = whiteList.includes(senderID);

    let msgTypeValue = msgType !== undefined ? msgType : messageType;
    let msgContentValue = msgContent !== undefined ? msgContent : text;
    switch (msgTypeValue) {
      case MESSAGETYPE.TEXT:
        return this.checkText(
          msgContentValue,
          chartType,
          this.isCurrentSenderInWhiteList
        );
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
  checkText(text, chartType = "user", isMsgSenderInWhiteList = false) {
    if (!text || typeof text !== "string") {
      return defaultMsgRiskInfo;
    }
    try {
      const sensitiveWords = this.sensitiveWords;
      if (!sensitiveWords || sensitiveWords.length === 0) {
        this.initialize();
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
          // 兜底 如果包含敏感词，则添加到匹配数组
          if (text.includes(word)) {
            matches.push({
              word: word,
              matchedText: word,
              typeId: wordItem.typeId,
              typeName: wordItem.typeName,
              warnLevel: wordItem.warnLevel,
            });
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
          // 用户私聊，发送人是白名单用户，只进行政治敏感词检查
          if (isMsgSenderInWhiteList && !isPolitical) {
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
            (isCurrentGroupManagerInWhiteList || isMsgSenderInWhiteList) &&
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
      const { isRevoke } = msg;
      const msgContent = JSON.parse(msg.msgContent);
      const text = msgContent.text ?? "";
      let finalMsgRiskInfo = defaultMsgRiskInfo;
      // 检查当前文本，是否包含敏感词，目前引用消息后，只能发送文本类型，后面需要注意如果发送其他类型，需要检查其他类型
      let msgRiskInfoJson = JSON.parse(
        this.checkText(text, chartType, this.isCurrentSenderInWhiteList)
      );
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
      // 引用消息撤回，不进行引用风险检查
      if (isRevoke) {
        return finalMsgRiskInfo;
      }
      // 移动端的引用
      if (Object.keys(msgContent.quoteData).includes("earlywarningKeyword")) {
        let quoteRiskInfo = earlywarningKeywordToMsgRiskInfo(
          msgContent.quoteData.earlywarningKeyword
        );
        if (JSON.parse(quoteRiskInfo).isRisk) {
          let match = JSON.parse(quoteRiskInfo).matches[0];
          // 引用的是政治类的风险,优先返回
          if (match.typeId === 6) {
            return quoteRiskInfo;
          }
        }
        finalMsgRiskInfo = msgRiskInfoJson.isRisk
          ? JSON.stringify(msgRiskInfoJson)
          : quoteRiskInfo;
        return finalMsgRiskInfo;
      } else {
        const quoteUser = msgContent.quoteData.user;
        const whiteList = store.get("state.whiteList");
        let isQuoteUserInWhiteList = whiteList.includes(quoteUser._id);
        // 如果引用消息有风险，则返回引用消息的风险信息
        // 引用消息类型为文本,目前只支持文本；引用的消息可能还是引用类型
        // console.log(111111, msgContent);
        if (msgContent?.quoteData?.messageType == MESSAGETYPE.TEXT) {
          // 从pc端来的，引用消息没有风险词，则检查引用消息
          let quoteMsgRiskInfo = msgContent.quoteData.msgRiskInfo;
          let quoteMsgRiskInfoJson = quoteMsgRiskInfo
            ? JSON.parse(quoteMsgRiskInfo)
            : {};

          // 群里引用，要根据引用的消息判断，和管理员是白名单有关 false 表示没有风险，则不检查
          if (
            quoteMsgRiskInfo &&
            Object.keys(quoteMsgRiskInfoJson).length > 0
          ) {
            let match = quoteMsgRiskInfoJson.isRisk
              ? quoteMsgRiskInfoJson.matches[0]
              : {};
            // 引用的是政治类的风险,优先返回
            if (match.typeId === 6) {
              return quoteMsgRiskInfo;
            }
            return msgRiskInfoJson.isRisk
              ? JSON.stringify(msgRiskInfoJson)
              : quoteMsgRiskInfo;
          }

          return finalMsgRiskInfo;
        } else if (msgContent?.quoteData?.messageType == MESSAGETYPE.QUOTE) {
          let quoteContent = "";
          //自己发送的
          quoteContent = msgContent.quoteData?.text;
          // 重新检查引用消息
          let quoteRiskInfo = this.checkText(
            quoteContent,
            chartType,
            isQuoteUserInWhiteList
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
        }
        return finalMsgRiskInfo;
      }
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
          // const msgRiskInfo = this.checkText(item.text, chartType,this.isCurrentSenderInWhiteList);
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
