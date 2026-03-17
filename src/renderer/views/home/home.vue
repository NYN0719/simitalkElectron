<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";
import draggableRegion from "@/components/draggableRegion.vue";
import homeMain from "@/components/homeMain.vue";
import friendList from "@/components/friendList.vue";
import contextMenu from "@/components/contextMenu.vue";
import userInfoCard from "@/components/userInfoCard.vue";
import prviewDialong from "@/components/prviewDialong.vue";
import Collect from "@/components/collect/index.vue";
import NotificationDrawer from "@/components/notificationDrawer.vue";
import { useChatStore } from "@/store/pinia";
import { useWhiteListStore } from "@/store/whiteList";
import { setState, getState } from "@/store";
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const whiteListStore = useWhiteListStore();
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
import { useAsyncData } from "@/api";
import useTranslate from "@/hook/useTranslate";
import { useGlobalAppShortcuts } from "@/composables/useAppShortcuts";
import forwardSession from "@/components/forwardSession.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import {
  deleteSessionHistory,
  deleteSessionGroud,
} from "@/common/utils/ipcRendererEvents.js";
// 通知抽屉
const showNoticeDrawer = ref(false);
const hasUnreadNotice = ref(0); // 未读订阅通知数量
const hasUnreadCommunity = ref(0); // 未读社区通知数量
const openNoticeDrawer = async () => {
  showNoticeDrawer.value = !showNoticeDrawer.value;
  if (showNoticeDrawer.value) {
    // 打开抽屉时清除顶部通知图标的未读数
    hasUnreadNotice.value = 0;
    // 调用全部已读接口（readType:5 表示所有订阅通知）
    await useAsyncData('notifyAllRead', {
      readType: 5
    });
  }
};
const closeNoticeDrawer = () => {
  showNoticeDrawer.value = false;
};

const clearCommunityUnread = () => {
  hasUnreadCommunity.value = 0;
};

// 查询未读通知，第一次需要查询，防止切换账号后未读状态不正确
const queryUnread = async () => {
  const res = await useAsyncData("unreadCount",{
    readType:5
  })
  console.log(res,'weidu');
  if (res.resultCode === "200") {
    const count = res.content.unreadCount
    hasUnreadNotice.value = count
  }
};

// 查询社区未读通知数量（readType:6）
const queryCommunityUnread = async () => {
  const res = await useAsyncData("unreadCount", {
    readType: 6,
  });
  if (res.resultCode === "200" || res.resultCode === 200) {
    hasUnreadCommunity.value = res.content.unreadCount || 0;
  }
};

// 监听网络状态变化 
ipcRenderer.on('network-status-changed', (event, isOnline) => {
  // 存储到pinia
  useOnlineStore.setIsOnline(isOnline);
  // 存储到本地文件
  setState(isOnline, "isOnline");
});

//切换nav
const navIndex = computed(() => {
  return ref(chatStore.navInd).value;
});

const forwardSessionShow = ref(false);
const forwardMsgList = computed(() => {
  return chatStore.forwardMsgList;
});

watch(
  () => forwardMsgList.value,
  (newText) => {
    if (newText.length > 0) {
      forwardSessionShow.value = true;
    }
  }
);

watch(
  () => navIndex.value,
  (newVal, oldVal) => {
    if (newVal !== oldVal) {
      chatStore.setMultiSelect(false);
    }
  }
);

// if (import.meta.env.VITE_APP_TYPE !== "global") {
  whiteListStore.init();
// }

// 初始化应用内快捷键
const { reloadShortcuts } = useGlobalAppShortcuts();
// 初始化翻译语言
const initTranslateLanguage = async () => {
  // 获取翻译语言列表
  const res = await useAsyncData("translateLanguageList");
  if (res.resultCode == 200 && res.content.data.length) {
    setState(res.content.data, "state.translateLanguageList");
    // 只在没有现有快捷键配置时才设置默认值
    const existingShortcuts = await getState("getDefaultShortcuts");
    if (!existingShortcuts || !existingShortcuts.shortcuts) {
      setState(
        {
          shortcuts: {
            sendMessage: {
              keys: ["Enter"],
              conflict: false,
            },
            screenshot: {
              keys: ["CommandOrControl", "Shift", "A"],
              conflict: false,
            },
            showHideWindow: {
              keys: ["CommandOrControl", "W"],
              conflict: false,
            },
            zoomWindow: {
              keys: ["CommandOrControl", "Plus"],
              conflict: false,
            },
            shrinkWindow: {
              keys: ["CommandOrControl", "Minus"],
              conflict: false,
            },
            resetZoom: {
              keys: ["CommandOrControl", "0"],
              conflict: false,
            },
          },
        },
        "getDefaultShortcuts"
      );
      console.log("🔧 初始化默认快捷键配置");
    } else {
    }
  }

  const { getUserTranslateLanguage } = useTranslate();
  // 设置国际化语言
  let language = localStorage.getItem("language") || "zh_CN";
  // 兼容旧版本
  language = language.replace("-", "_");
  setState(language, "state.language");
  localStorage.setItem("language", language);
  getUserTranslateLanguage();
};
onMounted(() => {
  initTranslateLanguage()
  queryUnread();
  queryCommunityUnread();
  
  if (process.env.NODE_ENV === 'development') {
    ipcRenderer.send("get-session-list");
  }
  
  // 监听从托盘切换会话的事件
  ipcRenderer.on('change-session-from-tray', (event, sessionData) => {
    // 使用chatStore的changeNowSession方法切换会话
    chatStore.changeNowSession({
      thirdID: sessionData.thirdID,
      chartType: sessionData.thirdType,
      sessionPic: sessionData.sessionPic,
      sessionName: sessionData.sessionName
    });
  });
  
  // 监听订阅通知消息
  ipcRenderer.on('subscription-notice', (event, message) => {
    console.log('收到订阅通知:', message);
    if (message.messageType === 1) {
      // 有新的未读消息，重新查询通知和社区未读数
      queryUnread();
      queryCommunityUnread();
    } else if (message.messageType === 2) {
      // 消息都已读
      hasUnreadNotice.value = 0;
    }
  });

  // 监听删除会话历史消息事件
  ipcRenderer.on('deleteSessionHistory', (event, data) => {
    console.log('收到删除会话历史消息请求:', data);
    deleteSessionHistory(data)
    deleteSessionGroud(data)
    if(chatStore.nowSession.thirdID === data.thirdID){
      chatStore.setNowSession({});
      chatStore.setLastSelectedThirdID(null);
    }
  });
  
  document.removeEventListener("click", handleLinkClick);
  document.addEventListener("click", handleLinkClick);
})


onBeforeUnmount(() => {
  document.removeEventListener("click", handleLinkClick);
  ipcRenderer.removeAllListeners('subscription-notice');
});
// 处理链接点击的函数
const handleLinkClick = async (event) => {
  // 检查点击的元素是否是我们的链接
  if (event.target.classList.contains("message-link")) {
    // 阻止默认行为
    event.preventDefault();
    event.stopPropagation();

    // 获取存储在data-url属性中的URL
    const url = event.target.getAttribute("data-url");

    try {
      // 验证URL
      new URL(url);
      // 使用一个标志变量防止重复打开
      if (!window._isOpeningLink) {
        window._isOpeningLink = true;
        // 使用electron的shell模块打开链接
        window.api.openExternal(url).finally(() => {
          // 操作完成后重置标志
          setTimeout(() => {
            window._isOpeningLink = false;
          }, 1000); // 设置一个延迟，防止快速点击
        });
      }
    } catch (e) {
      console.error("无效的URL:", url);
      ElMessage.error(getI18nPath('invalidLink'));
    }
  }
};
</script>
<!-- 修改 -->

<template>
  <div class="home">
    <draggable-region 
      :hasUnreadNotice="hasUnreadNotice"
      :hasUnreadCommunity="hasUnreadCommunity"
      @open-notice-drawer="openNoticeDrawer"
      @close-notice-drawer="closeNoticeDrawer"
      @clear-community-unread="clearCommunityUnread"
    ></draggable-region>
    <home-main v-show="navIndex === 1"></home-main>
    <keep-alive>
      <friend-list v-if="navIndex === 2"></friend-list>
    </keep-alive>
    <Collect v-if="navIndex === 3"></Collect>
    <context-menu></context-menu>
    <user-info-card></user-info-card>
    <prviewDialong></prviewDialong>
    <!-- 转发 -->
    <forwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
    ></forwardSession>
    <!-- 通知抽屉 -->
    <NotificationDrawer
      v-model="showNoticeDrawer"
      :hasUnreadNotice="hasUnreadNotice"
      @close="closeNoticeDrawer"
    />
  </div>
</template>

<style scoped lang="less">
.home {
  position: absolute;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  background-color: rgba(245, 245, 245, 1);
  overflow: hidden;
}
</style>
