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
    console.log("获取whiteList", content.data);
  };


  const groupUserPromptConfig = ref({});
  const warningWordConfig = ref({});
  const initEarlywarningKeywordConfig = async () => {
    const { content } = await useAsyncData("getEarlywarningKeywordConfig", {});
    const { groupUserPromptConfig, warningWordConfig } = content.config;
    groupUserPromptConfig.value = groupUserPromptConfig;
    warningWordConfig.value = warningWordConfig;
    console.log("获取earlywarningKeywordConfig", content);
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
    groupUserPromptConfig,
    warningWordConfig,
    initEarlywarningKeywordConfig,
    isInWhiteList,
    init,
  };
});
