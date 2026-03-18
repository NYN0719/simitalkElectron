import GroupUserManager from "../SQLite/groupUserManager"
import {notifyRenderer,notifySearchWindow} from '../ipcMain/ipcMainEvents'
import {pinyin,match} from 'pinyin-pro';
import {initFriendList, initGroupList, matchPinYin} from "./utils";
import {GroupResultUserInfo, GroupSearchResult, HistoryResult, SearchDetailsParams} from "./types";
import {getDatabaseConnection} from "../SQLite/SQLiteUtils";
import {store} from "../ele-store";
import { useAsyncData } from "../http/index";
import { MESSAGETYPE } from "../constant";
import { getLocalLanguage } from "../utils/i18n";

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
    let result = friendList?.filter(item => {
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

    // 官方 SimiTalk 账号支持搜索，命中时置于联系人第一位
    try {
        const systemConfig = store.get('systemNoticeConfig') || {};
        const locale = getLocalLanguage();
        const sysConf = systemConfig[locale] || systemConfig['zh_CN'] || null;
        if (sysConf) {
            const sysName: string = sysConf.name || '';
            let sysMatch = false;
            let highLight: { start: number; length: number } | null = null;

            const directIdx = sysName.indexOf(searchText);
            if (directIdx > -1) {
                sysMatch = true;
                highLight = { start: directIdx, length: searchText.length };
            }
            if (!sysMatch && sysName) {
                const matchResult = match(sysName, searchText, { continuous: true });
                if (matchResult) {
                    sysMatch = true;
                    highLight = { start: matchResult[0], length: (matchResult as number[]).length };
                }
            }
            if (sysMatch) {
                const sysEntry = {
                    userId: 'system',
                    markName: sysName,
                    userNick: sysName,
                    userHeadUrl: sysConf.head_url || '',
                    iconUrl: sysConf.iconUrl || '',
                    highLight,
                    matchType: 'markName',
                    isSystem: true,
                };
                result = [sysEntry, ...(result || [])];
            }
        }
    } catch (sysErr) {
        console.error('searchFriends system entry error', sysErr);
    }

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

        const textType = MESSAGETYPE.TEXT;
        const fileType = MESSAGETYPE.FILE;
        const quoteType = MESSAGETYPE.QUOTE;
        const sysForwardType = MESSAGETYPE.SYSTEM_FORWARD;
        const allowedTypesSql = `${textType},${fileType},${quoteType},${sysForwardType}`;

        // 这里的 friendIds 表示：搜索词命中了联系人昵称/备注名时，需要把该联系人(及其在群里的发言)纳入聊天记录匹配范围
        const friendIds: number[] = [];
        for (const friend of friendList) {
            const markName = friend?.markName || '';
            const userNick = friend?.userNick || '';
            if (markName.indexOf(searchText) > -1 || userNick.indexOf(searchText) > -1) {
                const id = Number(friend.userId);
                if (!Number.isNaN(id)) friendIds.push(id);
            }
        }

        const friendIdsSql = friendIds.length ? friendIds.join(',') : '';
        const likeSql = `'%${escapedLower}%'`;

        const friendContentMatch = `(msgType IN (${allowedTypesSql}) AND LOWER(msgContent) LIKE ${likeSql})`;
        const friendNameMatch = friendIds.length
            ? `(
                sessionID IN (${friendIdsSql})
                AND senderID = sessionID
                AND (
                  msgType = ${textType}
                  OR (msgType IN (${fileType},${quoteType},${sysForwardType}) AND LOWER(msgContent) LIKE ${likeSql})
                )
            )`
            : '';

        const friendWhere = friendNameMatch
            ? `(${friendContentMatch} OR ${friendNameMatch})`
            : `(${friendContentMatch})`;

        const friendCountsSql = `
            SELECT sessionID, ID, msgContent, msgType, senderUserMarkName as markName
            FROM msgTable
            WHERE chatType = 0 AND ${friendWhere}
        `;

        const groupContentMatch = `(msg.msgType IN (${allowedTypesSql}) AND LOWER(msg.msgContent) LIKE ${likeSql})`;
        const groupUserMatchBase = `(
            LOWER(COALESCE(gu.userNick,'')) LIKE ${likeSql}
            OR LOWER(COALESCE(gu.userMarkName,'')) LIKE ${likeSql}
            ${friendIds.length ? ` OR gu.userId IN (${friendIdsSql})` : ''}
        )`;
        // 复用旧逻辑：当命中群成员昵称/备注/好友ID时，统计该成员的文本消息全部计入；文件/引用消息仅在内容命中时计入
        const groupUserMsgMatch = `(
            msg.msgType = ${textType}
            OR (msg.msgType IN (${fileType},${quoteType},${sysForwardType}) AND LOWER(msg.msgContent) LIKE ${likeSql})
        )`;
        const groupUserMatch = `(${groupUserMatchBase} AND ${groupUserMsgMatch})`;

        const groupCountsSql = `
            SELECT msg.sessionID as sessionID, msg.ID, msg.msgContent, msg.msgType, msg.senderUserMarkName as markName
            FROM msgTable msg
            LEFT JOIN groupUserTable gu
              ON msg.senderId = gu.userId AND gu.groupId = msg.sessionID
            WHERE msg.chatType = 1 AND (${groupContentMatch} OR ${groupUserMatch})
        `;

        const systemAllSql = `
            SELECT ID, msgContent, msgType
            FROM msgTable
            WHERE sessionID = 'system'
            AND LOWER(msgContent) LIKE ${likeSql}
        `;

        const [friendRows, groupRows, systemAllRows] = await Promise.all([
            asyncSql(db, friendCountsSql, 'all'),
            asyncSql(db, groupCountsSql, 'all'),
            asyncSql(db, systemAllSql, 'all'),
        ]);

        // 用 filterMsgType 精确过滤后按 sessionID 计数，确保和详情列表一致
        const friendCountMap = new Map<number, number>();
        for (const row of (friendRows || [])) {
            if (!filterMsgType(row, searchText)) continue;
            const id = Number(row.sessionID);
            if (!Number.isNaN(id)) friendCountMap.set(id, (friendCountMap.get(id) || 0) + 1);
        }

        const groupCountMap = new Map<number, number>();
        const groupSeenIds = new Set<string>();
        for (const row of (groupRows || [])) {
            // LEFT JOIN 可能产生重复行，按 ID 去重
            const key = `${row.sessionID}-${row.ID}`;
            if (groupSeenIds.has(key)) continue;
            groupSeenIds.add(key);
            if (!filterMsgType(row, searchText)) continue;
            const id = Number(row.sessionID);
            if (!Number.isNaN(id)) groupCountMap.set(id, (groupCountMap.get(id) || 0) + 1);
        }

        // 复用 filterMsgType 做精确计数，确保和详情列表一致
        let systemCount = 0;
        for (const row of (systemAllRows || [])) {
            if (filterMsgType(row, searchText)) systemCount++;
        }

        const result: HistoryResult[] = [];
        for (const friend of friendList) {
            const id = Number(friend.userId);
            const cnt = friendCountMap.get(id);
            if (!cnt) continue;
            result.push({
                type: 'friend',
                avatar: friend.userHeadUrl,
                id: friend.userId,
                nickName: friend.userNick,
                markName: friend.markName,
                count: cnt,
            } as HistoryResult);
        }

        for (const group of groupList) {
            const id = Number(group.id);
            const cnt = groupCountMap.get(id);
            if (!cnt) continue;
            result.push({
                type: 'group',
                avatar: group.groupHeadUrl,
                id: group.id,
                nickName: group.groupName,
                markName: group.groupName,
                count: cnt,
            } as HistoryResult);
        }

        // 系统通知（官方账号）内容搜索
        if (systemCount > 0) {
            try {
                const systemConfig = store.get('systemNoticeConfig') || {};
                const locale = getLocalLanguage();
                const sysConf = systemConfig[locale] || systemConfig['zh_CN'] || null;
                if (sysConf) {
                    result.unshift({
                        type: 'system',
                        avatar: sysConf.head_url || '',
                        id: 'system',
                        nickName: sysConf.name || 'SimiTalk',
                        markName: sysConf.name || 'SimiTalk',
                        count: systemCount,
                        isSystem: true,
                    } as any);
                }
            } catch (sysErr) {
                console.error('searchChatHistory system entry error', sysErr);
            }
        }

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
        currentUser = (store.get("state") as any)?.userInfo;
        
    if(data.type === "system") {
        const escapedLower = escapeSqlLike(data.searchText.toLowerCase());
        sql = `SELECT * FROM msgTable WHERE sessionID = 'system' AND LOWER(msgContent) LIKE '%${escapedLower}%' ORDER BY msgTime DESC;`;
    } else if(data.type === "group") {
        const friendIds:number[] = [];
        for(const friend of friendList) {
            if(friend.markName.indexOf(data.searchText) > -1 || friend.userNick.indexOf(data.searchText) > -1) {
                friendIds.push(friend.userId);
            }
        }
        // 详情列表需要返回 msgTime/clientMsgID 等字段给渲染层使用
        sql = getGroupSearchDetailsSql(data.id, friendIds, data.searchText);
    }else{
        
        const friendList: any[] = await initFriendList();
        const friend = friendList.find(f=> f.userId === data.id);
        const escapedFriend = escapeSqlLike(data.searchText.toLowerCase());
        if(friend.markName.indexOf(data.searchText) > -1 || friend.userNick.indexOf(data.searchText) > -1) {
            sql = `SELECT * FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND (senderID = ${data.id} OR LOWER(msgContent) LIKE '%${escapedFriend}%') ORDER BY msgTime DESC;`
        }else{
            sql = `SELECT * FROM msgTable WHERE chatType = 0 AND sessionID = ${friend.userId} AND LOWER(msgContent) LIKE '%${escapedFriend}%' ORDER BY msgTime DESC;`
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
            }else if(data.type === "system"){
                const systemConfig = store.get('systemNoticeConfig') || {};
                const locale = getLocalLanguage();
                const sysConf = (systemConfig[locale] || systemConfig['zh_CN'] || {}) as any;
                item.userInfo = {
                    userId: 'system',
                    avatar: sysConf.head_url || '',
                    userNick: sysConf.name || 'SimiTalk',
                    markName: sysConf.name || 'SimiTalk',
                    iconUrl: sysConf.iconUrl || '',
                    isSystem: true,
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

function getGroupSearchDetailsSql(groupId, friendIds, searchText) {
    const escapedLower = escapeSqlLike(searchText.toLowerCase());
    const friendIdsSql = Array.isArray(friendIds) && friendIds.length ? friendIds.join(',') : '-1';
    return `
        SELECT DISTINCT msg.*
        FROM msgTable msg
        INNER JOIN groupUserTable gu
        ON msg.senderId = gu.userId
        WHERE msg.sessionID = ${groupId} AND msg.chatType = 1 AND gu.groupId = ${groupId} AND (
            LOWER(msg.msgContent) LIKE '%${escapedLower}%'
            OR LOWER(gu.userNick) like '%${escapedLower}%'
            OR gu.userId IN (${friendIdsSql})
        )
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
        if(chatItem.msgType === MESSAGETYPE.SYSTEM_FORWARD || chatItem.msgType === 100){
            const lowerSearch = searchText.toLowerCase();
            let parsed = obj;
            // 兼容 double-stringify：messageContent 可能是字符串再 JSON.parse 一次
            if (typeof parsed === 'string') {
                try { parsed = JSON.parse(parsed); } catch { /* ignore */ }
            }
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                // msgContent 是按语言嵌套的结构 { zh_cn: { title, mainBody }, english: { ... }, ... }
                // 只搜索当前用户语言对应的字段，避免跨语言误匹配
                const localeToKey: Record<string, string> = {
                    zh_CN: 'zh_cn', en_US: 'english', zh_TW: 'zh_hk', ru: 'ru',
                };
                const currentLocale = getLocalLanguage();
                const contentKey = localeToKey[currentLocale] || 'zh_cn';
                const localeContent = parsed[contentKey] || parsed['zh_cn'] || parsed;
                if (localeContent && typeof localeContent === 'object' && !Array.isArray(localeContent)) {
                    const title = (localeContent.title || '').toLowerCase();
                    const mainBody = (localeContent.mainBody || '').toLowerCase();
                    if (title.indexOf(lowerSearch) > -1 || mainBody.indexOf(lowerSearch) > -1) {
                        return true;
                    }
                }
                // 兼容扁平结构（无语言嵌套）
                const title = (parsed.title || '').toLowerCase();
                const mainBody = (parsed.mainBody || '').toLowerCase();
                if (title.indexOf(lowerSearch) > -1 || mainBody.indexOf(lowerSearch) > -1) {
                    return true;
                }
            }
            return false;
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