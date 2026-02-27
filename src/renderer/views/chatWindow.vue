<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useChatStore } from '@/store/pinia';
import ChatList from '@/components/chatList.vue';
import Editor from '@/components/editor.vue';
import ChatWarning from '@/components/chatWarning.vue';
import contextMenu from '@/components/contextMenu.vue';
import userInfoCard from '@/components/userInfoCard.vue';
import prviewDialong from '@/components/prviewDialong.vue';
import MultiSelectBar from '@/components/MultiSelectBar.vue';
import forwardSession from '@/components/forwardSession.vue';
import SaveFileDialog from '@/components/SaveFileDialog.vue';
import SessionTitle from '@/components/sessionTitle.vue';
import sessionDetailDrawer from '@/components/sessionDetailDrawer.vue';
import { getUserInfo, setState} from "@/store";
import { useAsyncData } from "@/api";
import { setUserState, getUserState } from "@/store/userStore";
import useTranslate from "@/hook/useTranslate";
import { useOnline } from "@/store/store";
import { createMessage } from "@/common/plugins/globalMessage";
import useI18nPath from "@/hook/useI18n";
import { useGlobalAppShortcuts } from "@/composables/useAppShortcuts";

const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;

// 初始化应用内快捷键（截图/窗口操作等），独立窗口也需要
useGlobalAppShortcuts();

const { getI18nPath } = useI18nPath('message.renderer.components.homeMain');

const { ipcRenderer } = window.electron;
const route = useRoute();
const chatStore = useChatStore();

const groupDetail = ref({ groupType: true });
const changFileValue = ref([]);
const forwardSessionShow = ref(false);
const forwardMsgList = computed(() => chatStore.forwardMsgList);
const saveDialogVisible = ref(false);
const selectedMessages = computed(() => chatStore.multiSelectMessages);
const detailVisible = ref(false);

const nowSession = computed(() => chatStore.nowSession);

const handleDrop = async (e) => {
  // 检查是否有文件被拖拽
  if (e?.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 9) {
      createMessage(getI18nPath("sendFileNumberTips"));
      return;
    }

    // 全量文件大小校验
    const hasOversizeFile = files.some((file) => file.size > 2000 * 1024 * 1024);
    if (hasOversizeFile) {
      createMessage(getI18nPath("sendFileSizeTips"));
      return;
    }

    const fileInfos = await Promise.all(
      files.map(async (file) => {
        // 复制文件到下载目录
        const fileInfo = await window.api.copyFileToDownloads(file.path);
        return {
          name: file.name,
          size: file.size,
          path: fileInfo.filePath,
          sizeInM: file.size / (1024 * 1024),
          data: file,
        };
      })
    );
    changFileValue.value = fileInfos;
  }
  // 忽略其他类型的拖拽（如头像拖拽）
};

const querySession = computed(() => {
  const { thirdID, thirdType, sessionName, sessionPic } = route.query || {};
  if (thirdID === undefined || thirdType === undefined) return null;
  return {
    thirdID: Number(thirdID),
    thirdType: Number(thirdType),
    sessionName,
    sessionPic,
  };
});

const ensureSessionList = () => {
  if (!chatStore.sessionList.length) {
    ipcRenderer.send('get-session-list');
  }
};

const applySessionFromQuery = async () => {
  if (!querySession.value) return;
  const target = querySession.value;
  // 已经是当前会话则不再切换，避免重复触发渲染导致闪烁
  if (
    nowSession.value?.thirdID === target.thirdID &&
    nowSession.value?.thirdType === target.thirdType
  ) {
    return;
  }
  const match = chatStore.sessionList.find(
    (item) =>
      String(item.thirdID) === String(target.thirdID) &&
      Number(item.thirdType) === Number(target.thirdType)
  );
  const session = match || target;
  await chatStore.changeNowSession({
    thirdID: session.thirdID,
    chartType: session.thirdType,
    sessionPic: session.sessionPic,
    sessionName: session.sessionName,
  });
};

watch(
  () => chatStore.sessionList.length,
  () => {
    applySessionFromQuery();
  }
);

watch(querySession, () => {
  applySessionFromQuery();
});

const getGroupInfo = async () => {
  const { thirdID, thirdType } = route.query || {};
  if(thirdType!=1) return;
  
  // 离线时直接返回，保持groupType为true
  if (!online.value) {
    groupDetail.value.groupType = true;
    return;
  }
  
   const userInfo = await getUserInfo();
   const reData = { userId: userInfo.id, groupId: thirdID };
    try {
      const res = await useAsyncData("simpleGroupInfo", reData)
      if (res.resultCode == '200') {
        groupDetail.value = res.content.groupInfo;
        chatStore.setNowGroup(res.content.groupInfo);

        // 设置群组自动翻译开关
        const { setSessionAutoTranslate } = useTranslate();
        setSessionAutoTranslate(
          thirdID,
          res.content.groupInfo.autoTranslate
        );
        chatStore.setChatAutoTranslate(
          res.content.groupInfo.autoTranslate
        );
        
        // 如果不是当前群成员，接口也返回群信息，但是设置为不可操作
        // notThisGroup 为true时，是不在该群
        if(groupDetail.value.notThisGroup){
          groupDetail.value.groupType = false;
        } else {
          groupDetail.value.groupType = true;
        }
        
        // 设置撤回/置顶权限
        const currentGroupUserList = await ipcRenderer.invoke("getGroupAllUsersByGroupId", thirdID);
        const resUser = currentGroupUserList?.find((user) => user.userId === userInfo.id);
        const isGroupMaster = resUser?.isGroupMaster == 1;
        const isDeputyGroupMaster = resUser?.isDeputyGroupMaster == 1;
        const hasPinPermission = isGroupMaster || isDeputyGroupMaster;
        Object.assign(groupDetail.value, { isGroupMaster, isDeputyGroupMaster }); 
        chatStore.setHasRevokePermission(hasPinPermission);
      }else{
        groupDetail.value.groupType = false;
        chatStore.setHasRevokePermission(false);
      }
    } catch (error) {
      console.error("获取群信息失败", error);
      chatStore.setHasRevokePermission(false);
      return null;
    }
};

onMounted(async () => {
  chatStore.userInfo = await getUserInfo();
  ensureSessionList();
  await applySessionFromQuery();
  await getGroupInfo();
  
  // 监听网络状态变化
  ipcRenderer.on('network-status-changed', (event, isOnline) => {
    // 存储到pinia
    useOnlineStore.setIsOnline(isOnline);
    // 存储到本地文件
    setState(isOnline, "isOnline");
    // 网络恢复时重新获取群信息
    if (isOnline) {
      getGroupInfo();
    }
  });
  
  // 监听群详情刷新事件（群解散、成员变更等）
  ipcRenderer.on("refreshGroupDetail", () => {
    getGroupInfo();
  });
  
  // 监听群禁言事件
  ipcRenderer.on("user-mute", async() => {
    // 延迟200ms
    await new Promise((resolve) => setTimeout(resolve, 200));
    getGroupInfo();
  });
  
  // 监听群主转让事件
  ipcRenderer.on("transfer-owner", () => {
    getGroupInfo();
  });
});

onBeforeUnmount(() => {
  // 清理IPC监听器
  ipcRenderer.removeAllListeners("network-status-changed");
  ipcRenderer.removeAllListeners("refreshGroupDetail");
  ipcRenderer.removeAllListeners("user-mute");
  ipcRenderer.removeAllListeners("transfer-owner");
});

const showMore = () => {
  detailVisible.value = !detailVisible.value;
};

watch(
  () => forwardMsgList.value,
  (newVal) => {
    if (newVal.length > 0) {
      forwardSessionShow.value = true;
    }
  }
);

// 监听会话变更，刷新群信息
watch(
  () => nowSession.value?.thirdID,
  async (newVal, oldVal) => {
    if (newVal && newVal !== oldVal) {
      // 会话切换时清空待发送文件，避免发送到错误会话
      changFileValue.value = [];
      await getGroupInfo();
    }
  }
);

// 监听checkSessionStatusId变化（有人退出、重进群时）
watch(
  () => chatStore.checkSessionStatusId,
  (sessionId) => {
    const { thirdID, thirdType } = route.query || {};
    if (
      sessionId &&
      thirdType == 1 &&
      String(thirdID) === String(sessionId)
    ) {
      getGroupInfo();
    }
  }
);

</script>

<template>
  <div class="chat-window" >
    <header class="chat-window__header" app-region="drag">
      <SessionTitle
        class="chat-window__title"
        :session="nowSession"
        :nowGroup="chatStore.nowGroup"
        :groupDetail="groupDetail"
        :systemNoticeConfig="chatStore.systemNoticeConfig"
        :isMac="true"
        @show-more="showMore"
      />
     
    </header>
    <main class="chat-window__body" id="chat-window__body">
      <ChatWarning
        v-if="nowSession.thirdID && nowSession.thirdType != 2"
        :thirdID="nowSession.thirdID"
        :thirdType="nowSession.thirdType"
        :groupInfoWithUserList="null"
      />
      <div class="chat-window__chat" @dragover.prevent @drop.prevent="handleDrop">
        <ChatList/>
      </div>
      <Editor
        v-if="nowSession.thirdType != 2 && !chatStore.multiSelect"
        :groupDetail="groupDetail"
        :changFileValue="changFileValue"
        @dragover.prevent
        @drop.prevent="handleDrop"
      />
      <MultiSelectBar
        v-if="chatStore.multiSelect"
        @saveDialogVisible="saveDialogVisible = $event"
      />
    </main>
    <context-menu />
    <user-info-card />
    <prviewDialong />
    <forwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
    />
    <session-detail-drawer
      v-if="nowSession.thirdID"
      v-model="detailVisible"
      :session="nowSession"
      :nowGroup="chatStore.nowGroup"
      :groupDetail="groupDetail"
      append-to="#chat-window__body"
      :isMac="true"
    />
    <SaveFileDialog
      v-if="saveDialogVisible"
      v-model:visible="saveDialogVisible"
      :files="selectedMessages"
    />
  </div>
</template>

<style scoped lang="less">
.chat-window {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  background: #f7f7f7;
  color: #1a1a1a;
}

.chat-window__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 34px 18px 10px;
  background: #f3f3f3;
  border-bottom: 1px solid #ededed;
  min-height: 52px;
  box-sizing: border-box;
  -webkit-app-region: drag;
}

.chat-window__title {
  font-weight: 600;
  font-size: 16px;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.chat-window__type {
  font-size: 12px;
  color: #8d8d8d;
}

.chat-window__body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  position: relative;
}

.chat-window__chat {
  flex: 1;
  min-height: 0;
  background: #f7f7f7;
  border-radius: 8px;
}
 :deep(.el-drawer) {
  top: 0 !important;
  height: 100% !important;
}

</style>
