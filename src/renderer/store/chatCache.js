// 聊天缓存
import { defineStore } from "pinia";
import { ref } from "vue";
import { getChat, getGroupChat } from "@/common/utils/ipcRender/ipcRenderChat";
import { getState } from "@/store";
import { useChatStore } from "@/store/pinia";
export const useChatCacheStore = defineStore("chatCache", () => {
  const chatCache = ref(new Map());
//   最多缓存100个会话
  const maxCacheSize = 100;
  const setChatCache = (key, value) => {
    chatCache.value.set(key, value);
    if (chatCache.value.size > maxCacheSize) {
      chatCache.value.delete(chatCache.value.keys().next().value);
    }
  };
  const getChatCache = (key) => {
    return chatCache.value.get(key);
  };
  const removeChatCache = (key) => {
    chatCache.value.delete(key);
  };
  const clearChatCache = () => {
    chatCache.value.clear();
  };    

  const pullTableChatToCache = async (thirdID,thirdType) => {
    const params = {
        thirdID,
        pageSize: 20,
        latest:true,
      };
      let list = [];
      if (thirdType === 0) {
        list = await getChat(params);
      } else if (thirdType === 1) {
        list = await getGroupChat(params);
      }
      setChatCache(thirdID, list);
  };
  // 拉取所有会话的聊天记录到缓存
  const pullAllSessionChatToCache = async () => {
    const chatStore = useChatStore();
    const sessionList = chatStore.sessionList;
    sessionList.forEach((session) => {
         pullTableChatToCache(session.thirdID,session.thirdType);
    });
  }
  return { chatCache, setChatCache, getChatCache, removeChatCache, clearChatCache, pullTableChatToCache ,pullAllSessionChatToCache};
});