import {getState,store} from "../ele-store";
import {setOrUpdateGroupUserAll} from "../ipcMain/ipcMainGroupUser";
import {notifyRenderer} from "../ipcMain/ipcMainEvents";
import {useAsyncData} from "../http";
import GroupManager from "../SQLite/groupManager";
import GroupUserManager from "../SQLite/groupUserManager.ts";
const reqCache = new Set();

export default async function handleGroupManagerChange(message,force) {
    const {userInfo} = getState();
    const group = await GroupManager.getGroupById(message.groupId);
    if(!group){
        return;
    }
    GroupUserManager.getGroupAllUsersByGroupId(message.groupId).then(async (groupUserList) => {
        if(reqCache.has(message.groupId)){
            return;
        }
        
        if (force || groupUserList.length != 0 || groupUserList.some(item => !item.userName)) {
            reqCache.add(message.groupId);
            const res = await useAsyncData("groupGroupInfo", {
                userId: userInfo.id,
                groupId: message.groupId,
            }).finally(()=>{
                reqCache.delete(message.groupId);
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

