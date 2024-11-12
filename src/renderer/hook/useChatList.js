/*
 * @Author: your name
 * @Date: 2024-11-12 11:28:48
 * @LastEditTime: 2024-11-12 11:45:43
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/renderer/hook/useChatList.js
 */

// chatList hook 用于获取聊天列表

import { getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import { ipcRenderer } from "electron";
const chatStore = useChatStore();

export default function useChatList() {
    // 合并聊天列表
    async function mergeChatList(chartType, selectedfriend) {
        // 合并聊天列表
        if (chartType === 0) {
            const userInfo = await getUserInfo();
            const chatList = await ipcRenderer.invoke("getChat", thirdID);
            chatList.forEach((item) => {
                item.avatar =
                    item.msgBelong === 1
                        ? selectedfriend.userHeadUrl
                        : userInfo.userHeadUrl;
                item.nickName =
                    item.msgBelong === 1
                        ? selectedfriend.markName
                        : userInfo.userName;
            });
            chatStore.setChatList(chatList);
        } else if (chartType === 1) {
            // 需要设置群聊的头像和昵称

            const chatList = await ipcRenderer.invoke("getGroupChat", thirdID);
            const promises = chatList.map(async (item) => {
                const groupUserInfo = await ipcRenderer.invoke(
                    "getGroupUserInfo",
                    item.senderID,
                    thirdID
                );
                if (groupUserInfo.length > 0) {
                    item.avatar =
                        item.msgBelong === 1
                            ? groupUserInfo[0].userHeadUrl
                            : userInfo.userHeadUrl;
                    item.nickName =
                        item.msgBelong === 1
                            ? groupUserInfo[0].userMarkName || groupUserInfo[0].userNick
                            : userInfo.userName;
                }
                return item;
            });
            const processedChatList = await Promise.all(promises);
            chatStore.setChatList(processedChatList);
        }
    }

    // 返回数据
    return {
        mergeChatList
    };

}
