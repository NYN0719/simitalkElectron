//翻译消息文本
import { ref } from "vue";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { setState,getState } from "@/store";


const translateMsgMap = ref({});
const useTranslate = () => {
  const chatStore = useChatStore();
  //  保存翻译消息的map，状态和内容，状态为0表示未翻译，1表示翻译中，2表示翻译完成 3表示翻译失败
  // 设置翻译消息的map
  const setTranslateMsgMap = (messageId, status, content) => {
    translateMsgMap.value[messageId] = { translateStatus: status, translateContent: content };
    chatStore.setTranslateMsgMap(translateMsgMap.value);
  };
  // 翻译
  const translate = async ({ messageId, content, targetLanguage,nowSession,chatItem }) => {
    const params = {
      messageId,
      content,//需要加密
      targetLanguage:targetLanguage?targetLanguage :localStorage.getItem('translateTargetLanguage')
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
    // 个人
    if(nowSession.thirdType===0){
     const { msgTime ,clientMsgID} = chatItem
     let translateUserOrGroup = await getState('state.translateUserOrGroup')
     let translateUserInfo ={
        autoTranslateTime:msgTime,
        translateStatus:2,
        translateContent:translateRes,
      }
     console.log('translateUserOrGroup',translateUserOrGroup)
     if(!translateUserOrGroup){
      translateUserOrGroup = {
        user:{
          [clientMsgID]:translateUserInfo
        },
      }
     }else if(translateUserOrGroup&&translateUserOrGroup.user){
      translateUserOrGroup.user[clientMsgID] = translateUserInfo
     }
     setState(translateUserOrGroup, 'state.translateUserOrGroup')
    }
  };
  // 取消翻译
  const cancelTranslate = ({ messageId,nowSession }) => {
    setTranslateMsgMap(messageId, 0, "");
    chatStore.translateMsg(messageId,0, "");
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
