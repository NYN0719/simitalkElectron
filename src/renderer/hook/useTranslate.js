//翻译消息文本
import { ref } from "vue";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { setState, getState } from "@/store";
import useI18nPath from "@/hook/useI18n";
import { MESSAGE_TYPE } from "@/constants";
const translateMsgMap = ref({});
const useTranslate = () => {
  const chatStore = useChatStore();
  //  保存翻译消息的map，状态和内容，状态为0表示未翻译，1表示翻译中，2表示翻译完成 3表示翻译失败
  // 设置翻译消息的map
  const setTranslateMsgMap = (messageId, status, content) => {
    translateMsgMap.value[messageId] = { messageTranslateStatus: status, messageTranslateContent: content };
    chatStore.setTranslateMsgMap(translateMsgMap.value);
  };
  // 翻译
  const translate = async ({ messageId, targetLanguage, nowSession, chatItem }) => {
    const isQuote = chatItem.msgType === MESSAGE_TYPE.QUOTE
    let msgContent = ''
    if(isQuote){
      msgContent = chatItem.text
    }else if(chatItem.msgType === MESSAGE_TYPE.TEXT){
      msgContent = chatItem.msgContent
    }
    setTranslateMsgMap(messageId, 1, msgContent);
    const aesContent = await window.api.aesEncrypt(messageId, msgContent)
    const params = {
      messageId,
      content: aesContent,//需要加密
      targetLanguage: targetLanguage ? targetLanguage : localStorage.getItem('translateTargetLanguage')
    };
    chatStore.setTranslateMsg(messageId, 1, msgContent);
    const res = await useAsyncData("translate", params);
    if (res.resultCode == 200) {
      const translateRes = res.content.translation || "";
      const aesTranslateRes = await window.api.aesDecrypt(messageId, translateRes)
      //   更新pinia
      setTranslateMsgMap(messageId, 2, aesTranslateRes);
      chatStore.setTranslateMsg(messageId, 2, aesTranslateRes);
    } else {
      const { code2Translate } = useI18nPath();
      const translateFailed = code2Translate(res.resultCode, res.resultDesc)
      setTranslateMsgMap(messageId, 3, translateFailed);
      chatStore.setTranslateMsg(messageId, 3, translateFailed);
    }
    // 个人 todo 重新调整
    if (nowSession.thirdType === 0) {
      const { msgTime, clientMsgID } = chatItem
      let translateUserOrGroup = await getState('state.translateUserOrGroup')
      let translateUserInfo = {
        autoTranslateTime: msgTime,
        messageTranslateStatus: 2,
        messageTranslateContent: '',
      }
      console.log('translateUserOrGroup', translateUserOrGroup)
      if (!translateUserOrGroup) {
        translateUserOrGroup = {
          user: {
            [clientMsgID]: translateUserInfo
          },
        }
      } else if (translateUserOrGroup && translateUserOrGroup.user) {
        translateUserOrGroup.user[clientMsgID] = translateUserInfo
      }
      setState(translateUserOrGroup, 'state.translateUserOrGroup')
    }
  };
  // 取消翻译
  const cancelTranslate = ({ messageId, nowSession }) => {
    setTranslateMsgMap(messageId, 0, "");
    chatStore.setTranslateMsg(messageId, 0, "");
    delete translateMsgMap.value[messageId];
  };

  // 获取用户翻译语言
  const getUserTranslateLanguage = async () => {
    const res = await useAsyncData("getUserTranslateLanguage");
    let translateTargetLanguage = ''
    if (res.resultCode == 200 && res.content.data) {
      translateTargetLanguage = res.content.data.code
      localStorage.setItem("translateTargetLanguage", translateTargetLanguage);
      setState(translateTargetLanguage, "state.translateTargetLanguage");
    }
    return translateTargetLanguage
  };
  return {
    translate,
    cancelTranslate,
    translateMsgMap,
    getUserTranslateLanguage
  };
};

export default useTranslate;
