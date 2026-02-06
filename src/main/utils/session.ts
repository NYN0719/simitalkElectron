/**
 * 用户会话列表的相关操作
 */

import { store } from "../ele-store";
import { notifyRendererSession } from "../handleMessage/session";
import { sendMsg } from "../socket";
import SessionManager from '../SQLite/sessionManager'
import FriendManager from '../SQLite/friendManager'

type UserSessionSettings = {
    "disturbSetting": {
        "openDisturbFriends"?: number[],
        "openDisturbGroups"?: number[]
    },
    "topChatSetting": {
        "topChatGroups"?: number[],
        "topChatFriends"?: number[]
    }
}

type ChangeTopOrDisturbType = {
    /** 修改的属性名称 disturb：免打扰 topChat置顶 */
    "attributeName": "disturb" | "topChat" | "isSpecial", 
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
    updateLocalConfig([{
        attributeName: changedProperty.hasOwnProperty('isTop') ? 'topChat' : 'disturb',
        attributeValue: (changedProperty.isTop || changedProperty.disturbSetting) === 1 ? "1" : "0",
        targetId: sessionItem.thirdID,
        targetType: sessionItem.thirdType === 1 ? "group" : "friend"
    }])

    const sessionInfo = await SessionManager.getSessionByThirdID(sessionItem.thirdID);
    if (sessionInfo.length == 0) return;
    if(changedProperty.hasOwnProperty('isTop')){
        sessionInfo[0].isTop = changedProperty.isTop;
    }
    if(changedProperty.hasOwnProperty('disturbSetting')){
        sessionInfo[0].disturbSetting = changedProperty.disturbSetting;
    }
    await SessionManager.updateSessionByThirdID(sessionInfo[0].thirdID,sessionInfo[0])
    notifyRendererSession();
}

/**
 * 查询所有的会话列表，更新用户配置
 * @param userSessionSettiongs 
 */
export async function batchUpdateSessionStatus(userSessionSettiongs:UserSessionSettings){
    // 存储到本地
    store.set("userSessionSettiongs",userSessionSettiongs)
    const allSessions:SessionItemType[] = await SessionManager.getAllSessionsFromTable() as SessionItemType[];
    const topIds = new Set([...(userSessionSettiongs.topChatSetting.topChatGroups || []), ...(userSessionSettiongs.topChatSetting.topChatFriends || [])]);
    const disturbIds = new Set([...(userSessionSettiongs.disturbSetting.openDisturbGroups || []), ...(userSessionSettiongs.disturbSetting.openDisturbFriends || [])]);

    allSessions.forEach(session => {
        session.isTop = topIds.has(session.thirdID) ? 1 : 0;
        session.disturbSetting = disturbIds.has(session.thirdID) ? 1 : 0;

    });

    if (allSessions.length > 0) {
        await SessionManager.updateSessionsToTable(allSessions.map(item=> {
            return {
                thirdID: item.thirdID,
                isTop:item.isTop,
                disturbSetting: item.disturbSetting
            }
        }));
    }
    notifyRendererSession();
    console.log('update user session settings successfully');
}

export async function batchUpdateTopOrDisturb(changes:ChangeTopOrDisturbType[]){
    updateLocalConfig(changes);

    const friends:any = [];
    for(let change of changes){
        if(change.attributeName === "isSpecial"){
            const f = await FriendManager.getFriendByUserId(change.targetId);
            if(f){
                friends.push({
                    ...f,
                    isSpecial: change.attributeValue
                })
            }
        }
    }

    if(friends.length > 0){
        await FriendManager.batchInsertOrUpdateFriends(friends);
    }

    const ids = changes.map(item=> item.targetId);
    const sessions = await SessionManager.getSessionsByThirdIDs(ids);
    if(!sessions) return;
    sessions.forEach(session => {
        const change = changes.find(item=> item.targetId === session.thirdID);
        if(change?.attributeName === "disturb"){
            session.disturbSetting = change.attributeValue;
        }else if(change?.attributeName === "topChat"){
            session.isTop = change.attributeValue;
        }
    });
    await SessionManager.updateSessionsToTable(sessions);
    notifyRendererSession();
    
    console.log('update user session changes successfully');
}


function updateLocalConfig(changes:ChangeTopOrDisturbType[]){
    let local:UserSessionSettings = store.get('userSessionSettiongs');
    if(!local) local = initConfig();
    changes.forEach(change=>{
        if(change.attributeName === "disturb"){
            if(change.targetType === "friend"){
                if(change.attributeValue == "0"){
                    local.disturbSetting.openDisturbFriends = local.disturbSetting.openDisturbFriends?.filter(item=> item!=change.targetId)
                }else{
                    local.disturbSetting.openDisturbFriends?.push(change.targetId)
                }
            }else if(change.targetType === "group"){
                if(change.attributeValue == "0"){
                    local.disturbSetting.openDisturbGroups = local.disturbSetting.openDisturbGroups?.filter(item=> item!=change.targetId)
                }else{
                    local.disturbSetting.openDisturbGroups?.push(change.targetId)
                }
            }
        }else if(change.attributeName === "topChat"){
            if(change.targetType === "friend"){
                if(change.attributeValue == "0"){
                    local.topChatSetting.topChatFriends = local.topChatSetting.topChatFriends?.filter(item=> item!=change.targetId)
                }else{
                    local.topChatSetting.topChatFriends?.push(change.targetId)
                }
            }else if(change.targetType === "group"){
                if(change.attributeValue == "0"){
                    local.topChatSetting.topChatGroups = local.topChatSetting.topChatGroups?.filter(item=> item!=change.targetId)
                }else{
                    local.topChatSetting.topChatGroups?.push(change.targetId)
                }
            }
        }
    })
    store.set('userSessionSettiongs',local);
}

function initConfig(){
    const initData = {
        "disturbSetting": {
            "openDisturbFriends": [],
            "openDisturbGroups": []
        },
        "topChatSetting": {
            "topChatGroups": [],
            "topChatFriends": []
        }
    };
    store.set('userSessionSettiongs',initData );
    return initData;
}