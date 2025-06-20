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
const languageMap = {
  "zh-CN": "zh_CN",
  "en-US": "en_US",
  "zh-TW": "zh_TW",
}

const getLanguage = (data) => {
  const language = store.get("state.language");
  const target = languageMap[language] ?? "zh_CN";
  return data?.[target] ?? "";
}
// earlywarningKeyword 转换为 msgRiskInfo


const earlywarningKeywordToMsgRiskInfo = (earlywarningKeyword) => {
  try {
    const warningWordConfig = store.get("state.warningWordConfig");
    const json = JSON.parse(earlywarningKeyword);
    const res = {
      isRisk: true,
      warningText: getLanguage(warningWordConfig[json.typeId]),
      matches: [json],
    };
    return JSON.stringify(res);
  } catch (error) {
    return defaultMsgRiskInfo;
  }
};
// "earlywarningKeyword": {
//             "equalsType": 0,
//             "id": 16360,
//             "threshold": 1,
//             "typeId": 6,
//             "typeName": "政治敏感",
//             "warnLevel": 1,
//             "word": "清朝"
//         }
// msgRiskInfo 转换为 earlywarningKeyword 
 export const msgRiskInfoToEarlywarningKeyword = (msgRiskInfo) => {
  if(!msgRiskInfo) return "";
  const json = JSON.parse(msgRiskInfo);
  if(json.isRisk && json.matches.length > 0){
    let firstMatch = json.matches[0];
    const res = {
      equalsType: firstMatch.equalsType,
      id: firstMatch.id,
      threshold: firstMatch.threshold,
      typeId: firstMatch.typeId,
      typeName: firstMatch.typeName,
      warnLevel: firstMatch.warnLevel,
      word: firstMatch.word,
    };
    return JSON.stringify(res);
  }
  return "";
}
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
    this.currentMsg = {};
    
    // 创建 Trie 树用于敏感词匹配
    this.blurTrie = this.createTrie(); // 模糊匹配树
    this.preciseTrie = this.createTrie(); // 精确匹配树
  }

  // 创建 Trie 树
  createTrie() {
    return { root: {}, words: {} };
  }
  
  // 将敏感词插入 Trie 树
  insertWord(trie, word, data) {
    let node = trie.root;
    for (const char of word) {
      if (!node.children) node.children = {};
      if (!node.children[char]) node.children[char] = {};
      node = node.children[char];
    }
    node.isEnd = true;
    trie.words[word] = data; // 记录完整敏感词数据
  }
  
  // 在 Trie 树中搜索
  searchInTrie(text, trie) {
    let firstMatch = null;
    for (let i = 0; i < text.length; i++) {
      let node = trie.root;
      let word = '';
      let j = i;

      while (j < text.length) {
        if (!node.children || !node.children[text[j]]) {
          break; // 无法继续匹配
        }

        node = node.children[text[j]];
        word += text[j];

        if (node.isEnd) {
          const match = trie.words[word];

          if (match.typeId === 6) {
            return match; // 政治敏感词最高优先级，直接返回
          }

          if (!firstMatch) {
            firstMatch = match; // 保存第一个匹配到的
          }
        }

        j++;
      }
    }

    return firstMatch;
  }
  
  // 精确匹配
  preciseSearch(text) {
    return this.searchInTrie(text, this.preciseTrie);
  }
  
  // 模糊匹配（四种格式都检测）
  blurSearch(text) {
    const lowerText = text.toLowerCase();
    const filteredText = text.replace(/[^a-zA-Z\u4e00-\u9fa5]/g, ''); // 只保留中英文
    const filteredLowerText = filteredText.toLowerCase();

    return (
      this.searchInTrie(text, this.blurTrie) ||
      this.searchInTrie(lowerText, this.blurTrie) ||
      this.searchInTrie(filteredText, this.blurTrie) ||
      this.searchInTrie(filteredLowerText, this.blurTrie)
    );
  }

  /**
   * 初始化敏感词数据库
   * 1. 创建敏感词数据表
   * 2. 从接口获取敏感词列表
   * 3. 将敏感词插入数据库
   */
  async initLoadWordsToTrie(){
    const dbSensitiveWords = await this.getSensitiveWordsFromDB();
    this.sensitiveWords = dbSensitiveWords;
    this.loadWordsToTrie(this.sensitiveWords);
  }
  async initialize() {
    try {
      this.initialized = false;
      // 重置 Trie 树
      this.blurTrie = this.createTrie();
      this.preciseTrie = this.createTrie();

     await this.initLoadWordsToTrie();
      try {
         // 从接口获取敏感词
        const sensitiveWords = await this.pullSensitiveWords();
        this.sensitiveWords = sensitiveWords
      } catch (error) {
        // 请求失败从数据库获取敏感词
        const dbSensitiveWords = await this.getSensitiveWordsFromDB();
        this.sensitiveWords = dbSensitiveWords;
      } 
      // 加载敏感词到 Trie 树
      this.loadWordsToTrie(this.sensitiveWords);
      if (this.sensitiveWords && this.sensitiveWords.length > 0) {
        console.log(`获取到${this.sensitiveWords.length}条敏感词数据`);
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
          words: this.sensitiveWords,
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
  
  // 加载敏感词到 Trie 树
  loadWordsToTrie(words) {
    if (!words || words.length === 0) return;
    // 清空 Trie 树
    this.preciseTrie.root = {};
    this.blurTrie.root = {};
    this.preciseTrie.words = {};
    this.blurTrie.words = {};
    words.forEach(wordItem => {
      const { equalsType, word } = wordItem;
      if (equalsType === 1) {
        // 精确匹配
        this.insertWord(this.preciseTrie, word, wordItem);
      } else {
        // 模糊匹配
        this.insertWord(this.blurTrie, word, wordItem);
      }
    });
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
      return error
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
   * @returns {string} 风险信息的 JSON 字符串
   */
  checkText(text, chartType = "user", isMsgSenderInWhiteList = false) {
    if (!text || typeof text !== "string") {
      return defaultMsgRiskInfo;
    }
    try {
      if (!this.initialized || this.sensitiveWords.length === 0) {
        return defaultMsgRiskInfo;
      }
      
      // 首先进行精确匹配
      let match = this.preciseSearch(text);
      
      // 如果没有精确匹配，则进行模糊匹配
      if (!match) {
        match = this.blurSearch(text);
      }
      
      // 如果没有匹配到任何敏感词，返回默认值
      if (!match) {
        return defaultMsgRiskInfo;
      }
      // 构建匹配结果
      const matches = [{
        word: match.word,
        matchedText: match.word,
        typeId: match.typeId,
        typeName: match.typeName,
        warnLevel: match.warnLevel,
        id: match.id,
        equalsType: match.equalsType,
        threshold: match.threshold,
      }];
      
      // console.log("matches", matches);
      // 根据敏感词类型id，获取敏感词配置
      const warningWordConfig = store.get("state.warningWordConfig");
      let warningText = "";
      
      // 政治敏感 typeId = 6
      const isPolitical = match.typeId === 6;
      if (isPolitical) {
        // 有政治敏感词，则根据敏感词类型id，获取敏感词配置
        warningText = getLanguage(warningWordConfig?.[6]);
      } else {
        // 没有政治敏感词，则根据敏感词类型id，获取敏感词配置
        warningText = getLanguage(warningWordConfig[match.typeId]);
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
      
      const msgRiskInfo = {
        isRisk: true,
        warningText,
        matches,
      };
      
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
      if (msgContent.quoteData && Object.keys(msgContent.quoteData).includes("earlywarningKeyword")) {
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
        const whiteList = store.get("state.whiteList") || [];
        let isQuoteUserInWhiteList = quoteUser && quoteUser._id ? whiteList.includes(quoteUser._id) : false;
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
