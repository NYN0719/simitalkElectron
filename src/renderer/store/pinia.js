// store.js
import { defineStore } from "pinia";
import { getChat, getGroupChat } from "@/common/utils/ipcRender/ipcRenderChat";
import eventBus from '@/common/utils/eventBus';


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
    chatPrviewObj:{}, // 预览消息的视频或者图片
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
    async setChatList(data) {
      const { thirdID, thirdType } = this.nowSession; // 当前会话的 thirdID
      if (data.thirdID === thirdID) {
        let netChange = false;
        if (this.sessionStateSet.has(thirdID)) {
          netChange = true;
          this.sessionStateSet.delete(thirdID);
        }
        let list = []
        // 私聊
        const msgTime = data.msgTime ? data.msgTime : new Date().getTime()
        if (thirdType === 0) {
          // 获取聊天记录
          list = await getChat({ thirdID, netChange, msgTime });
        } else if (thirdType === 1) {
          list = await getGroupChat({ thirdID, netChange, msgTime });
        }
        if (list && list.length) {
          // 如果返回的消息类型🈶换行需把*\n转为换行标签
          const msgMap = new Map();
          const msgInfoMap = new Map()
          // 遍历 list，填充 msgMap
          list.forEach((firstObj) => {
            if (firstObj.clientMsgID && firstObj.msgContent) {
              msgMap.set(firstObj.clientMsgID, firstObj.msgContent);
              msgInfoMap.set(firstObj.clientMsgID, firstObj)
            }
          });
          // 遍历 list 处理消息
          list.forEach((ele) => {
            // 处理 msgType 为 0 的消息
            if (ele.msgType === 0) {

              ele.msgContent = ele.msgContent.replace(/\*\\n/g, "\n");
            }

            // 处理 msgType 为 25 的消息
            if (ele.msgType === 25) {
              try {
                console.log('ele.msgContent', ele.msgContent)
                const obj = JSON.parse(ele.msgContent);
                const quotedMsgContent = msgMap.get(obj.quoteData?._id);
                const quotedMsgInfo = msgInfoMap.get(obj.quoteData?._id)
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
                    ele.quotedMsgInfo = quotedMsgInfo;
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
          this.chatList = [...list, ...this.chatList];
          if (data.isFirst) {
            eventBus.emit('scrollToBottomNext')
          }
        }
        return list
      }
    },
    clearChatList(data) {
      console.log('clearChatList', data)
      const { thirdID, thirdType } = this.nowSession;
      if (data.thirdID == thirdID) {
        this.chatList = [];
      }

    },
    pushDataChat(data) {
      console.log('pushDataChat', data)
      const { thirdID, msgData, isSelf } = data
      if (this.nowSession.thirdID === thirdID) {
        this.chatList.push(msgData)
        if (isSelf) {
          eventBus.emit('scrollToBottom')
        }
      }
    },

    updateDataChat(data) {
      console.log('updateDataChat', data)
      const { thirdID, clientMsgID, ...otherData } = data
      if (this.nowSession.thirdID === thirdID) {
        this.chatList = this.chatList.map(item => {
          if (item.clientMsgID === clientMsgID) {
            console.log('otherData', otherData)
            return { ...item, ...otherData }
          }
          return item
        })
      }
      console.log('updateDataChat this.chatList', this.chatList)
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
      console.log(msg, "111");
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
      this.sessionCallIds.delete(id)
    },
    // 添加@人列表
    setAddCallItem(item) {
      this.callListArr.push(item);
    },
    // 移除@人列表
    removeCallItem(userId) {
      this.callListArr = this.callListArr.filter(item => item.userId !== userId);
    },
    // 清除@所有人数据
    clearCallListArr() {
      this.callListArr = [];
    },
    //聊天记录 视频或图片 查看
    setPrivewChat(obj){
      this.chatPrviewObj = obj
      console.log(obj,'112233')
    }
  },
});
