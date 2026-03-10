/*
 * @Author: your name
 * @Date: 2024-11-25 16:20:30
 * @LastEditTime: 2024-11-25 16:50:02
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/socket/messageQueue.js
 */

import { OBJECTTYPE as MESSAGE, OBJECTTYPE } from "../constant";
import { handleFirendMessage, handleGroupMessage, handleChatMessage, handleChatRevokeMessage, telMessage, getAllUnreadMessages } from '../handleMessage'
import { notifyRenderer, sendRefreshToken } from "../ipcMain/ipcMainEvents";
import { batchUpdateSessionStatus, batchUpdateTopOrDisturb } from "../utils/session";
import { getAllHistoryChatResult, getHistoryChatResult } from "../ipcMain/ipcMainChat";
import changeMsgState from "../handleMessage/changeMsgState";
import { messageStatusManager } from "../index";
import { sendMsg } from './index'
const revokeMap = new Map()
import notification from "../utils/notification";
import { platform } from "os";
import ChatManager from "../SQLite/chatManager";
import { updateDataChat } from "../ipcMain/ipcMainChat";
import { getI18nMainPath } from "../utils/i18n";
import { userStore } from '../ipcMain/ipcMainUserStore'
import { handleSystemNoticeMessage } from "../ipcMain/ipcMainSystemNotice";
import { closeOtherWindow } from "../utils";
import { insertLocalMessage } from "../localMessage";
import { LOCALMESSAGE } from "../constant";
export default class MessageQueue {
    queue = new Set()
    isRunning = false
    timeout = 60
    timeoutId = null

    reset() {
        this.queue.clear();
        this.isRunning = false;
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
    }

    push(message) {
        this.queue.add(message);
        this.run();
    }

    async run() {
        if (this.isRunning) return;

        const message = this.queue.values().next().value;
        if (!message) {
            this.isRunning = false;
            return;
        }

        this.isRunning = true;

        // 设置超时处理
        this.timeoutId = setTimeout(() => {
            if (this.queue.has(message)) {
                this.queue.delete(message);
                console.warn(`消息处理超时，已删除消息: `, message);
                this.isRunning = false;
                // 继续处理下一条消息
                this.run();
            }
        }, this.timeout * 1000);

        try {
            await this.handleMessage(message);
        } catch (err) {
            console.error('消息队列 handleMessage error', err);
        } finally {
            this.queue.delete(message);
            clearTimeout(this.timeoutId);
            this.isRunning = false;

            // 如果队列中还有消息，继续处理
            if (this.queue.size > 0) {
                this.run();
            }
        }
    }

    async handleMessage(message) {
        if (Number(message.objectType) !== 100) {
            console.log("ws message objectType:", message.objectType)
        }
        switch (Number(message.objectType)) {
            case OBJECTTYPE.HEART:
                // 100代表心跳
                break
            case OBJECTTYPE.ONLINE:
                // 5代表上线
                //可以在这里运行初始化代码
                break
            case OBJECTTYPE.OFFLINE:
                break
            case OBJECTTYPE.CHAT:
                console.log("ws message.chat:", `sendUserId:${message.sendUserId},
                    groupId:${message.groupId},
                    time:${message.msgTime},
                    clientMessageId:${message.messageBody.clientMessageId},
                    messageType:${message.messageType},
                    `)
                // if(platform() === "darwin") {
                //     notification.processMessage(message)
                // }

                // 检测邀请横幅提示消息
                if (Number(message.chartType) === 1 && Number(message.messageType) === 28) {

                    // 通知渲染进程显示邀请横幅（权限检查在渲染进程中进行）
                    await notifyRenderer('group-invite-banner', {
                        groupId: message.groupId,
                        sendUserId: message.sendUserId,
                        userIdList: message.messageBody?.userIdList || [],
                        messageId: message.messageBody?.messageId,
                        messageBody: message.messageBody,
                        ...message
                    });
                }
                // 1代表聊天
                await handleChatMessage(message)
                // 消息比撤回慢，需要处理撤回消息
                if (revokeMap.has(message.messageBody.clientMessageId)) {
                    await handleChatRevokeMessage(revokeMap.get(message.messageBody.clientMessageId))
                    revokeMap.delete(message.messageBody.clientMessageId)
                }
                break
            case OBJECTTYPE.REVOKE:
                // 2代表撤回
                if (message.messageBody.withdrawMessageId) {
                    revokeMap.set(message.messageBody.withdrawMessageId, message)
                }
                await handleChatRevokeMessage(message)
                break
            case OBJECTTYPE.SENDMSGCALLBACK:
                // console.log('代表发送消息回执 :', message)

                // 3代表发送消息回执
                // 兼容：部分回执 clientMessageId/messageId 在 messageBody 内
                const callbackClientMessageId = message.clientMessageId || message?.messageBody?.clientMessageId;
                if (!callbackClientMessageId) {
                    return;
                }
                const normalizedCallback = {
                    ...message,
                    clientMessageId: callbackClientMessageId,
                    messageId: message.messageId || message?.messageBody?.messageId,
                    sendState: message.sendState ?? message?.messageBody?.sendState,
                    stateDescribe: message.stateDescribe ?? message?.messageBody?.stateDescribe,
                };

                if (messageStatusManager.hasMessage(callbackClientMessageId)) {
                    // 取出登记时的原始发送数据，补全上下文（chartType、friendUserId/groupId等）
                    const original = messageStatusManager.messages.get(callbackClientMessageId);
                    messageStatusManager.deleteMessage(callbackClientMessageId);
                    const merged = {
                        ...normalizedCallback,
                        chartType: normalizedCallback.chartType ?? original?.chartType,
                        friendUserId: normalizedCallback.friendUserId ?? original?.friendUserId,
                        groupId: normalizedCallback.groupId ?? original?.groupId,
                        clientTableId: normalizedCallback.clientTableId ?? original?.clientTableId,
                    };
                    // 351 删除 358 拉黑
                    if (normalizedCallback.sendState === '351' || normalizedCallback.sendState === '358') {
                        let sessionID = Number(merged.chartType) === 0 ? merged.friendUserId : merged.groupId;

                        if (normalizedCallback.sendState === '358') {
                            const messageText = getI18nMainPath('socket.messageQueue.banBlack')
                            notifyRenderer('global-message', messageText)
                        }

                        await ChatManager.updateChatData(merged.clientMessageId, sessionID, {
                            clientMsgID: merged.clientMessageId,
                            serverMsgID: merged.messageId,
                            msgState: 3,
                        });
                        updateDataChat({
                            thirdID: sessionID,
                            clientMsgID: merged.clientMessageId,
                            msgState: 3,
                        });
                        //滞后插入本地消息
                        if (normalizedCallback.sendState === '351') {
                            const listMap = await userStore.getState('sessionListMap') ?? {}
                            if (listMap[sessionID]) {
                                listMap[sessionID].isFriend = 0
                                userStore.updateState('sessionListMap', listMap)
                                insertLocalMessage({
                                    messageType: LOCALMESSAGE.NOT_FRIEND,
                                    sessionID: sessionID,
                                });
                            }
                        }
                    } else {
                        //根据好友ID确认修改的表名，消息Id修改消息发送状态 msgState  //消息状态  0原生  1  发送中  2 成功  3 失败
                        await changeMsgState(merged)
                    }

                } else {
                    console.log("消息回执未登记，直接应用成功状态:", normalizedCallback);
                    // 防御性处理：即使未登记，也根据回执直接更新为成功
                    await changeMsgState(normalizedCallback)
                }
                break
            case OBJECTTYPE.UNREADMSG:
                // console.log('------------未读:', message)
                // 0代表未读消息
                //处理群聊未读消息
                getAllUnreadMessages(message);
                return;
                if (message.unreadGroupList && message.unreadGroupList.length > 0) {
                    await handleGroupMessage(message.unreadGroupList, true)
                }
                // 处理私聊未读消息
                if (message.unreadFriendList && message.unreadFriendList.length > 0) {
                    await handleFirendMessage(message.unreadFriendList, true)
                }
                if (message.sortType === 'all') {
                    console.log('getAllHistoryChatResult')
                    await getAllHistoryChatResult()

                } else if (message.sortType === 'desc') {
                    console.log('getHistoryChatResult')
                    await getHistoryChatResult()
                }
                break
            case OBJECTTYPE.OTHERDEVICELOGIN:
                //通知渲染进程登录状态
                await notifyRenderer('other-device-login', {})
                closeOtherWindow()
                break
            case OBJECTTYPE.REFRESHTOKEN:
                //调用刷新token后再次发送消息
                await sendRefreshToken(message.msg).then((res) => {
                    sendMsg(res)
                })
                break
            case OBJECTTYPE.TELSERVICE:
                //处理电话业务
                console.log('ws message.TELSERVICE :', message)
                await telMessage(message)
                break
            case OBJECTTYPE.UPDATARISKUSERORGROUP:
                //更新风险用户或群  安全推到后端，后端再推到前端
                await notifyRenderer('refresh-risk-info', message)
                break
            case OBJECTTYPE.SESSION_SETTING_ALL:
                console.log('ws message.SESSION_SETTING_ALL')
                if (!message.userSettings) return;
                await batchUpdateSessionStatus(message.userSettings)
                break;
            case OBJECTTYPE.SESSION_SETTING_SINGLE:
                console.log('ws message.SESSION_SETTING_SINGLE')
                if (!message.changes || message.changes.length === 0) return;
                await batchUpdateTopOrDisturb(message.changes);
                break;
            case OBJECTTYPE.STATUS_READ:
                break;
            case OBJECTTYPE.SYSTEM_NOTICE:
                console.log('ws message.SYSTEM_NOTICE')
                await handleSystemNoticeMessage(message)
                break;
            case OBJECTTYPE.SUBSCRIPTION_NOTICE:
                console.log('订阅通知 :', message)
                // 通知渲染进程更新红点状态
                notifyRenderer('subscription-notice', message)
                break;
            default:
                // console.log('❌ 未处理的消息类型:', message.objectType);
                // console.log('❌ 消息内容:', JSON.stringify(message, null, 2));
                break
        }
    }
}