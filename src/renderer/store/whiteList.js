// store.js
import { defineStore } from "pinia";
import { ref } from "vue";
import { useAsyncData } from "@/api";
import { getState, setStateSync } from "@/store";

export const useWhiteListStore = defineStore("whiteList", () => {
  const whiteList = ref([]);
  const initWhiteList = async () => {
    let whiteListData = [];
    try {
      const { content } = await useAsyncData("getWhiteList", {});
      console.log("content", content);
      whiteListData = content?.data||[];
      whiteList.value = whiteListData;
    } catch (error) {
      console.error("initWhiteList", error);
    } finally {
      whiteList.value = whiteListData;
      setStateSync(whiteListData, "state.whiteList");
    }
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
    // console.log("白名单", whiteList.value);
    // console.log("群管理或群主id", deputyMasterIdList, groupUserId);
    // console.log("当前群管理或群主是否在白名单中", res);
    setStateSync(res, "state.isCurrentGroupManagerInWhiteList");
  };


  const timer = ref(null);
  // 初始化
  const init = async () => {
    await initWhiteList();
    initEarlywarningKeywordConfig();
    intervalUpdateWhiteList();
  };

  // 定时更新白名单 3小时更新一次
  const intervalUpdateWhiteList = async () => {
    clearInterval(timer.value);
    timer.value = setInterval(
      async () => {
        await initWhiteList();
        initEarlywarningKeywordConfig();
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
    init,
    checkGroupManagerOrOwnerIsInWhiteList,
  };
});
