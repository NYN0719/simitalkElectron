// store.js
import { defineStore } from "pinia";
import { getChat, getGroupChat, getHistoryChat } from "@/common/utils/ipcRender/ipcRenderChat";
import eventBus from "@/common/utils/eventBus";


export const useChatStore = defineStore({
  id: "SimiTalk",
  state: () => ({

    sessionStateSet: new Set(),
    sessionCallIds: new Set(),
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
    callListArr: [], // 存储艾特人的信息
    chatPrviewObj: {}, // 预览消息的视频或者图片
    lastSelectedThirdID: null, //最后一次选中的会话id
  }),
  getters: {
    unreadNumber() {
      return this.sessionList.reduce((acc, cur) => {
        if (cur.disturbSetting != 1 && cur.sessionPic) {
          return acc + cur.unreadNum; // 只有在不等于 1 时才累加
        }
        return acc;
      }, 0);
    },
  },
  actions: {
    setSessionState() {
      this.sessionList.forEach((item) => {
        this.sessionStateSet.add(item.thirdID);
      });
    },
    setSessionList(list) {
      console.log('setSessionList list')
      list.forEach((ele) => {
        if (ele.sessionContent) {
          ele.sessionContent = ele.sessionContent
            .replace(/\*\\n/g, "")
            .replace(/<br\s*\/?>/gi, "");
        }
        if (ele.thirdType == 1) {
          if (ele.isCallShow) {
            this.sessionCallIds.add(ele.thirdID);
          }
        }
      });
      this.sessionList = list;
    },
    //传进去的session和当前 session做对比
    async getChaList(data) {
      const { thirdID, thirdType } = this.nowSession; // 当前会话的 thirdID
      if (data.thirdID === thirdID) {
        let netChange = false;
        if (this.sessionStateSet.has(thirdID)) {
          netChange = true;
          this.sessionStateSet.delete(thirdID);
        }
        const msgTime = data.msgTime ? data.msgTime : new Date().getTime();

        const params = { thirdID, netChange, msgTime, pageSize: length };
        if (data.watchOnline) {
          params.pageSize = this.chatList.length;
        }
        if (data.isFirst) {
          this.chatList = [];
        }

        try {
          await getHistoryChat({ msgTime, thirdID, thirdType })
        } catch (error) {
          console.log('getChaList', error)
        }

        let list = [];
        if (thirdType === 0) {
          // 获取聊天记录
          list = await getChat(params);
        } else if (thirdType === 1) {
          list = await getGroupChat(params);
        }
        console.log('getChat list', list)
        if (list && list.length) {
          if (data.isFirst) {
            if (data.thirdID === this.nowSession.thirdID) {
              this.chatList = list;
            }
          } else {
            if (data.thirdID === this.nowSession.thirdID) {
              this.chatList = [...list, ...this.chatList];
            }
          }

          if (data.isFirst) {
            eventBus.emit("scrollToBottom");
          }
        }
        return list;
      }
    },
    clearChatList(data) {
      const { thirdID, thirdType } = this.nowSession;
      if (data.thirdID == thirdID) {
        this.chatList = [];
      }
    },
    pushDataChat(data) {
      console.log("pinia pushDataChat", JSON.stringify(data));
      const { thirdID, msgData, isSelf } = data;
      if (this.nowSession.thirdID === thirdID) {
        this.chatList.push(msgData);
        if (data.msgBelong !== 0) {
          this.chatList = Array.from(
            new Map(
              this.chatList.map((item) => [item.msgTime, item]) // 使用 msgTime 作为键
            ).values() // 获取去重后的值
          ).sort((a, b) => a.msgTime - b.msgTime); // 根据 msgTime 排序
        }
        if (isSelf) {
          eventBus.emit("scrollToBottom");
        }
      }
    },
    updateDataChat(data) {
      console.log("pinia updateDataChat", JSON.stringify(data));
      const { thirdID, clientMsgID, ...otherData } = data;
      if (this.nowSession.thirdID === thirdID) {
        let updated = false;
        for (let i = 0; i < this.chatList.length; i++) {
          const item = this.chatList[i];
          //引用的消息
          if (item.msgType === 25) {
            if (item.quotedMsgInfo?.clientMsgID === clientMsgID) {
              if (data.msgType === 9) {
                Object.assign(item, { qutamsg: "该消息可能被删除或撤回" });
              } else {
                Object.assign(item.quotedMsgInfo, otherData);
              }
              updated = true;
            }
            if (item.clientMsgID === clientMsgID) {
              Object.assign(item, otherData);
              updated = true;
            }
          } else if (item.clientMsgID === clientMsgID) {
            Object.assign(item, otherData);
            updated = true;
          }
        }
        if (updated) {
          // 强制更新视图
          this.chatList = [...this.chatList];
        }
      }
    },
    deleteDataChat(data) {
      console.log("pinia deleteDataChat", data);
      const { thirdID, clientMsgID } = data;
      if (this.nowSession.thirdID === thirdID) {
        this.chatList = this.chatList.filter(
          (item) => item.clientMsgID !== clientMsgID
        );
        for (let i = 0; i < this.chatList.length; i++) {
          const item = this.chatList[i];
          if (item.msgType == 25) {
            if (item.quotedMsgInfo?.clientMsgID === clientMsgID) {
              Object.assign(item, { qutamsg: "该消息可能被删除或撤回" });
            }
          }
        }
      }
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
      console.log(msg, '1111')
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
    // 清除会话列表上的@人的
    clearsessionCallIds(id) {
      this.sessionCallIds.delete(id);
    },
    // 添加@人列表
    setAddCallItem(item) {
      this.callListArr.push(item);
    },
    // 移除@人列表
    removeCallItem(userId) {
      this.callListArr = this.callListArr.filter(
        (item) => item.userId !== userId
      );
    },
    // 清除@所有人数据
    clearCallListArr() {
      this.callListArr = [];
    },
    //聊天记录 视频或图片 查看
    setPrivewChat(obj) {
      this.chatPrviewObj = obj;
    },
    setLastSelectedThirdID(val){
      this.lastSelectedThirdID = val
    }
  },
});
