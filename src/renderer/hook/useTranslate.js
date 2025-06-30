//翻译消息文本
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { setState, getState,setStateSync } from "@/store";
import useI18nPath from "@/hook/useI18n";
import { MESSAGE_TYPE,MESSAGE_TRANSLATE_STATUS } from "@/constants";
// 加密，解密转发消息，去掉_forword
const replaceForwardMessageId = (messageId) => {
  return messageId.replace('_forword','')
}
const useTranslate = () => {
  const chatStore = useChatStore();
  // 翻译
  const translate = async ({
    messageId,
    targetLanguage,
    nowSession,
    chatItem,
  }) => {
    try {
      const isQuote = chatItem.msgType === MESSAGE_TYPE.QUOTE;
      let msgContent = "";
      if (isQuote) {
        msgContent = chatItem.text;
      } else if (chatItem.msgType === MESSAGE_TYPE.TEXT) {
        msgContent = chatItem.msgContent;
      }
      const noForwardMessageId = replaceForwardMessageId(messageId)
      const aesContent = await window.api.aesEncrypt(noForwardMessageId, msgContent);
      const params = {
        messageId:noForwardMessageId,
        content: aesContent, //需要加密
        targetLanguage: targetLanguage
          ? targetLanguage
          : localStorage.getItem("translateTargetLanguage"),
      };
      chatStore.setTranslateMsg(messageId, MESSAGE_TRANSLATE_STATUS.TRANSLATING, msgContent);
      const res = await useAsyncData("translate", params);
      if (res.resultCode == 200) {
        const translateRes = res.content.translation || "";
        // 解密
        const aesTranslateRes = await window.api.aesDecrypt(
          noForwardMessageId,
          translateRes
        );
        chatStore.setTranslateMsg(messageId, MESSAGE_TRANSLATE_STATUS.TRANSLATED, aesTranslateRes);
      } else {
        const { code2Translate } = useI18nPath();
        const translateFailed = code2Translate(res.resultCode, res.resultDesc);
        chatStore.setTranslateMsg(messageId, MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED, translateFailed);
      }
    } catch (error) {
      console.log(error);
    }
  };
  // 取消翻译
  const cancelTranslate = ({ messageId }) => {
    chatStore.setTranslateMsg(messageId, MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE, "");
  };

  // 获取用户翻译语言
  const getUserTranslateLanguage = async () => {
    const res = await useAsyncData("getUserTranslateLanguage");
    let translateTargetLanguage = "";
    if (res.resultCode == 200 && res.content.data) {
      translateTargetLanguage = res.content.data.code;
      localStorage.setItem("translateTargetLanguage", translateTargetLanguage);
      setState(translateTargetLanguage, "state.translateTargetLanguage");
    }
    return translateTargetLanguage;
  };

  // 设置会话自动翻译开关
  const setSessionAutoTranslate = async (thirdID,value) => {
    const sessionListMap = await getState('sessionListMap') ?? {}
    if(sessionListMap[thirdID]){
      sessionListMap[thirdID].autoTranslate = value
      // 如果开启自动翻译，则记录时间
      if(value){
        sessionListMap[thirdID].autoTranslateTime = Date.now() 
      }
      await setStateSync(sessionListMap,"sessionListMap")
    }
  }
  // 获取会话自动翻译开关
  const getSessionAutoTranslate = async (thirdID) => {
    const sessionListMap = await getState('sessionListMap') ?? {}
    const autoTranslate = sessionListMap[thirdID]?.autoTranslate ?? false
    return autoTranslate
  }
  // 翻译反馈
  const translateFeeback = async (params) => {
    try {
      const res = await useAsyncData("translateFeeback", params);
      if (res.resultCode == 200) {
        return res
      }
    } catch (error) {
      console.log(error);
    }
  }
  return {
    translate,
    cancelTranslate,
    getUserTranslateLanguage,
    setSessionAutoTranslate,
    getSessionAutoTranslate,
    translateFeeback
  };
};

export default useTranslate;
