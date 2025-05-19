import {getGroupUserByGroupIdFromTable} from "../SQLite/groupUserManager"
import {notifyRenderer} from '../ipcMain/ipcMainEvents'
import {pinyin} from 'pinyin-pro';
import {initFriendList, initGroupList, matchPinYin} from "./utils";
import {GroupResultUserInfo, GroupSearchResult, HistoryResult} from "./types";
import {getDatabaseConnection} from "../SQLite/SQLiteUtils";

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

    console.log(result);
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

async function searchChatHistory(searchText: string) {
    const groupList: any[] = await initGroupList();
    const friendList: any[] = await initFriendList();

    const db = getDatabaseConnection();
    const result:HistoryResult[] = [];

    for(const friend of friendList) {
        const sql = `SELECT COUNT(*) AS count FROM friend_msg_${friend.userId} WHERE msgContent LIKE '%${searchText}%';`
        const sqlResult = await asyncSql(db, sql);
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
        const sqlResult = await asyncSql(db, sql);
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


    notifyRenderer("search-result-group-counts", result)

}

function asyncSql(db,sql):any {
    return new Promise((resolve, reject) => {
        db.get(sql,[],function(err, results) {
            if (err) {
                reject(err);
            }else{
                resolve(results);
            }
        })
    })
}