import {getGroupUserByGroupIdFromTable} from "../SQLite/groupUserManager"
import { notifyRenderer } from '../ipcMain/ipcMainEvents'


type GroupSearchResult = {
    groupId: number,
    userInfo: GroupResultUserInfo
}

type GroupResultUserInfo = {
    userNick: string,
    highlight: { start: number, length: number }
}

/**
 * 搜索群组成员
 * @param e
 * @param text
 */
export default async function searchGroupUsers(e, data: { text: string, groupIds: number[] }) {
    const results: GroupSearchResult[] = [];
    for (let id of data.groupIds) {
        const users = await getGroupUserByGroupIdFromTable(id);
        if (users.length == 0) continue;
        for (let user of users) {
            let searchIndex = user.userNick.indexOf(data.text);
            const userInfo: GroupResultUserInfo = {};
            if (searchIndex > -1) {
                userInfo.highLigh = {start: searchIndex, length: data.text.length};
                break;
            }
        }
    }

    notifyRenderer("searchGroupUserResult", results);
}