//翻译消息文本
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { setState } from "@/store";
import { setUserStateSync, getUserState } from "@/store/userStore";
import useI18nPath from "@/hook/useI18n";
import { MESSAGE_TYPE, MESSAGE_TRANSLATE_STATUS } from "@/constants";
import eventBus from "@/common/utils/eventBus.js";
const { ipcRenderer } = window.electron;
// 加密，解密转发消息，去掉_forword
const replaceForwardMessageId = (messageId) => {
  return messageId.split('_')[0]
};
const useTranslate = () => {
  const chatStore = useChatStore();
  // 翻译
  const translate = async ({ messageId, targetLanguage, chatItem }) => {
    try {
      const isQuote = chatItem.msgType === MESSAGE_TYPE.QUOTE;
      let msgContent = "";
      if (isQuote) {
        msgContent = chatItem.text;
      } else if (chatItem.msgType === MESSAGE_TYPE.TEXT) {
        msgContent = chatItem.msgContent;
      }
      const noForwardMessageId = replaceForwardMessageId(messageId);
      const aesContent = await window.api.aesEncrypt(
        noForwardMessageId,
        msgContent
      );
      const params = {
        messageId: noForwardMessageId,
        content: aesContent, //需要加密
        targetLanguage: targetLanguage
          ? targetLanguage
          : localStorage.getItem("translateTargetLanguage"),
      };
      let callIdList = null;
      if (
        chatItem.callIdList &&
        typeof chatItem.callIdList === "string" &&
        chatItem.callIdList.trim().startsWith("[")
      ) {
        try {
          callIdList = JSON.parse(chatItem.callIdList);
        } catch (e) {
          callIdList = null;
        }
      }
      // 兼容数据,callIdList是字符串
      if (typeof callIdList === "string") {
        callIdList = JSON.parse(callIdList);
      }
      if (callIdList && callIdList.length > 0) {
        // callIdList  只能存isCallAll @所有人
        const callAllIdList = callIdList.map((item)=>{
          let newItem = String(item).includes('isCallAll') ? 'isCallAll' : item
          return newItem
        }).filter(item => String(item).includes('isCallAll'));

        if(callAllIdList.length > 0) {
          params.callIdList = callAllIdList;
        }
        const currentGroupUserList = await ipcRenderer.invoke(
          "getGroupAllUsersByGroupId",
          chatStore.nowSession.thirdID
        );
        const filterCallIdList = callIdList.filter(item => !String(item).includes('isCallAll'));
        // callNameList  只存储@用户的昵称
        const callNameList = filterCallIdList.map(
          (userId) =>
            currentGroupUserList.find((item) => item.userId === userId)
              ?.userNick || ""
        ).filter(item => !String(item).includes('isCallAll'));
        if(callNameList.length > 0) {
          params.callNameList = callNameList;
        }
      }
      chatStore.setTranslateMsg(
        messageId,
        MESSAGE_TRANSLATE_STATUS.TRANSLATING,
        msgContent
      );
      const res = await useAsyncData("translate", params);
      if (res.resultCode == 200) {
        const translateRes = res.content.translation || "";
        // 解密
        const aesTranslateRes = await window.api.aesDecrypt(
          noForwardMessageId,
          translateRes
        );
        chatStore.setTranslateMsg(
          messageId,
          MESSAGE_TRANSLATE_STATUS.TRANSLATED,
          aesTranslateRes
        );
      } else {
        const { code2Translate } = useI18nPath();
        const translateFailed = code2Translate(res.resultCode, res.resultDesc);
        chatStore.setTranslateMsg(
          messageId,
          MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED,
          translateFailed
        );
      }
    } catch (error) {
      console.log(error);
      const { code2Translate } = useI18nPath();
      const translateFailed = code2Translate("E001", "");
      chatStore.setTranslateMsg(
        messageId,
        MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED,
        translateFailed
      );
    }
  };
  // 取消翻译
  const cancelTranslate = ({ messageId }) => {
    chatStore.setTranslateMsg(
      messageId,
      MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE,
      ""
    );
    eventBus.emit("scrollToMessage", messageId);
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
  const setSessionAutoTranslate = async (thirdID, value) => {
    const sessionListMap = (await getUserState("sessionListMap")) ?? {};
    if (sessionListMap[thirdID]) {
      sessionListMap[thirdID].autoTranslate = value;
      await setUserStateSync("sessionListMap",sessionListMap);
    }
  };
  // 获取会话自动翻译开关
  const getSessionAutoTranslate = async (thirdID, thirdType) => {
    const sessionListMap = (await getUserState("sessionListMap")) ?? {};
    // 群聊默认开启自动翻译
    const autoTranslate =
      (sessionListMap[thirdID]?.autoTranslate ?? thirdType === 1)
        ? true
        : false;
    return autoTranslate;
  };
  // 翻译反馈
  const translateFeeback = async (params) => {
    try {
      const res = await useAsyncData("translateFeeback", params);
      if (res.resultCode == 200) {
        return res;
      }
    } catch (error) {
      console.log(error);
    }
  };
  return {
    translate,
    cancelTranslate,
    getUserTranslateLanguage,
    setSessionAutoTranslate,
    getSessionAutoTranslate,
    translateFeeback,
  };
};

export default useTranslate;
