/*
 * @Author: your name
 * @Date: 2024-10-22 18:32:50
 * @LastEditTime: 2024-10-25 14:09:53
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useQuote.js
 */

import { useChatStore } from "@/store/pinia";
import { ref, watch, computed } from "vue";
import { getUserInfo } from "@/store";
import { MessageManager } from "@/common/utils/message";
// 引用消息
// 引用消息字段
//发送引用消息
export default function useQuote() {
    const quoteObj = ref({});
    const chatStore = useChatStore();

    const quoteContent = computed(() => {
        return ref(chatStore.quoteContent).value;
    });

    function sendQuoteMessage(nowSession, message) {
        console.log('---当前会话---', nowSession)
        console.log('---引用消息---', quoteObj.value)
        const data = {
            chartType: nowSession.thirdType,
            msgType: 25,
            nowSession,
            quoteObj: quoteObj.value,
            // 引用上的文字内容
            msgContent: message.content
        }
        //实例化
        const  messageManager  =  new MessageManager()
        //获取消息
        const  sendmessage  =  messageManager.getMessage(data)
        //发送消息
        messageManager.sendMessage(sendmessage)
        console.log('---sendmessage---', sendmessage)

    }
    watch(
        () => quoteContent.value,
        async (newText) => {
            if (newText.msgBelong == 0) {
                const userInfo = await getUserInfo();
                newText.nickName = userInfo.userNick;
            }
            quoteObj.value = newText;
        }
    );

    //返回数据
    return {
        quoteContent,
        sendQuoteMessage,
        quoteObj
    };
}