
import { useAsyncData } from "./index";
import { getUserInfo } from '@/store';

export async function updateSessionStatus(sessionItem,updateObj){
    const userInfo = await getUserInfo()
    // 群组
    if(sessionItem.thirdType == 1){
        const data = {userId: userInfo.id, groupId: sessionItem.thirdID};
        if(updateObj.hasOwnProperty('isTop')){
            data.isTopChat = updateObj.isTop;
        }
        if(updateObj.hasOwnProperty('disturbSetting')){
            data.disturbSetting = updateObj.disturbSetting;
        }
        useAsyncData("groupUpdateUserSetting",data);
    }else{
        const data = {userId: userInfo.id, friendUserId: sessionItem.thirdID};
        if(updateObj.hasOwnProperty('isTop')){
            data.isTopChat = updateObj.isTop;
            useAsyncData("setFriendTopChat",data);
        }
        if(updateObj.hasOwnProperty('disturbSetting')){
            data.isOpenDisturb = updateObj.disturbSetting;
            useAsyncData("setFriendDisturb",data);
        }
        
    }
    
}