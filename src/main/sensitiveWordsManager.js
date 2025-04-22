import { useAsyncData } from "./http/index";
import { Worker } from "worker_threads";
import { app } from "electron";
import path from "path";
import { store } from "./ele-store";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { MESSAGETYPE } from "./constant";

const transEarlywarningKeywordToMsgRiskInfo = (earlywarningKeyword) => {
  const data = earlywarningKeyword ? JSON.parse(earlywarningKeyword) : {};
  let result = {};
  if (data.word) {
    result = {
      isRisk: true,
      warningText: data.word,
      matches: [data],
    };
  } else {
    result = {
      isRisk: false,
      warningText: "",
      matches: [],
    };
  }
  return JSON.stringify(result);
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
    this.riskMatches = new Map();
  }

  /**
   * 初始化敏感词数据库
   * 1. 创建敏感词数据表
   * 2. 从接口获取敏感词列表
   * 3. 将敏感词插入数据库
   */
  async initialize() {
    try {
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
          console.log("Received message from worker:", message);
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
   * 检查消息是否包含敏感词
   * @param {Object} msg 消息对象
   * @returns {Promise<Object>} 检查结果
   */
  async checkMsg(msg, chartType = "user") {
    if (!this.initialized) {
      await this.initialize();
    }
    console.log("msg2222", msg);
    console.log("chartType", chartType);

    const isInWhiteList = store.get("state.userInfo.isInWhiteList");
    // 白名单用户只进行政治敏感词检查
    // console.log('isInWhiteList',isInWhiteList)
    const { msgContent, text, msgType, messageType } = msg;
    let msgTypeValue = msgType !== undefined ? msgType : messageType;
    let msgContentValue = msgContent !== undefined ? msgContent : text;

    console.log("msgTypeValue", msgTypeValue);
    // 只检查文本
    switch (msgTypeValue) {
      case MESSAGETYPE.TEXT:
        return this.checkText(msgContentValue, chartType);
      case MESSAGETYPE.QUOTE:
        return this.checkQuote(msg, chartType);
      case MESSAGETYPE.FORWARD:
        return this.checkForward(msg, chartType);
      default:
        return JSON.stringify({ isRisk: false, warningText: "", matches: [] });
    }
  }
  /**
   * 检查文本是否包含敏感词
   * @param {string} text 需要检查的文本
   * @returns {Array|null} 匹配到的敏感词信息数组，如果没有匹配则返回null
   */
  // 风险词：转账，转@账，转1张，转 账，下方都会出现提示，转sss账不会出现提示 ，中间出现特殊字符或者数字也要匹配，出现字母不匹配
  checkText(text, chartType = "user") {
    try {
      // 从数据库获取所有敏感词
      const sensitiveWords = this.sensitiveWords;
      if (!sensitiveWords || sensitiveWords.length === 0) {
        return null;
      }

      // 存储所有匹配结果
      let matches = [];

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
            let matchedText = "";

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
              while (
                currentPos < lowerText.length &&
                /[^a-zA-Z]/.test(text[currentPos]) &&
                text[currentPos] !== wordChar
              ) {
                matchedText += text[currentPos];
                currentPos++;
              }

              // 如果找到了匹配的字符
              if (
                currentPos < lowerText.length &&
                text[currentPos] === wordChar
              ) {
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

      console.log("matches", matches);
      // 根据敏感词类型id，获取敏感词配置
      const warningWordConfig = store.get("state.warningWordConfig");
      // const groupUserPromptConfig = store.get('state.groupUserPromptConfig')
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
        const isInWhiteList = store.get("state.userInfo.isInWhiteList");
        // 用户私聊或者群聊，白名单用户只进行政治敏感词检查
        if (isInWhiteList && !isPolitical) {
          return {
            isRisk: false,
            warningText: "",
            matches: [],
          };
        }
        const currentGroupManagerIsInWhiteList = store.get("state.currentGroupManagerIsInWhiteList");
        // 群聊，白名单用户只进行政治敏感词检查
        if(chartType == "group" ){
          // 发送人不是白名单用户，且群管理员是白名单用户，则只进行政治敏感词检查
          if(!isInWhiteList&&currentGroupManagerIsInWhiteList && !isPolitical){
            return {
              isRisk: false,
              warningText: "",
              matches: [],
            };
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
      return "{}";
    }
  }
  // 检查引用消息
  async checkQuote(msg, chartType = "user") {
    const msgContent = JSON.parse(msg.msgContent);
    const text = msgContent.text ?? "";
    let msgRiskInfo = "{}";
    let msgRiskInfoJson = JSON.parse(this.checkText(text,chartType));
    if (msgRiskInfoJson?.isRisk) {
      return JSON.stringify(msgRiskInfoJson);
    }

    if (msgContent.quoteData?.msgRiskInfo) {
      msgRiskInfo = msgContent.quoteData.msgRiskInfo;
    } else {
      // 引用文本
      msgRiskInfo = this.checkText(msgContent.quoteData?.text ?? "",chartType);
    }

    return msgRiskInfo;
  }

  // 检查合并转发消息
  async checkForward(msg, chartType) {
    const msgContent = JSON.parse(msg.msgContent);
    if (Array.isArray(msgContent)) {
      msgContent.forEach((item) => {
        item.msgRiskInfo = this.checkText(item.text, chartType);
      });
    }
    return JSON.stringify(msgContent);
  }
}

// 创建单例
const sensitiveWordsManager = new SensitiveWordsManager();

export default sensitiveWordsManager;
