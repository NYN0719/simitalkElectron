import {getState,store} from "../ele-store";
import {getGroupUserByGroupIdFromTable} from "../SQLite/groupUserManager";
import {setOrUpdateGroupUserAll} from "../ipcMain/ipcMainGroupUser";
import {notifyRenderer} from "../ipcMain/ipcMainEvents";
import {useAsyncData} from "../http";

const reqCache = new Set();

export default function handleGroupManagerChange(message,force) {
    const {userInfo} = getState();
    const groupList = store.get('groupList');
    const gropData = groupList.reduce((p,c)=> p.concat(c.data),[]);
    if(!gropData.find(item=> item.id == message.groupId)){
        return;
    }
    getGroupUserByGroupIdFromTable(message.groupId).then(async (groupUserList) => {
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