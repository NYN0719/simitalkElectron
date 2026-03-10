// 在渲染进程中
const {ipcRenderer} = window.electron;
import {useAsyncData} from "@/api";
import {messageIdGenerator} from "@/common/utils/encrypt";
import {getUserInfo} from "@/store";
import {useChatStore} from "@/store/pinia";
import {logoutFunction} from "@/common/utils";
import refreshToken from "@/common/utils/refreshToken";
import {ElMessageBox} from "element-plus";
import {getFriendReq, getFriendList} from "@/api/addressBook"
import './ipcRender/ipcRenderGroupUser'
import './ipcRender/ipcRenderImg'
import './ipcRender/ipcRenderChat'
import i18n from '@/i18n/index';
const $t = i18n.global.t;

// 监听置顶消息的 socket 推送（其他群友的操作）
ipcRenderer.on('pin-message-update', async (event, data) => {
    try {
        const chatStore = useChatStore();
        // 只处理当前群组的置顶消息（统一转换为字符串比较）
        if (String(chatStore.nowSession?.thirdID) !== String(data.groupId)) {
            return;
        }
        
        if (data.pinType === 1) {
            // 置顶消息
            const newPinnedMsg = {
                groupId: data.groupId,
                messageId: data.messageId,
                messageContent: data.messageContent,
                operatorId: data.operatorId,
                targetUserId: data.targetUserId,
                operationTime: Date.now(),
                pinId: data.pinId || ''  // 添加 pinId
            };

            // 清理已移除标记，避免刷新时过滤掉新置顶
            chatStore.restorePinnedMessage?.(data.groupId, data.messageId, data.pinId);

            const matchesPinnedItem = (item) => {
                const messageId = String(item.messageId);
                const pinId = String(item.pinId || '');
                const dataMessageId = String(data.messageId);
                const dataPinId = String(data.pinId || '');
                return messageId === dataMessageId || messageId === dataPinId || pinId === dataMessageId || pinId === dataPinId;
            };
            
            // 检查是否已存在
            const exists = chatStore.pinnedMessages.some(matchesPinnedItem);
            if (!exists) {
                chatStore.pinnedMessages.push(newPinnedMsg);
            } else {
                // 如果已存在，更新 pinId（因为接口返回的数据可能没有 pinId）
                const index = chatStore.pinnedMessages.findIndex(matchesPinnedItem);
                if (index !== -1) {
                    chatStore.pinnedMessages[index].pinId = data.pinId;
                }
            }
            while (chatStore.pinnedMessages.length > 5) {
                chatStore.pinnedMessages.shift();
            }
        } else if (data.pinType === 2) {
            // 移除置顶
            // 先检查是否是用户已读移除的
            const isReadByUser = chatStore.readPinnedMessageIds?.has?.(data.messageId) || false;
            
            // 只在需要时才查找列表，避免不必要的响应式触发
            const index = chatStore.pinnedMessages.findIndex(item => {
                const messageId = String(item.messageId);
                const pinId = String(item.pinId || '');
                const dataMessageId = String(data.messageId);
                const dataPinId = String(data.pinId || '');
                return messageId === dataMessageId || messageId === dataPinId || pinId === dataMessageId || pinId === dataPinId;
            });
            
            if (index !== -1) {
                // 消息在列表中，正常移除
                chatStore.pinnedMessages.splice(index, 1);
                chatStore.markPinnedRemoved?.(data.groupId, data.messageId, data.pinId);
            } else if (isReadByUser) {
                // 消息不在列表中，且是用户已读移除的，通知主进程不要显示提示
                ipcRenderer.send('pin-message-already-removed', {
                    groupId: data.groupId,
                    messageId: data.messageId,
                    clientMessageId: data.clientMessageId
                });
                // 清理已读记录
                chatStore.readPinnedMessageIds?.delete?.(data.messageId);
            } else {
                // 消息不在列表中，且不是用户已读的，直接忽略，不做任何操作
                return;
            }
        }
    } catch (error) {
        console.error('❌ pin-message-update 事件处理出错:', error);
    }
});

ipcRenderer.on('avatar-downloaded', (evet, name) => {
    const store = useChatStore();
    store.updateAvatarList.add(name);
    // 更新头像图片版本号
    store.setAvatarImgV(name);
    setTimeout(()=>{
        store.updateAvatarList.delete(name);
    },1000)
})

ipcRenderer.on("getGroupInfo", async (event, data) => {
    const userInfo = await getUserInfo();
    const reData = {
        userId: userInfo.id,
        groupId: data,
    };
    const groupInfoObj = await useAsyncData("groupGroupInfo", reData);
    ipcRenderer.send("groupInfoResult", groupInfoObj.content.groupInfo);
});
ipcRenderer.on("updateFriendList", async (event, data) => {
    // await getFriendList()
    await getFriendList({isSync: true})
    ipcRenderer.send("updateFriendListResult", "success");
})

/**
 * 渲染进程中监听session列表, 更新pinaia中的sessionList
 */
// 防抖更新会话列表，避免批量消息触发左侧频繁重排闪动
let __notifySessionTimer = null;
let __pendingSessionData = null;
ipcRenderer.on("notifyRendererSession", (event, data) => {
    const chatStore = useChatStore();
    __pendingSessionData = data;
    if (__notifySessionTimer) clearTimeout(__notifySessionTimer);
    __notifySessionTimer = setTimeout(() => {
        chatStore.setSessionList(__pendingSessionData);
        __pendingSessionData = null;
        __notifySessionTimer = null;
    }, 120);
});

ipcRenderer.on("changeNowSession",(e,data)=>{
  const chatStore = useChatStore();
  chatStore.changeNowSession(data);
})

ipcRenderer.on("refreshToken", async () => {
    // 发送请求刷新访问令牌
    const refreshTokenObj = await refreshToken();
    if (refreshTokenObj.type === 1) {
        ipcRenderer.send("refreshTokenResult", refreshTokenObj);
    } else if (refreshTokenObj.type === 0) {
        logoutFunction();
    } else if (refreshTokenObj.type === 2) {
        ipcRenderer.send("refreshTokenResult", refreshTokenObj);
    }
});

ipcRenderer.on("send-friend-request", async () => {
    await getFriendReq()
});

let hasAlerted = false; // 标志变量，初始为 false
ipcRenderer.on("other-device-login", () => {
    if (!hasAlerted) { // 检查是否已经弹出过警告框
        hasAlerted = true; // 设置为 true，表示已经弹出过
        ElMessageBox.alert(
            $t('message.other.logoutWarnTips'),
            $t('message.other.logoutWarnTitle'),
            {
                confirmButtonText: $t('message.other.logoutWarnConfirm'),
                type: "warning",
                callback: () => {
                    logoutFunction();
                    hasAlerted = false; // 在用户确认后重置标志，以便下次可以再次弹出
                },
            }
        );
    }
});

async function sendMessage(data) {
    if (data?.messageType === 69) {
        console.log('[ipcRendererEvents.sendMessage] input', {
            messageType: data.messageType,
            chartType: data.chartType,
            targetID: data.targetID,
            isReStart: data.isReStart,
            clientMessageId: data?.messageBody?.clientMessageId,
            messageContentType: typeof data?.messageBody?.messageContent,
        });
    }
    let sendData;
    switch (data.messageType) {
        case 15:
            sendData = {
                ...data,
                msgID: data.msgID || messageIdGenerator(),
            }
            break;
        case 0:
            sendData = {
                messageType: data.messageType,
                chartType: data.chartType,
                msgID: data.msgID || messageIdGenerator(),
                msgContent: data.msgContent,
                targetID: data.targetID,
                disturbSetting: data.disturbSetting,
                isTop: data.isTop, //是否置顶
                isReStart: data.isReStart, //是否重发
                msgState: data.msgState
                // messageBody: {
                //   callNameList:JSON.stringify(data.messageBody.callNameList),
                //   callIdList:JSON.stringify(data.messageBody.callIdList),
                // },
            };
            if (data.messageBody) {
                sendData.messageBody = {
                    callNameList: JSON.stringify(data.messageBody.callNameList) || [], // 确保 callNameList 存在
                    callIdList: JSON.stringify(data.messageBody.callIdList) || [], // 确保 callIdList 存在
                };
            }
            break;
        case 1:
            sendData = {
                messageType: data.messageType,
                chartType: data.chartType,
                targetID: data.targetID,
                localUrl: data.localUrl,
                disturbSetting: data.disturbSetting,
                isTop: data.isTop, //是否置顶
                msgState: data.msgState,
                messageBody: {
                    ...data.messageBody,
                },
            };
            break;
        case 2:
            // sendVoiceMsg(data)
            break;
        case 3:
            // sendVideoMsg(data)
            break;
        case 4:
            // sendRedPacketMsg(data)
            break;
        case 5:
            sendData = {
                messageType: data.messageType,
                chartType: data.chartType,
                targetID: data.targetID,
                disturbSetting: data.disturbSetting,
                isTop: data.isTop, //是否置顶
                msgState: data.msgState,
                messageBody: {
                    ...data.messageBody,
                },
            };
            // sendFileMsg(data)
            break;
        case 9:
            sendData = {
                messageType: data.messageType,
                disturbSetting: data.disturbSetting,
                isTop: data.isTop, //是否置顶
                msgID: messageIdGenerator(),
                targetID: data.targetID,
                chartType: data.chartType,
                chatData: JSON.parse(JSON.stringify(data.chatData)),
                msgState: data.msgState,
            };
            break;
        case 11:
            sendData = {
                messageType: 0,
                chartType: data.chartType,
                msgID: messageIdGenerator(),
                msgContent: data.msgContent,
                targetID: data.targetID,
                msgState: data.msgState,
                messageBody: {
                    ...data.messageBody,
                },
            };
            break;
        case 13:
            sendData = {
                ...data,
                msgState: data.msgState,
            };
            break;
        case 21:
            sendData = {
                ...data,
                msgID: messageIdGenerator(),
            };
            break;
        // 引用消息
        case 25:
            const {callIdList, callNameList, ...otherMessageBody} = data.messageBody
            sendData = {
                messageType: data.messageType,
                disturbSetting: data.disturbSetting,
                isTop: data.isTop, //是否置顶
                chartType: data.chartType,
                msgID: data.clientMsgID || messageIdGenerator(),
                msgContent: data.msgContent,
                targetID: data.targetID,
                msgState: data.msgState,
                messageBody: {
                    callIdList: JSON.stringify(callIdList),
                    callNameList: JSON.stringify(callNameList),
                    ...otherMessageBody,
                },
            };
            break;
        case 30:
            sendData = data;
            break;
        case 69:
            sendData = data;
            break;
        case 70:
            sendData = data;
            break;
        case 50:
            sendData = data;
            break;
        default:
            sendData = data;
            break;
    }
    if (data?.messageType === 69) {
        console.log('[ipcRendererEvents.sendMessage] sendData', {
            messageType: sendData?.messageType,
            chartType: sendData?.chartType,
            targetID: sendData?.targetID,
            isReStart: sendData?.isReStart,
            clientMessageId: sendData?.messageBody?.clientMessageId,
            messageContentType: typeof sendData?.messageBody?.messageContent,
        });
    }
    const payload = normalizeSendData(sendData);
    try {
        const res = await ipcRenderer.invoke("sendMessage", payload);
        if (data?.messageType === 69) {
            console.log('[ipcRendererEvents.sendMessage] invoke result', res);
        }
    } catch (error) {
        console.error('[ipcRendererEvents.sendMessage] invoke error', error);
    }
}

function normalizeSendData(sendData) {
    if (!sendData || typeof sendData !== 'object') return sendData;
    let normalized = sendData;
    try {
        normalized = JSON.parse(JSON.stringify(sendData));
    } catch (e) {
        normalized = { ...sendData };
    }
    if (normalized?.messageType === 69 && normalized?.messageBody?.thumbnailImagesPreview) {
        const preview = normalized.messageBody.thumbnailImagesPreview;
        if (!Array.isArray(preview)) {
            try {
                normalized.messageBody.thumbnailImagesPreview = JSON.parse(preview);
            } catch (e) {
                normalized.messageBody.thumbnailImagesPreview = [];
            }
        }
    }
    return normalized;
}


function changeSessionTable(data) {
    const ipcData = {
        thirdID: data.thirdID,
        unreadNum: 0,
    };
    ipcRenderer.send("changeSessionTable", ipcData);
}

function updateSessionTable(data) {
    ipcRenderer.send("changeSessionTable", data);
}

function changeSessionTableDist(data) {
    const ipcData = {
        thirdID: data.thirdID,
        disturbSetting: data.disturbSetting,
    };
    ipcRenderer.send("changeSessionTable2", ipcData);
}

async function addSessionColumn(data) {
    await ipcRenderer.invoke("addSessionColumn", data);
}

function deleteChatFromTable(data) {
    const chatStore = useChatStore();
    let ipcData = {
        thirdType: chatStore.nowSession.thirdType,
        thirdID: chatStore.nowSession.thirdID,
        msgID: data.clientMsgID,
    };
    ipcRenderer.send("delete-chat-from-table", ipcData);
}

// 更新左侧名称信息
function updateSessionobj(data) {
    ipcRenderer.send("update-sessionobj", {...data});
}

// 删除群聊天记录
function deleteSessionHistory(args) {
    ipcRenderer.send("delete-chat-all-from-table", {...args});
}

// 删除左侧会话
function deleteSessionGroud(args) {
    ipcRenderer.send("delete-session-group", {...args});
}

function getSessionList() {
    ipcRenderer.send("get-session-list");
}

export {
    sendMessage,
    changeSessionTable,
    deleteChatFromTable,
    updateSessionobj,
    deleteSessionHistory,
    deleteSessionGroud,
    changeSessionTableDist,
    addSessionColumn,
    updateSessionTable,
    getSessionList,
};
