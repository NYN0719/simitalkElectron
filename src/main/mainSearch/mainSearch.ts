import GroupUserManager from "../SQLite/groupUserManager.ts"
import {notifyRenderer,notifySearchWindow} from '../ipcMain/ipcMainEvents'
import {pinyin,match} from 'pinyin-pro';
import {initFriendList, initGroupList, matchPinYin} from "./utils";
import {GroupResultUserInfo, GroupSearchResult, HistoryResult, SearchDetailsParams} from "./types";
import {getDatabaseConnection} from "../SQLite/SQLiteUtils";
import {store} from "../ele-store";
import { useAsyncData } from "../http/index";
import { MESSAGETYPE } from "../constant";

export default function mainSearch(searchText: string, requestId?: number) {
    const meta = typeof requestId === 'number'
        ? { requestId, searchText }
        : undefined;
    searchFriends(searchText, meta);
    searchGroup(searchText, meta)
    searchChatHistory(searchText, '', meta);
}

async function searchFriends(searchText, meta?: { requestId: number; searchText: string }) {
    const friendList: any[] = await initFriendList();
    const result = friendList?.filter(item => {
        let searchIndex = item.markName.indexOf(searchText);
        if (searchIndex > -1) {
            item.highLight = {start: searchIndex, length: searchText.length};
            item.matchType = "markName";
            return true;
        }
        searchIndex = item.userNick.indexOf(searchText);
        if (searchIndex > -1) {
            item.highLight = {start: searchIndex, length: searchText.length};
            item.matchType = "userNick";
            return true;
        }
        if (item.markName) {
            const matchResult = match(item.markName,searchText,{ continuous: true });
            if (matchResult) {
                item.highLight = {start: matchResult[0], length: matchResult.length};
                item.matchType = "markName";
                return true;
            }
        }
        if (item.userNick) {
            const matchResult = match(item.userNick,searchText,{ continuous: true });
            if (matchResult) {
                item.highLight = {start: matchResult[0], length: matchResult.length};
                item.matchType = "userNick";
                return true;
            }
        }
        
        return false;
    })

    notifyRenderer(
        "search-result-friends",
        meta ? { ...meta, result } : result
    )
}

async function searchGroup(searchText, meta?: { requestId: number; searchText: string }) {
    const groupList: any[] = await initGroupList();

    const notmatchIds: number[] = [];
    let result = groupList.filter(item => {
        let searchIndex = item.groupName.indexOf(searchText);
        if (searchIndex > -1) {
            item.highLight = {start: searchIndex, length: searchText.length};
            return true;
        }
        if (item.groupName) {
            const matchResult = match(item.groupName,searchText,{ continuous: true });
            if (matchResult) {
                item.highLight = {start: matchResult[0], length: matchResult.length};
                return true;
            }
        }
        notmatchIds.push(item.id)
        return false;
    })
    if (notmatchIds.length) {
        const groupUserList = await searchGroupUsers(searchText, notmatchIds)

        // 合并搜索结果
        if (groupUserList.length > 0) {
            result = result.concat(groupUserList.map(item => {
                const group = groupList.find(g => g.id === item.groupId)
                return {
                    ...group,
                    ...item,
                    groupUserMatch: true,
                };
            }))
        }
    }

    notifyRenderer(
        "search-result-groups",
        meta ? { ...meta, result } : result
    )
}

/**
 * 搜索群组成员
 */
async function searchGroupUsers(searchText: string, groupIds: number[]) {
    const results: GroupSearchResult[] = [];
    for (let id of groupIds) {
        const users = await GroupUserManager.getGroupAllUsersByGroupId(id);
        if (users.length == 0) continue;
        for (let user of users) {

            const userInfo: GroupResultUserInfo = {
                highLight: { length: 0, start: 0 },
                userMarkName: user.userMarkName,
                userNick: user.userNick,
                matchType: "userMarkName"
            };
            let searchIndex,pinYin;
            if(userInfo.userMarkName){
                searchIndex = user.userMarkName.indexOf(searchText);
                //字符匹配
                if (searchIndex > -1) {
                    userInfo.highLight = {start: searchIndex, length: searchText.length};
                    results.push({groupId: id, userInfo})
                    break;
                }
                //拼音匹配
                const matchResult = match(userInfo.userMarkName,searchText,{ continuous: true });
                if (matchResult) {
                    userInfo.highLight = {start: matchResult[0], length: matchResult.length};;
                    results.push({groupId: id, userInfo})
                    break;
                }
            }

            searchIndex = user.userNick.indexOf(searchText);
            userInfo.matchType = "userNick";
            //字符匹配
            if (searchIndex > -1) {
                userInfo.highLight = {start: searchIndex, length: searchText.length};
                results.push({groupId: id, userInfo})
                break;
            }
            //拼音匹配
            const matchResult = match(userInfo.userNick,searchText,{ continuous: true });
            if (matchResult) {
                userInfo.highLight = {start: matchResult[0], length: matchResult.length};;
                results.push({groupId: id, userInfo})
                break;
            }
        }
    }

    return results;
}

/**
 *
 * @param searchText 搜索文本
 * @param source 窗口来源 0 主窗口，1搜索窗口
 */
export async function searchChatHistory(
    searchText: string,
    windowSource = '',
    meta?: { requestId: number; searchText: string }
) {
    const groupList: any[] = await initGroupList();
    const friendList: any[] = await initFriendList();

    const db = getDatabaseConnection();
    const result:HistoryResult[] = [];

    for(const friend of friendList) {
        let sql = '';
        if(friend.markName.indexOf(searchText) > -1 || friend.userNick.indexOf(searchText) > -1) {
            sql = `SELECT * FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND (senderID = ${friend.userId} OR LOWER(msgContent) LIKE '%${searchText.toLowerCase()}%');`
        }else{
            sql = `SELECT * FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND LOWER(msgContent) LIKE '%${searchText.toLowerCase()}%';`
        }
        let sqlResult = await asyncSql(db, sql,'all');
        sqlResult = sqlResult.filter(item=>filterMsgType(item,searchText));
        if(sqlResult.length && sqlResult.length > 0) {
            result.push({
                type: "friend",
                avatar: friend.userHeadUrl,
                id: friend.userId,
                nickName: friend.userNick,
                markName: friend.markName,
                count: sqlResult.length,
            });
        }
        
    }

    const friendIds:number[] = [];
    for(const friend of friendList) {
        if(friend.markName.indexOf(searchText) > -1 || friend.userNick.indexOf(searchText) > -1) {
            friendIds.push(friend.userId);
        }
    }

    for(const group of groupList) {
        const sql = getGroupSearchSql(group.id,friendIds,searchText);
        let sqlResult = await asyncSql(db, sql,'all');
        sqlResult = sqlResult.filter(item=>filterMsgType(item,searchText));
        if(sqlResult.length > 0) {
            result.push({
                type: "group",
                avatar: group.groupHeadUrl,
                id: group.id,
                nickName: group.groupName,
                markName: group.groupName,
                count: sqlResult.length,
            });
        }
    }

    switch (windowSource) {
        case "searchWindow":
            notifySearchWindow("search-result-history-counts", result)
            break;
        default:
            notifyRenderer(
                "search-result-history-counts",
                meta ? { ...meta, result } : result
            )
    }
}

export async function searchChatDetails(data:SearchDetailsParams) {
    const db = getDatabaseConnection();
    let sql:string,
        friendList:any[] = await initFriendList(),
        groupList:any[] = await initGroupList(),
        currentUser = store.get("state").userInfo;
        
    if(data.type === "group") {
        const friendIds:number[] = [];
        for(const friend of friendList) {
            if(friend.markName.indexOf(data.searchText) > -1 || friend.userNick.indexOf(data.searchText) > -1) {
                friendIds.push(friend.userId);
            }
        }
        sql = getGroupSearchSql(data.id,friendIds,data.searchText);
    }else{
        
        const friendList: any[] = await initFriendList();
        const friend = friendList.find(f=> f.userId === data.id);
        if(friend.markName.indexOf(data.searchText) > -1 || friend.userNick.indexOf(data.searchText) > -1) {
            sql = `SELECT * FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND (senderID = ${data.id} OR LOWER(msgContent) LIKE '%${data.searchText.toLowerCase()}%') ORDER BY msgTime DESC;`
        }else{
            sql = `SELECT * FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND LOWER(msgContent) LIKE '%${data.searchText.toLowerCase()}%' ORDER BY msgTime DESC;`
        }
        
    }
    let localData = await asyncSql(db, sql,'all');
    localData = localData.filter(item=>filterMsgType(item,data.searchText));

    let result = [],groupUserList:any[]=[];
    if(data.type === "group"){
        groupUserList = await getGroupUserList(data.id,currentUser.id);
    }

    result = localData.map(item=>{
        
        if(item.senderID === currentUser.id){
            item.userInfo = {
                userId: currentUser.id,
                avatar: currentUser.userHeadUrl,
                userNick: currentUser.userNick,
                markName: currentUser.markName,
            }
        }else{
            if(data.type === "friend") {
                const userInfo = friendList.find(f=> f.userId === item.senderID)
                item.userInfo = {
                    userId: userInfo.userId,
                    avatar: userInfo.userHeadUrl,
                    userNick: userInfo.userNick,
                    markName: userInfo.markName,
                }
            }else if(data.type === "group"){
                const groupUserInfo = groupUserList.find(f=> f.userId === item.senderID);
                const userInfo = friendList.find(f=> f.userId === item.senderID)

                item.userInfo = {
                    userId: groupUserInfo.userId,
                    avatar: groupUserInfo.userHeadUrl,
                    userNick: groupUserInfo.userNick,
                    markName: userInfo?userInfo.markName:null,
                }
            }
        }

        return item;
    })

    switch (data.windowSource) {
        case "searchWindow":
            notifySearchWindow("search-result-history-details", result)
            break;
        default:
            notifyRenderer("search-result-history-details", result)
    }
}

function asyncSql(db,sql,method='run'):any {
    return new Promise((resolve, reject) => {
        db[method](sql,[],function(err, results) {
            if (err) {
                console.log('sql error',sql);
                reject(err);
            }else{
                resolve(results);
            }
        })
    })
}

async function getGroupUserList(groupId,userId){
    let groupUserList = await GroupUserManager.getGroupAllUsersByGroupId(groupId);
    if(!groupUserList || groupUserList.length == 0){
        const res = await useAsyncData("groupGroupInfo", {
            userId: userId,
            groupId: groupId,
        })
        if (res.resultCode == 200) {
            groupUserList = res.content.groupInfo.userList || [];
        }else{
            groupUserList = [];
        }
    }
    return groupUserList;
}

function getGroupSearchSql(groupId,friendIds,searchText){
    return `
        SELECT DISTINCT gu.*, msg.*
        FROM msgTable msg
        INNER JOIN groupUserTable gu 
        ON msg.senderId = gu.userId
        WHERE msg.sessionID = ${groupId} AND msg.chatType = 1 AND gu.groupId = ${groupId} AND (LOWER(msg.msgContent) LIKE '%${searchText.toLowerCase()}%' OR LOWER(gu.userNick) like '%${searchText.toLowerCase()}%' OR gu.userId IN (${friendIds.join(',')}))
        ORDER BY msg.msgTime DESC
    `;
}

/**
 * 过滤消息类型
 * @param chatItem 
 * @param searchText 
 * @returns 
 */
function filterMsgType(chatItem,searchText){
    if(chatItem.markName && chatItem.markName.toLowerCase().indexOf(searchText.toLowerCase()) > -1){
        return true;
    }
    if(chatItem.msgType === MESSAGETYPE.TEXT){
        return true;
    }
    if(chatItem.msgType === MESSAGETYPE.REVOKE){
        return false;
    }
    try{
        const obj = JSON.parse(chatItem.msgContent);
        if(chatItem.msgType === MESSAGETYPE.FILE){
            if(obj.fileName.toLowerCase().indexOf(searchText.toLowerCase()) > -1){
                return true;
            }
        }
        if(chatItem.msgType === MESSAGETYPE.QUOTE){
            if(obj.text.toLowerCase().indexOf(searchText.toLowerCase()) > -1){
                return true;
            }
        }
    }catch (e) {
        // console.error("filterMsgType Error:", e, chatItem);
        return false
    }
    return false;
}

async function checkTableIsExist(tableName){
    const db = getDatabaseConnection();
    const sql = `SELECT * FROM sqlite_master WHERE type='table' AND name='${tableName}';`;
    const result = await asyncSql(db, sql,'all');
    return result.length > 0;
}