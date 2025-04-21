/**
 * 用户会话列表的相关操作
 */

import { store } from "../ele-store";
import { notifyRendererSession } from "../handleMessage/session";
import { sendMsg } from "../socket";
import { getSessionByThirIdFromTable, updateSessionToTable, updateSessionsToTable, getAllSessionData, getSessionsByThirIds } from "../SQLite/sessionSQLiteManager";

const userInfo = store.get(`state.userInfo`) as UserInfo;

type UserSessionSettings = {
    "disturbSetting": {
        "openDisturbFriends"?: number[],
        "openDisturbGroups"?: number[]
    },
    "topChatSetting": {
        "topChatGroups"?: number[],
        "topChatFriends"?: []
    }
}

type ChangeTopOrDisturbType = {
    /** 修改的属性名称 disturb：免打扰 topChat置顶 */
    "attributeName": "disturb" | "topChat", 
    /** 0关闭 1开启 */
    "attributeValue": "0" | "1", 
    /** 修改目标ID 例如群组ID/好友ID */
    "targetId": number, 
    /** 修改目标类型 friend：好友 group：群组 */
    "targetType": "friend" | "group", 
}

/**
 * 修改会话状态
 * @param sessionItem 会话对象
 * @param changedProperty 修改的属性对象
 * @returns null
 */
export async function changeSessionStatus(sessionItem:SessionItemType,changedProperty:SessionItemType) {
    const sessionInfo = await getSessionByThirIdFromTable(sessionItem.thirdID);
    if (sessionInfo.length == 0) return;
    if(changedProperty.hasOwnProperty('isTop')){
        sessionInfo[0].isTop = changedProperty.isTop;
    }
    if(changedProperty.hasOwnProperty('disturbSetting')){
        sessionInfo[0].disturbSetting = changedProperty.disturbSetting;
    }
    updateSessionToTable(sessionInfo[0]);
    notifyRendererSession();
}

/**
 * 查询所有的会话列表，更新用户配置
 * @param userSessionSettiongs 
 */
export async function batchUpdateSessionStatus(userSessionSettiongs:UserSessionSettings){
    const allSessions = await getAllSessionData();
    const topIds = new Set([...(userSessionSettiongs.topChatSetting.topChatGroups || []), ...(userSessionSettiongs.topChatSetting.topChatFriends || [])]);
    const disturbIds = new Set([...(userSessionSettiongs.disturbSetting.openDisturbGroups || []), ...(userSessionSettiongs.disturbSetting.openDisturbFriends || [])]);

    allSessions.forEach(session => {
        session.isTop = topIds.has(session.thirdID) ? 1 : 0;
        session.disturbSetting = disturbIds.has(session.thirdID) ? 1 : 0;
    });

    if (allSessions.length > 0) {
        await updateSessionsToTable(allSessions);
    }
    notifyRendererSession();
    console.log('update user session settings successfully');
}

export async function batchUpdateTopOrDisturb(changes:ChangeTopOrDisturbType[]){
    const ids = changes.map(item=> item.targetId);
    const sessions = await getSessionsByThirIds(ids);
    sessions.forEach(session => {
        const change = changes.find(item=> item.targetId === session.thirdID);
        if(change?.attributeName === "disturb"){
            session.disturbSetting = change.attributeValue;
        }else if(change?.attributeName === "topChat"){
            session.isTop = change.attributeValue;
        }
    });
    await updateSessionsToTable(sessions);
    notifyRendererSession();
    console.log('update user session changes successfully');
}
