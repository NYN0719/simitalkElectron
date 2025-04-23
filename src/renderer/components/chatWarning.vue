<template>
  <div class="chat-warning-container" v-if="warningText">
    <div class="chat-warning-text">
      <el-icon :size="20" color="#f26c69"><WarningFilled /></el-icon>
      <span style="margin-left: 5px">{{ warningText }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch ,defineExpose} from "vue";
import { useAsyncData } from "@/api";
import { getState } from "@/store";
import { useWhiteListStore } from "@/store/whiteList";
const whiteListStore = useWhiteListStore();
const { ipcRenderer } = window.electron;
const props = defineProps({
  thirdID: {
    type: Number,
    required: true,
  },
  thirdType: {
    type: Number,
    required: true,
  },
});

const riskLevel = ref({});
const groupUserPromptConfig = ref({});

const getGroupUserPromptConfig = async () => {
  const config = await getState("state.groupUserPromptConfig");
  groupUserPromptConfig.value = config;
};

const getFriendInfo = async () => {
  const { content } = await useAsyncData("getFriendInfo", {
    friendId: props.thirdID,
  });
  riskLevel.value = content.friendInfo.riskLevel;
};

const getGroupInfo = async () => {
  const userInfo = await getState("state.userInfo");
  const { content } = await useAsyncData("getGroupInfo", {
    groupId: props.thirdID,
    userId: userInfo.id,
  });
  const { groupInfo } = content;
  // 防止退群后，群组信息为空
  if(groupInfo){
    riskLevel.value = groupInfo.riskLevel;
    whiteListStore.checkGroupManagerOrOwnerIsInWhiteList(groupInfo);
  }
};
const isGroup = computed(() => props.thirdType === 1);
const warningText = computed(() => {
  // 群组风险等级大于0，显示风险提示
  if (riskLevel.value > 0) {
    return groupUserPromptConfig.value["zh_CN"] ?? "";
  }
  return "";
});

const getUserOrGroupInfo = async () => {
  if (isGroup.value) {
    getGroupInfo();
  } else {
    getFriendInfo();
  }
};
watch(
  () => props.thirdID,
  async () => {
    // 每次切换好友或群组时，初始化白名单
    await whiteListStore.init();
    getGroupUserPromptConfig();
    getUserOrGroupInfo();
  },
  {
    immediate: true,
  }
);
// 刷新风险信息,在聊天页面，当收到风险人员时，刷新风险信息
ipcRenderer.on("refresh-risk-info", (event, response) => {
  getUserOrGroupInfo();
});
defineExpose({
  getGroupInfo,
});
</script>

<style scoped>
.chat-warning-container {
  text-align: center;
  white-space: nowrap;
  background-color: #f6e9e8;
  margin-bottom: 8px;
  padding: 10px 0;
  border-radius: 5px;
  width: 100%;
  box-sizing: border-box;
}
.chat-warning-text {
  color: #8a8380;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
