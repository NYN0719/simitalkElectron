/*
 * @Author: your name
 * @Date: 2024-10-22 18:32:50
 * @LastEditTime: 2024-10-23 17:55:55
 * @LastEditors: MacBookPro.lan
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useQuote.js
 */

import { useChatStore } from "@/store/pinia";
import { ref, watch, computed } from "vue";
import { getUserInfo } from "@/store";
import { getMessage } from "@/common/utils/message";
import {
    sendMessage,
} from "@/common/utils/ipcRendererEvents";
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
        //获取消息
        const sendmessage = getMessage(data)

        console.log('---sendmessage---', sendmessage)
        //发送消息
        sendMessage(sendmessage)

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