import GroupUserManager from "../SQLite/groupUserManager.ts"
import {notifyRenderer,notifySearchWindow} from '../ipcMain/ipcMainEvents'
import {pinyin,match} from 'pinyin-pro';
import {initFriendList, initGroupList, matchPinYin} from "./utils";
import {GroupResultUserInfo, GroupSearchResult, HistoryResult, SearchDetailsParams} from "./types";
import {getDatabaseConnection} from "../SQLite/SQLiteUtils";
import {store} from "../ele-store";
import { useAsyncData } from "../http/index";
import { MESSAGETYPE } from "../constant";

export default async function mainSearch(searchText: string, requestId?: number) {
    const meta = typeof requestId === 'number'
        ? { requestId, searchText }
        : undefined;

    // 只初始化一次，避免重复读库导致卡顿
    const [friendList, groupList] = await Promise.all([
        initFriendList(),
        initGroupList(),
    ]);

    // 并行执行，且任何一个失败都不会阻塞其他结果的返回
    await Promise.allSettled([
        searchFriends(searchText, friendList as any[], meta),
        searchGroup(searchText, groupList as any[], meta),
        searchChatHistory(searchText, friendList as any[], groupList as any[], '', meta),
    ]);
}

function escapeSqlLike(text: string) {
    // 仅用于当前文件里拼接 SQL 的最小安全处理，避免单引号导致语法错误
    return String(text || '').replace(/'/g, "''");
}

async function mapLimit<T, R>(items: T[], limit: number, mapper: (item: T) => Promise<R>) {
    const results: R[] = new Array(items.length);
    let cursor = 0;
    const workers = Array.from({ length: Math.max(1, limit) }, async () => {
        while (true) {
            const index = cursor++;
            if (index >= items.length) break;
            results[index] = await mapper(items[index]);
        }
    });
    await Promise.all(workers);
    return results;
}

async function searchFriends(searchText, friendList: any[], meta?: { requestId: number; searchText: string }) {
    try {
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
    } catch (e) {
        console.error('searchFriends error', e);
        notifyRenderer(
            "search-result-friends",
            meta ? { ...meta, result: [] } : []
        )
    }
}

async function searchGroup(searchText, groupList: any[], meta?: { requestId: number; searchText: string }) {
    try {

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
    } catch (e) {
        console.error('searchGroup error', e);
        notifyRenderer(
            "search-result-groups",
            meta ? { ...meta, result: [] } : []
        )
    }
}

/**
 * 搜索群组成员
 */
async function searchGroupUsers(searchText: string, groupIds: number[]) {
    const likelyPinyin = /[a-zA-Z]/.test(searchText);
    if (!likelyPinyin) {
        const fast = await searchGroupUsersByLike(searchText, groupIds);
        if (fast.length > 0) return fast;
    }
    return await searchGroupUsersByScan(searchText, groupIds);
}

async function searchGroupUsersByLike(searchText: string, groupIds: number[]) {
    if (!groupIds.length) return [];
    const db = getDatabaseConnection();
    const escaped = escapeSqlLike(searchText.toLowerCase());
    const placeholders = groupIds.map(() => "?").join(",");
    const sql = `
        SELECT groupId, userMarkName, userNick
        FROM groupUserTable
        WHERE groupId IN (${placeholders})
          AND (
            LOWER(COALESCE(userMarkName,'')) LIKE '%${escaped}%'
            OR LOWER(COALESCE(userNick,'')) LIKE '%${escaped}%'
          )
        ORDER BY orderIndex ASC
    `;

    const rows: any[] = await asyncSql(db, sql, 'all', groupIds);
    const firstMatchByGroup = new Map<number, any>();
    for (const row of rows || []) {
        if (!firstMatchByGroup.has(row.groupId)) firstMatchByGroup.set(row.groupId, row);
    }

    const results: GroupSearchResult[] = [];
    for (const [groupId, row] of firstMatchByGroup.entries()) {
        const userMarkName = row.userMarkName;
        const userNick = row.userNick;
        const userInfo: GroupResultUserInfo = {
            highLight: { length: 0, start: 0 },
            userMarkName,
            userNick,
            matchType: "userMarkName",
        };

        if (userMarkName) {
            const index = userMarkName.indexOf(searchText);
            if (index > -1) {
                userInfo.highLight = { start: index, length: searchText.length };
                userInfo.matchType = "userMarkName";
                results.push({ groupId, userInfo });
                continue;
            }
            const matchResult = match(userMarkName, searchText, { continuous: true });
            if (matchResult) {
                userInfo.highLight = { start: matchResult[0], length: matchResult.length };
                userInfo.matchType = "userMarkName";
                results.push({ groupId, userInfo });
                continue;
            }
        }

        if (userNick) {
            const index = userNick.indexOf(searchText);
            if (index > -1) {
                userInfo.highLight = { start: index, length: searchText.length };
                userInfo.matchType = "userNick";
                results.push({ groupId, userInfo });
                continue;
            }
            const matchResult = match(userNick, searchText, { continuous: true });
            if (matchResult) {
                userInfo.highLight = { start: matchResult[0], length: matchResult.length };
                userInfo.matchType = "userNick";
                results.push({ groupId, userInfo });
                continue;
            }
        }
    }

    return results;
}

async function searchGroupUsersByScan(searchText: string, groupIds: number[]) {
    const results: GroupSearchResult[] = [];
    const limit = 6;

    await mapLimit(groupIds, limit, async (id) => {
        const users = await GroupUserManager.getGroupAllUsersByGroupId(id);
        if (!users || users.length === 0) return;
        for (const user of users) {
            const userInfo: GroupResultUserInfo = {
                highLight: { length: 0, start: 0 },
                userMarkName: user.userMarkName,
                userNick: user.userNick,
                matchType: "userMarkName",
            };

            if (userInfo.userMarkName) {
                let searchIndex = userInfo.userMarkName.indexOf(searchText);
                if (searchIndex > -1) {
                    userInfo.highLight = { start: searchIndex, length: searchText.length };
                    userInfo.matchType = "userMarkName";
                    results.push({ groupId: id, userInfo });
                    break;
                }
                const matchResult = match(userInfo.userMarkName, searchText, { continuous: true });
                if (matchResult) {
                    userInfo.highLight = { start: matchResult[0], length: matchResult.length };
                    userInfo.matchType = "userMarkName";
                    results.push({ groupId: id, userInfo });
                    break;
                }
            }

            if (userInfo.userNick) {
                let searchIndex = userInfo.userNick.indexOf(searchText);
                userInfo.matchType = "userNick";
                if (searchIndex > -1) {
                    userInfo.highLight = { start: searchIndex, length: searchText.length };
                    results.push({ groupId: id, userInfo });
                    break;
                }
                const matchResult = match(userInfo.userNick, searchText, { continuous: true });
                if (matchResult) {
                    userInfo.highLight = { start: matchResult[0], length: matchResult.length };
                    results.push({ groupId: id, userInfo });
                    break;
                }
            }
        }
    });

    return results;
}

/**
 *
 * @param searchText 搜索文本
 * @param source 窗口来源 0 主窗口，1搜索窗口
 */
export async function searchChatHistory(
    searchText: string,
    friendListOrWindowSource: any[] | string = '',
    groupListMaybe: any[] = [],
    windowSource = '',
    meta?: { requestId: number; searchText: string }
) {
    // 兼容旧签名：searchChatHistory(text, windowSource)
    let friendList: any[];
    let groupList: any[];
    let resolvedWindowSource = windowSource;
    if (typeof friendListOrWindowSource === 'string') {
        resolvedWindowSource = friendListOrWindowSource;
        friendList = await initFriendList();
        groupList = await initGroupList();
    } else {
        friendList = friendListOrWindowSource;
        groupList = groupListMaybe;
    }

    try {
    const escapedLower = escapeSqlLike(searchText.toLowerCase());

    const db = getDatabaseConnection();
    const result:HistoryResult[] = [];

    const friendTasks = await mapLimit(friendList, 6, async (friend) => {
        let sql = '';
        if(friend.markName.indexOf(searchText) > -1 || friend.userNick.indexOf(searchText) > -1) {
            sql = `SELECT senderID, msgType, msgContent FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND (senderID = ${friend.userId} OR LOWER(msgContent) LIKE '%${escapedLower}%');`
        }else{
            sql = `SELECT senderID, msgType, msgContent FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND LOWER(msgContent) LIKE '%${escapedLower}%';`
        }
        let sqlResult = await asyncSql(db, sql,'all');
        sqlResult = (sqlResult || []).filter(item=>filterMsgType(item,searchText));
        if(sqlResult.length > 0) {
            return {
                type: "friend",
                avatar: friend.userHeadUrl,
                id: friend.userId,
                nickName: friend.userNick,
                markName: friend.markName,
                count: sqlResult.length,
            } as HistoryResult;
        }
        return null;
    });
    for (const r of friendTasks) if (r) result.push(r);

    const friendIds:number[] = [];
    for(const friend of friendList) {
        if(friend.markName.indexOf(searchText) > -1 || friend.userNick.indexOf(searchText) > -1) {
            friendIds.push(friend.userId);
        }
    }

    const groupResults = await mapLimit(groupList, 3, async (group) => {
        const sql = getGroupSearchSql(group.id,friendIds,searchText);
        let sqlResult = await asyncSql(db, sql,'all');
        sqlResult = (sqlResult || []).filter(item=>filterMsgType(item,searchText));
        if(sqlResult.length > 0) {
            return {
                type: "group",
                avatar: group.groupHeadUrl,
                id: group.id,
                nickName: group.groupName,
                markName: group.groupName,
                count: sqlResult.length,
            } as HistoryResult;
        }
        return null;
    });
    for (const r of groupResults) if (r) result.push(r);

    switch (resolvedWindowSource) {
        case "searchWindow":
            notifySearchWindow("search-result-history-counts", result)
            break;
        default:
            notifyRenderer(
                "search-result-history-counts",
                meta ? { ...meta, result } : result
            )
    }
    } catch (e) {
        console.error('searchChatHistory error', e);
        const empty: any[] = [];
        switch (typeof friendListOrWindowSource === 'string' ? friendListOrWindowSource : windowSource) {
            case "searchWindow":
                notifySearchWindow("search-result-history-counts", empty)
                break;
            default:
                notifyRenderer(
                    "search-result-history-counts",
                    meta ? { ...meta, result: empty } : empty
                )
        }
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

function asyncSql(db,sql,method='run',params:any[]=[]):any {
    return new Promise((resolve, reject) => {
        db[method](sql,params,function(err, results) {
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
    const escapedLower = escapeSqlLike(searchText.toLowerCase());
    const friendIdsSql = Array.isArray(friendIds) && friendIds.length ? friendIds.join(',') : '-1';
    return `
        SELECT DISTINCT msg.senderID as senderID, msg.msgType as msgType, msg.msgContent as msgContent
        FROM msgTable msg
        INNER JOIN groupUserTable gu 
        ON msg.senderId = gu.userId
        WHERE msg.sessionID = ${groupId} AND msg.chatType = 1 AND gu.groupId = ${groupId} AND (LOWER(msg.msgContent) LIKE '%${escapedLower}%' OR LOWER(gu.userNick) like '%${escapedLower}%' OR gu.userId IN (${friendIdsSql}))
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