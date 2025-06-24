//翻译消息文本
import { ref } from "vue";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
const translateMsgMap = ref({});
const useTranslate = () => {
  const chatStore = useChatStore();
  //  保存翻译消息的map，状态和内容，状态为0表示未翻译，1表示翻译中，2表示翻译完成
  // 设置翻译消息的map
  const setTranslateMsgMap = (messageId, status, content) => {
    translateMsgMap.value[messageId] = { translateStatus: status, translateContent: content };
    chatStore.setTranslateMsgMap(translateMsgMap.value);
  };
  // 翻译
  const translate = async ({ messageId, content, targetLanguage }) => {
    const params = {
      messageId,
      content,
    };
    setTranslateMsgMap(messageId, 1, content);
    chatStore.translateMsg(messageId,1, content);
    const res = await useAsyncData("translate", params);
    //    const translateRes = res.content.data
    console.log("translate", res);
    const mock = "hello world";
    const translateRes = mock || "";
    //   更新pinia
    setTranslateMsgMap(messageId, 2, translateRes);
    chatStore.translateMsg(messageId,2, translateRes);
  };
  // 取消翻译
  const cancelTranslate = ({ messageId }) => {
    setTranslateMsgMap(messageId, 0, "");
    chatStore.translateMsg(messageId,0, "");
    delete translateMsgMap.value[messageId];
  };
  return {
    translate,
    cancelTranslate,
    translateMsgMap
  };
};

export default useTranslate;
