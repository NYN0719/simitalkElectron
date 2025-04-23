// store.js
import { defineStore } from "pinia";
import { ref } from "vue";
import { useAsyncData } from "@/api";
import { getState, setStateSync } from "@/store";

export const useWhiteListStore = defineStore("whiteList", () => {
  const whiteList = ref([]);
  const initWhiteList = async () => {
    const { content } = await useAsyncData("getWhiteList", {});
    whiteList.value = content.data;
    setStateSync(content.data, "state.whiteList");
  };

  const groupUserPromptConfigData = ref({});
  const warningWordConfigData = ref({});
  const initEarlywarningKeywordConfig = async () => {
    const { content } = await useAsyncData("getEarlywarningKeywordConfig", {});
    const { groupUserPromptConfig, warningWordConfig } = content.config;
    groupUserPromptConfigData.value = groupUserPromptConfig;
    warningWordConfigData.value = warningWordConfig;
    // console.log("获取earlywarningKeywordConfig", JSON.stringify(content.config));
    setStateSync(warningWordConfig, "state.warningWordConfig");
    setStateSync(groupUserPromptConfig, "state.groupUserPromptConfig");
  };

  // 检查用户是否在白名单中
  const checkUserIsInWhiteList = async () => {
    const allState = await getState();
    const userInfo = allState.userInfo;
    // whiteList.value.push(userInfo.id)
    // console.log("白名单", whiteList.value);
    const res = whiteList.value.some((item) => item === userInfo.id);
    console.log("检查用户是否在白名单中", res);
    setStateSync(res, "state.userInfo.isUserInWhiteList");
    return res;
  };
  const checkFriendIsInWhiteList = async (friendId) => {
    const res = whiteList.value.some((item) => item === friendId);
    setStateSync(res, "state.isCurrentFriendInWhiteList");
    return res;
  };
  // 当前群管理或群主是否在白名单中
  const isCurrentGroupManagerInWhiteList = ref(false);
  // 检查群管理或群主是否在白名单中
  const checkGroupManagerOrOwnerIsInWhiteList = async (groupInfo) => {
    // 群管理id
    const deputyMasterIdList = groupInfo.deputyMasterIdList;
    // 群主id
    const groupUserId = groupInfo.groupUserId;
    // whiteList.value.push("2651");
    // if (groupUserId == 2651) {
    //   whiteList.value.push(groupUserId);
    // }
    const res = whiteList.value.some(
      (item) =>
        deputyMasterIdList.some((masterId) => masterId === item) ||
        groupUserId === item
    );
    isCurrentGroupManagerInWhiteList.value = res;
    console.log("白名单", whiteList.value);
    console.log("群管理或群主id", deputyMasterIdList, groupUserId);
    console.log("当前群管理或群主是否在白名单中", res);
    setStateSync(res, "state.isCurrentGroupManagerInWhiteList");
  };


  const timer = ref(null);
  // 初始化
  const init = async () => {
    await initWhiteList();
    initEarlywarningKeywordConfig();
    checkUserIsInWhiteList();
    intervalUpdateWhiteList();
  };

  // 定时更新白名单 3小时更新一次
  const intervalUpdateWhiteList = async () => {
    clearInterval(timer.value);
    timer.value = setInterval(
      async () => {
        await initWhiteList();
        initEarlywarningKeywordConfig();
        checkUserIsInWhiteList();
      },
      1000 * 60 * 60 * 3
    );
  };

  return {
    whiteList,
    initWhiteList,
    groupUserPromptConfigData,
    warningWordConfigData,
    initEarlywarningKeywordConfig,
    checkUserIsInWhiteList,
    init,
    checkGroupManagerOrOwnerIsInWhiteList,
    checkFriendIsInWhiteList,
  };
});
