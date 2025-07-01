<template>
  <div class="chat-warning-container" v-if="warningText">
    <div class="chat-warning-text">
      <el-icon :size="20" color="#f26c69"><WarningFilled /></el-icon>
      <span style="margin-left: 5px">{{ warningText }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useAsyncData } from "@/api";
import { getState, setState } from "@/store";
import { useWhiteListStore } from "@/store/whiteList";
const whiteListStore = useWhiteListStore();
const { ipcRenderer } = window.electron;
import eventBus from "@/common/utils/eventBus";
import { getCurrentInstance } from "vue";
const { proxy } = getCurrentInstance();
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
  try {
    const { content } = await useAsyncData("getFriendInfo", {
      friendId: props.thirdID,
    });
    riskLevel.value = content.friendInfo.riskLevel;
    const fiendList = await getState("fiendList");

    fiendList.forEach((item) => {
      if (item.data) {
        item.data.forEach((friend) => {
          if (friend.userId === props.thirdID) {
            friend.riskLevel = riskLevel.value;
          }
        });
      }
    });
    setState(fiendList, "fiendList");
  } catch (error) {
    // 报错或者使用本地
    const fiendList = await getState("fiendList")||[]
    const fiendInfo =
      fiendList
        .flatMap((fiend) => fiend.data)
        .find((item) => item.userId === props.thirdID) || null;
    if (fiendInfo) {
      riskLevel.value = fiendInfo.riskLevel;
    }
    console.error("Error fetching friend info:", error);
  }
};

const getGroupInfo = async () => {
  try {
    const userInfo = await getState("state.userInfo");
    const { content } = await useAsyncData("getGroupInfo", {
      groupId: props.thirdID,
      userId: userInfo.id,
    });
    const { groupInfo } = content;
    // 防止退群后，群组信息为空
    if (groupInfo) {
      riskLevel.value = groupInfo.riskLevel;
      whiteListStore.checkGroupManagerOrOwnerIsInWhiteList(groupInfo);
      const groupList = await getState("groupList");
      if(groupList?.length){
      groupList.forEach((item) => {
        if (item.data) {
          item.data.forEach((group) => {
            if (group.id === props.thirdID) {
              group.riskLevel = riskLevel.value;
            }
          });
        }
      });
        setState(groupList, "groupList");
      }
    }
  } catch (error) {
    // 报错或者没有网络，使用本地
    const groupList = await getState("groupList")||[]
    const groupInfo =
      groupList
        .flatMap((group) => group.data)
        .find((item) => item.id === props.thirdID) || null;
    if (groupInfo) {
      riskLevel.value = groupInfo.riskLevel;
    }
    console.error("Error fetching group info:", error);
  }
};
const isGroup = computed(() => props.thirdType === 1);
const currentLanguage = ref(localStorage.getItem("language"));
const warningText = computed(() => {
  // 群组风险等级大于0，显示风险提示
  if (riskLevel.value > 0) {
    const language = currentLanguage.value
    const map = {
      "zh-CN": "zh_CN",
      "en-US": "en_US",
      "zh-TW": "zh_TW",
    }
    const target = map[language] ?? "zh_CN";
    return groupUserPromptConfig.value[target] ?? "";
  }
  return "";
});

const getUserOrGroupInfo = async () => {
  if (isGroup.value) {
    await getGroupInfo();
  } else {
    await getFriendInfo();
  }
};
const init = async () => {
  await getUserOrGroupInfo();
  getGroupUserPromptConfig();
}
// 监听语言变化 更新 风险提示
eventBus.on("language-change", (command) => {
  currentLanguage.value = command;
});

// 刷新风险信息,在聊天页面，当收到风险人员时，刷新风险信息
ipcRenderer.on("refresh-risk-info", (event, response) => {
  getUserOrGroupInfo();
});


defineExpose({
  getGroupInfo,
  getUserOrGroupInfo,
  init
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
  font-size: calc(var(--global-font-size) * 0.8125);
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
