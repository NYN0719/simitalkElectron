import {getGroupUserByGroupIdFromTable} from "../SQLite/groupUserManager"
import {notifyRenderer,notifySearchWindow} from '../ipcMain/ipcMainEvents'
import {pinyin} from 'pinyin-pro';
import {initFriendList, initGroupList, matchPinYin} from "./utils";
import {GroupResultUserInfo, GroupSearchResult, HistoryResult, SearchDetailsParams} from "./types";
import {getDatabaseConnection} from "../SQLite/SQLiteUtils";
import {store} from "../ele-store";
import { useAsyncData } from "../http/index";

export default function mainSearch(searchText) {
    searchFriends(searchText);
    searchGroup(searchText)
    searchChatHistory(searchText);
}

async function searchFriends(searchText) {
    const friendList: any[] = await initFriendList();
    const result = friendList?.filter(item => {
        let searchIndex = item.userNick.indexOf(searchText);
        if (searchIndex > -1) {
            item.highLight = {start: searchIndex, length: searchText.length};
            return true;
        }
        if (item.pinYin) {
            const highLight = matchPinYin(searchText, item.pinYin);
            if (highLight) {
                item.highLight = highLight;
                return true;
            }
        }
        return false;
    })

    if (result.length > 0) {
        notifyRenderer("search-result-friends", result)
    }
}

async function searchGroup(searchText) {
    const groupList: any[] = await initGroupList();

    const notmatchIds: number[] = [];
    let result = groupList.filter(item => {
        let searchIndex = item.groupName.indexOf(searchText);
        if (searchIndex > -1) {
            item.highLight = {start: searchIndex, length: searchText.length};
            return true;
        }
        if (item.pinYin) {
            const highLight = matchPinYin(searchText, item.pinYin);
            if (highLight) {
                item.highLight = highLight;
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
    if (result.length > 0) {
        notifyRenderer("search-result-groups", result)
    }
}

/**
 * 搜索群组成员
 */
async function searchGroupUsers(searchText: string, groupIds: number[]) {
    const results: GroupSearchResult[] = [];
    for (let id of groupIds) {
        const users = await getGroupUserByGroupIdFromTable(id);
        if (users.length == 0) continue;
        for (let user of users) {
            let searchIndex = user.userNick.indexOf(searchText);
            const userInfo: GroupResultUserInfo = {highLight: {length: 0, start: 0}, userNick: ""};
            //字符匹配
            if (searchIndex > -1) {
                userInfo.userNick = user.userNick;
                userInfo.highLight = {start: searchIndex, length: searchText.length};
                results.push({groupId: id, userInfo})
                break;
            }
            //拼音匹配
            const pinYin = pinyin(user.userNick, {toneType: 'none', type: 'array'});
            if (pinYin) {
                const highLight = matchPinYin(searchText, pinYin);
                if (highLight) {
                    userInfo.userNick = user.userNick;
                    userInfo.highLight = highLight;
                    results.push({groupId: id, userInfo})
                    break;
                }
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
export async function searchChatHistory(searchText: string,windowSource='') {
    const groupList: any[] = await initGroupList();
    const friendList: any[] = await initFriendList();

    const db = getDatabaseConnection();
    const result:HistoryResult[] = [];

    for(const friend of friendList) {
        const sql = `SELECT COUNT(*) AS count FROM friend_msg_${friend.userId} WHERE msgContent LIKE '%${searchText}%';`
        const sqlResult = await asyncSql(db, sql,'get');
        if(sqlResult.count && sqlResult.count > 0) {
            result.push({
                type: "friend",
                avatar: friend.userHeadUrl,
                id: friend.userId,
                name: friend.markName,
                count: sqlResult.count,
            });
        }
    }

    for(const group of groupList) {
        const sql = `SELECT COUNT(*) AS count FROM groupChatTable_${group.id} WHERE msgContent LIKE '%${searchText}%';`
        const sqlResult = await asyncSql(db, sql,'get');
        if(sqlResult.count && sqlResult.count > 0) {
            result.push({
                type: "group",
                avatar: group.groupHeadUrl,
                id: group.id,
                name: group.groupName,
                count: sqlResult.count,
            });
        }
    }

    switch (windowSource) {
        case "searchWindow":
            notifySearchWindow("search-result-history-counts", result)
            break;
        default:
            notifyRenderer("search-result-history-counts", result)
    }
}

export async function searchChatDetails(data:SearchDetailsParams) {
    const db = getDatabaseConnection();
    let sql:string,
        friendList:any[] = await initFriendList(),
        groupList:any[] = await initGroupList(),
        currentUser = store.get("state").userInfo;
    if(data.type === "group") {
        sql = `SELECT * FROM groupChatTable_${data.id} WHERE LOWER(msgContent) LIKE '%${data.searchText.toLowerCase()}%';`
    }else{
        const friendList: any[] = await initFriendList();
        sql = `SELECT * FROM friend_msg_${data.id} WHERE LOWER(msgContent) LIKE '%${data.searchText.toLowerCase()}%';`
    }
    const localData = await asyncSql(db, sql,'all');

    let result = [],groupUserList:any[]=[];
    if(data.type === "group"){
        groupUserList = await getGroupUserList(data.id,currentUser.id);
    }

    result = localData.map(item=>{
        
        if(item.senderID === currentUser.id){
            item.userInfo = {
                avatar: currentUser.userHeadUrl,
                name: currentUser.userNick,
            }
        }else{
            if(data.type === "friend") {
                const userInfo = friendList.find(f=> f.userId === item.senderID)
                item.userInfo = {
                    avatar: userInfo.userHeadUrl,
                    name: userInfo.markName,
                }
            }else if(data.type === "group"){
                const userInfo = groupUserList.find(f=> f.userId === item.senderID)
                item.userInfo = {
                    avatar: userInfo.userHeadUrl,
                    name: userInfo.markName || userInfo.userNick,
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
                reject(err);
            }else{
                resolve(results);
            }
        })
    })
}

async function getGroupUserList(groupId,userId){
    let groupUserList = await getGroupUserByGroupIdFromTable(groupId);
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