/*
 * @Author: your name
 * @Date: 2024-10-30 15:54:23
 * @LastEditTime: 2024-10-30 16:02:26
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useNowSeesion.js
 */
import { useChatStore } from "@/store/pinia";
import { computed, ref } from "vue";
// 对当前 nowSession 进行处理, 获取当前会话,更新当前会话,删除当前会话
export default function useNowSession() {
    const chatStore = useChatStore();
    // 获取当前会话
    const nowSession = computed(() => {
        return ref(chatStore.nowSession).value;
    });
    //添加会话
    //删除会话
    //更新会话
    return {
        nowSession
    };
}