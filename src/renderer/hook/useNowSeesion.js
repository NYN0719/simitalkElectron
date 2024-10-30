/*
 * @Author: your name
 * @Date: 2024-10-30 15:54:23
 * @LastEditTime: 2024-10-30 18:27:57
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useNowSeesion.js
 */
import { useChatStore } from "@/store/pinia";
import { computed, ref } from "vue";
import {
    addSessionColumn,
    updateSessionTable
} from "@/common/utils/ipcRendererEvents.js";

// 对当前 nowSession 进行处理, 获取当前会话,更新当前会话,删除当前会话
export default function useNowSession() {
    const chatStore = useChatStore();
    // 获取当前会话
    const nowSession = computed(() => {
        return ref(chatStore.nowSession).value;
    });
    //删除会话
    const deleteNowSession = () => {
        const { thirdType } = nowSession.value;
    }
    //更新会话
    const updateNowSession = (data) => {
        const { thirdID } = nowSession.value;
        console.log(nowSession.value)
        updateSessionTable({ ...data, thirdID })
    }
    //有则添加列,无则不添加
    const addNowSessionColumn = async (data) => {
        await addSessionColumn(data)
    }
    return {
        nowSession,
        updateNowSession,
        deleteNowSession,
        addNowSessionColumn
    };
}