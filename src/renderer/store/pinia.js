// store.js
import { defineStore } from "pinia";
import { getUserInfo } from "@/store";
const { ipcRenderer } = window.electron;
import { setGroupUserInfo } from "@/common/utils/groupUserManage";

export const useChatStore = defineStore({
  id: "SimiTalk",
  state: () => ({
    sessionList: [],
    chatList: [],
    nowSession: {}, //当前选择的会话
    nowGroup: {}, //当前选择的群组，用于获取群组成员头像和名称
    navInd: 1, //当前的导航栏索引
    contextMenu: {
      //聊天记录右键菜单是否展示和坐标
      show: false,
      x: 0,
      y: 0,
    },
    chatItem: {}, //聊天框右键时选中的聊天记录
    friendRequestNum: 0, //好友请求数量
    historyEmoji: [], //历史表情
    withdrawText: "", //重新编辑内容
    userInfoCard: {
      //用户信息卡片
      show: false, //是否展示
      x: 0, //坐标
      y: 0,
      userInfo: {}, //用户信息
    },
    voiceObj: {
      isPlay: false, //是否播放
      voiceUrl: "", //语音地址
      voiceTime: 0, //语音时长
    },
    voiceClientMsgID: "", //语音消息clientMsgID
    quoteContent: {}, // 引用消息
    forwardTxt: {}, // 转发消息
    userInfo:{}, // 用户信息
  }),
  getters: {
    unreadNumber() {
      return this.sessionList.reduce((acc, cur) => {
        if (cur.disturbSetting != 1) {
          return acc + cur.unreadNum; // 只有在不等于 1 时才累加
        }
        return acc;
      }, 0);
    },
  },
  actions: {
    setSessionList(list) {
      list.forEach((ele) => {
        if (ele.sessionContent) {
          ele.sessionContent = ele.sessionContent
            .replace(/\*\\n/g, "")
            .replace(/<br\s*\/?>/gi, "");
        }
      });
      this.sessionList = list;
    },

    //
    async mergeChatList(data) {
      const { thirdID, thirdType } = this.nowSession; // 当前会话的 thirdID
      if (data.thirdID === thirdID) {
        const userInfo = await getUserInfo();
        // 私聊
        if (thirdType === 0) {
          const chatList = await ipcRenderer.invoke("getChat", thirdID);
          chatList.forEach((item) => {
            item.avatar =
              item.msgBelong === 1 ? this.nowSession.sessionPic : userInfo.userHeadUrl;
            item.nickName =
              item.msgBelong === 1 ? this.nowSession.sessionName : userInfo.userName;
          });
          return chatList;
          // 群聊
        } else if (thirdType === 1) {
          const chatList = await ipcRenderer.invoke(
            "getGroupChat",
            thirdID
          );
          let noNikeNameArray = []
          const promises = chatList.map(async (item) => {
            // 获取图片信息
            const groupUserInfo = await ipcRenderer.invoke(
              "getGroupUserInfo",
              item.senderID,
              thirdID
            );
            if (groupUserInfo.length > 0) {
              item.avatar =
                item.msgBelong === 1
                  ? groupUserInfo[0].userHeadUrl
                  : userInfo.userHeadUrl;
              item.nickName =
                item.msgBelong === 1
                  ? groupUserInfo[0].userMarkName || groupUserInfo[0].userNick
                  : userInfo.userName;
            } else {
              noNikeNameArray.push(item)
            }
            return item;
          });
          const processedChatList = await Promise.all(promises);
          console.log('processedChatList',processedChatList)
          // 找到未被插入的
          console.log('noNikeNameArray', noNikeNameArray)
          if (noNikeNameArray.length > 0) {
            await setGroupUserInfo(userInfo.id, thirdID,noNikeNameArray);
            // const noNikeNamePromises = noNikeNameArray.map(async (item) => {
            //   // 获取图片信息
            //   const groupUserInfo = await ipcRenderer.invoke(
            //     "getGroupUserInfo",
            //     item.senderID,
            //     thirdID
            //   );
            //   if (groupUserInfo.length > 0) {
            //     item.avatar =
            //       item.msgBelong === 1
            //         ? groupUserInfo[0].userHeadUrl
            //         : userInfo.userHeadUrl;
            //     item.nickName =
            //       item.msgBelong === 1
            //         ? groupUserInfo[0].userMarkName || groupUserInfo[0].userNick
            //         : userInfo.userName;
            //   }
            //   return item;
            // });
            // await Promise.all(noNikeNamePromises);
          }
          return processedChatList;
        }
      } else {
        console.log("data.thirdID==>", data.thirdID);
        return [];
      }
    },
    async setChatList(data) {
      const list = await this.mergeChatList(data); // 合并消息
      // 如果返回的消息类型🈶换行需把*\n转为换行标签
      const msgMap = new Map();
      // 遍历 list，填充 msgMap
      list.forEach((firstObj) => {
        if (firstObj.clientMsgID && firstObj.msgContent) {
          msgMap.set(firstObj.clientMsgID, firstObj.msgContent);
        }
      });
      // 遍历 list 处理消息
      list.forEach((ele) => {
        // 处理 msgType 为 0 的消息
        if (ele.msgType === 0 && ele.msgBelong === 1) {
          // ele.msgContent = ele.msgContent.replace(/\*\\n/g, "<br/>");
          ele.msgContent = ele.msgContent.replace(/\*\\n/g, "\n");
        }
        // else if(ele.msgType === 0 && ele.msgBelong === 0){
        //   ele.msgContent = ele.msgContent.replace(/\\\\n/g, "\n");
        // }
        // 处理 msgType 为 25 的消息
        if (ele.msgType === 25) {
          try {
            const obj = JSON.parse(ele.msgContent);
            const quotedMsgContent = msgMap.get(obj.quoteData?._id);

            // 检查 quotedMsgContent 是否存在
            if (quotedMsgContent) {
              // 检查 quotedMsgContent 对应的消息的 msgType
              const quotedMsgType = list.find(
                (item) => item.clientMsgID === obj.quoteData?._id
              )?.msgType;
              if (quotedMsgType === 9) {
                ele.qutamsg = "该消息可能被删除或撤回"; // 如果引用的消息是 msgType 9
              } else {
                ele.qutamsg = quotedMsgContent; // 否则赋值找到的消息内容
              }
            } else {
              ele.qutamsg = "该消息可能被删除或撤回"; // 否则赋予提示信息
            }
          } catch (error) {
            ele.qutamsg = "该消息内容无法解析";
          }
        } else if (ele.msgType === 9) {
          ele.qutamsg = "该消息可能被删除或撤回"; // 直接赋值
        }
      });
      this.chatList = list;
    },
    setNowSession(item) {
      this.nowSession = item;
    },
    setNowGroup(item) {
      this.nowGroup = item;
    },
    setNavInd(ind) {
      this.navInd = ind;
    },
    setContextMenu(item) {
      this.contextMenu = item;
    },
    setChatItem(item) {
      this.chatItem = item;
    },
    setFriendRequestNum(num) {
      this.friendRequestNum = num;
    },
    clearPinia() {
      this.sessionList = [];
      this.chatList = [];
      this.nowSession = {};
      this.nowGroup = {};
      this.navInd = 1;
    },
    setHistoryEmoji(emoji) {
      const existingIndex = this.historyEmoji.indexOf(emoji);
      if (existingIndex !== -1) {
        this.historyEmoji.splice(existingIndex, 1);
      }
      if (this.historyEmoji.length >= 12) {
        this.historyEmoji.shift();
      }
      this.historyEmoji.push(emoji);
    },
    setWithdrawText(text) {
      this.withdrawText = text;
    },
    setUserInfoCard(item) {
      this.userInfoCard = item;
    },
    setVoiceObj(item) {
      this.voiceObj = item;
    },
    setVoiceClientMsgID(id) {
      this.voiceClientMsgID = id;
    },
    // 引用消息
    setQuoteContent(msg) {
      console.log(msg, '111')
      this.quoteContent = {};
      if (msg.msgContent && msg.msgContent) {
        msg.msgContent = msg.msgContent.replace(/<br\s*\/?>/gi, "");
        this.quoteContent = msg;
      }
    },
    // 转发消息处理
    setForwardText(msg) {
      if (msg.msgContent) {
        msg.msgContent = msg.msgContent.replace(/<br\s*\/?>/gi, "");
        this.forwardTxt = msg;
      } else {
        this.forwardTxt = {};
      }
    },
    // 退出登录后回显账号
    setUserInfo(msg){
      this.userInfo = msg
    }
  },
});
