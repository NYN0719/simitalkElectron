
import {useAsyncData} from './http'
import {store} from './ele-store';
import SessionManager from './SQLite/sessionManager';
/**
 * 更新用户配置，只在1.0.4版本更新后运行一次
 */
export default async function reportSessionSetting(){
    console.log("开始上传用户会话配置");
    if(store.get('userSessionSettingReported')) {
        console.log("用户会话配置已上传,跳过");
        return;
    };
    store.set('userSessionSettingReported',true);
    const sessions:SessionItemType[] = await SessionManager.getAllSessionsFromTable() as SessionItemType[];
    const data = {
        openDisturbUserIdList:[] as number[],
        openDisturbGroupIdList:[] as number[],
        topChatUserIdList:[] as number[],
        topChatGroupIdList:[] as number[],
    }
    sessions.forEach(session=>{
        if(!session.thirdID) return;
        if(session.thirdType === 0){
            if(session.isTop == 1) data.topChatUserIdList.push(session.thirdID);
            if(session.disturbSetting == 1) data.openDisturbUserIdList.push(session.thirdID)
        }else if(session.thirdType === 1){
            if(session.isTop == 1) data.topChatGroupIdList.push(session.thirdID);
            if(session.disturbSetting == 1) data.openDisturbGroupIdList.push(session.thirdID);
        }
    })
    const newData = {
        openDisturbUserIdList: data.openDisturbUserIdList.toString(),
        openDisturbGroupIdList: data.openDisturbGroupIdList.toString(),
        topChatUserIdList: data.topChatUserIdList.toString(),
        topChatGroupIdList: data.topChatGroupIdList.toString(),
    }
    console.log("start report user setting",newData);
    const res = await useAsyncData('uploadUserSettings', {newData});
    console.log("report user setting success",res.resultDesc);
}