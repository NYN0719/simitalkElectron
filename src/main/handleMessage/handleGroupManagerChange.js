import {getState} from "../ele-store";
import {getGroupUserByGroupIdFromTable} from "../SQLite/groupUserManager";
import {setOrUpdateGroupUserAll} from "../ipcMain/ipcMainGroupUser";
import {notifyRenderer} from "../ipcMain/ipcMainEvents";
import {useAsyncData} from "../http";

export default function handleGroupManagerChange(message,force) {
    const {userInfo} = getState();
    getGroupUserByGroupIdFromTable(message.groupId).then(async (groupUserList) => {
        if (force || groupUserList.length != 0 || groupUserList.some(item => !item.userName)) {
            const res = await useAsyncData("groupGroupInfo", {
                userId: userInfo.id,
                groupId: message.groupId,
            })
            if (res.resultCode == 200) {
                setOrUpdateGroupUserAll({
                    groupInfo: res.content.groupInfo,
                    thirdID: message.groupId,
                });
                notifyRenderer("updateGroupUserInfo", {
                    thirdID: message.groupId,
                    groupUserList: res.content.groupInfo.userList
                })
            }
        }
    });
}