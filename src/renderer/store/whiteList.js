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
    // console.log("获取whiteList", JSON.stringify(whiteList.value));
    setStateSync(content.data,'state.whiteList')
  };


  const groupUserPromptConfigData = ref({});
  const warningWordConfigData = ref({});
  const initEarlywarningKeywordConfig = async () => {
    const { content } = await useAsyncData("getEarlywarningKeywordConfig", {});
    const { groupUserPromptConfig, warningWordConfig } = content.config;
    groupUserPromptConfigData.value = groupUserPromptConfig;
    warningWordConfigData.value = warningWordConfig;
    // console.log("获取earlywarningKeywordConfig", JSON.stringify(content.config));
    setStateSync(warningWordConfig,'state.warningWordConfig')
    setStateSync(groupUserPromptConfig,'state.groupUserPromptConfig')
  };

  // 检查用户是否在白名单中
  const isInWhiteList = async () => {
    const allState = await getState();
    const userInfo = allState.userInfo
    const res = whiteList.value.some((item) => item === userInfo.id);
    setStateSync(res,'state.userInfo.isInWhiteList')
    return res;
  };

  // 初始化
  const init = async() => {
    await initWhiteList();
    initEarlywarningKeywordConfig();
    isInWhiteList()
  };



  return {
    whiteList,
    initWhiteList,
    groupUserPromptConfigData,
    warningWordConfigData,
    initEarlywarningKeywordConfig,
    isInWhiteList,
    init,
  };
});
