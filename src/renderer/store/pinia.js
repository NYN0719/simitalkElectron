// store.js
import { defineStore } from 'pinia';
export const useChatStore = defineStore({
  id: 'clchat',
  state: () => ({
    sessionList: [],
    chatList:[],
    nowSession: {},
    nowGroup:{},
    navInd: 1,
  }),
  getters: {
    unreadNumber(){
      return this.sessionList.reduce((acc, cur) => {
        return acc + cur.unreadNum;
      }, 0);
    }
  },
  actions: {
    setSessionList(list) {
      this.sessionList = list;
    },
    setChatList(list){
      this.chatList = list;
    },
    setNowSession(item) {
      this.nowSession = item;
    },
    setNowGroup(item){
      this.nowGroup = item;
    },
    setNavInd(ind){
      this.navInd = ind;
    },
    clearPinia(){
      this.sessionList = [];
      this.chatList = [];
      this.nowSession = {};
      this.nowGroup = {};
      this.navInd = 1;
    }
  }
});
