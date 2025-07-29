import { getSessionByThirIdFromTable, insertSessionToTable, updateSessionToTable, getSessionAllFromTable, insertOrReplaceSessionToTable } from '../SQLite/sessionSQLiteManager'
import { notifyRenderer, getGroupInfo, updateFriendList } from '../ipcMain/ipcMainEvents'
import { store } from '../ele-store'
import { getSessionContent } from "../utils"
import { updateUnreadCount } from '../index'
const userId = store.get(`state.userInfo.id`)
import {createGroupChatTable, getLastItemGroupChatFromTable} from '../SQLite/groupChatSQLiteManager'
import {MESSAGETYPE} from "../constant";
import { debounce } from '../utils/index'
import {getLastItemChatFromTable} from "../SQLite/chatSQLiteManager";
// @/common/utils/init
import { useAsyncData } from "../http/index";
import FriendManager from "../SQLite/friendManager";
/**
 * 设置会话信息。
 * @param {Object} item 包含会话相关数据的对象
 * @returns {Boolean} 如果更新了会话信息返回false，否则无返回值（async 函数总是返回 Promise）
 */
async function setSession(item, length,forceAdd) {
  const addLength = length || 1
  let isAddUnreadNum = true;
  // 复制item对象，避免直接修改传入的对象
  const newItem = Object.assign({}, item)
  // 根据新建项目类型获取相应的ID
  const thirdID = newItem.groupId || newItem.clientTableId
  // 从会话表中根据thirdID获取会话信息
  const sessionArr = await getSessionByThirIdFromTable(thirdID)
  // 处理获取的会话信息，确保其为单个对象或null
  const sessionObj = sessionArr && sessionArr[0] ? sessionArr[0] : null;
  // 初始化会话图片和名称变量
  let sessionPic = 'defultImg.png';
  let sessionName = '';
  
  // 如果存在会话对象，更新会话信息
  if (sessionObj) {
    
    if (!(newItem.isSelf || userId === (newItem.sendUserId || newItem.userBody?.userId || newItem.userId)) ) {
      
      if(addLength === 1 && newItem.messageType !== MESSAGETYPE.REVOKE && newItem.messageType !== MESSAGETYPE.REVOKE_MANAGER && newItem.messageType!=MESSAGETYPE.BANADMIN ){
        // 如果是单条数据且
        // 如果是自己发送的消息，不增加未读数
        // 管理员变化，不累积消息数
        sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + addLength : (sessionObj.unreadNum || 0);
      }else if(addLength>1 || forceAdd){
        sessionObj.unreadNum = isAddUnreadNum ? (sessionObj.unreadNum || 0) + addLength : (sessionObj.unreadNum || 0);
      }
      
    }
    // 如果会话中的时间晚于新消息时间，则不更新会话
    // 批量逐条转发后台过来的消息不一定按时间推送
    const clientMessageId = newItem.messageBody.withdrawMessageId ||newItem.messageBody.clientMessageId
    //消息时间判断
    let latestMsg = null;

    if(sessionObj.thirdType === 0){
      latestMsg = await getLastItemChatFromTable(sessionObj.thirdID);
    }else{
      latestMsg = await getLastItemGroupChatFromTable(sessionObj.thirdID);
    }
    // if(sessionObj.thirdID == 2605){
    //   console.log('setSession',latestMsg.msgTime,newItem.msgTime,latestMsg.msgTime>newItem.msgTime,length,sessionObj.unreadNum)
    //   console.log('1111',JSON.stringify(newItem,null,2))
    // }
    
    if (length && length>1 && latestMsg && latestMsg.msgTime > (newItem.msgTime || new Date().getTime())) {
      return false
    }
    // 更新会话图片、名称、内容、时间和未读数
    sessionObj.sessionContent = await getSessionContent(newItem, sessionObj)
    if (newItem.messageType === 15) {
      sessionObj.sessionName = newItem.messageBody.groupName
    }else if((newItem.messageType === MESSAGETYPE.REVOKE || newItem.messageType === MESSAGETYPE.REVOKE_MANAGER)&&sessionObj.unreadNum > 0 && !forceAdd){
      // 撤回消息，未读数减一
      sessionObj.unreadNum--
    }
    if(!sessionObj.sessionPic){
      const groupInfoObj = await useAsyncData("simpleGroupInfo", {
        userId:userId,
        groupId: newItem.groupId,
      })
      if(groupInfoObj){
         sessionObj.sessionPic = groupInfoObj.content.groupInfo.groupHeadUrl 
      }else{
        sessionObj.sessionPic= sessionPic
      }
     
    }
    sessionObj.sessionTime = newItem.msgTime || new Date().getTime()
  
    // 将更新后的会话对象写回会话表
    await updateSessionToTable(sessionObj)
    await notifyRendererSession()
    return ({ type: 1 })
  } else {

    if (newItem.messageType === 9) {
      isAddUnreadNum = false
    }
    // 如果不存在会话对象，插入新会话信息到表中
    if (newItem.chartType === 1) {
      // const groupInfo = await getGroupInfo(newItem.groupId)
      const groupInfoObj = await useAsyncData("simpleGroupInfo", {
        userId:userId,
        groupId: newItem.groupId,
      })
      let groupInfo = null
      if(groupInfoObj?.resultCode==200){
         groupInfo = groupInfoObj?.content?.groupInfo
      }
      if (groupInfo) {
        sessionPic = groupInfo.groupHeadUrl 
        sessionName = groupInfo.groupName 
        // 确保群成员信息已加载
        try {
          await createGroupChatTable(newItem.groupId)
        } catch (error) {
          console.error('创建群聊表失败:', error)
        }
      }else{
        sessionName = thirdID
      }


      if (userId === newItem.sendUserId || userId === newItem.userId) {
        isAddUnreadNum = false
      }
    } else if (newItem.chartType === 0) {
      const thirdID2 = newItem.clientTableId
      const friendInfo = await FriendManager.getFriendByUserId(thirdID2)
      if (friendInfo && friendInfo.userHeadUrl && friendInfo.markName) {
        sessionPic = friendInfo.userHeadUrl
        sessionName = friendInfo.markName
      } else {
        //重新获取 friendList
        await updateFriendList()
        const friendInfo = await FriendManager.getFriendByUserId(thirdID2)
        if (friendInfo) {
          sessionPic = friendInfo.userHeadUrl
          sessionName = friendInfo.markName
        }
      }

      if (userId === newItem.sendUserId || userId === newItem.userId) {
        isAddUnreadNum = false
      }
    }
    // 从本地读取会话配置
    let localConfig = store.get("userSessionSettiongs");
    if(!localConfig){
      const initData = {
          "disturbSetting": {
              "openDisturbFriends": [],
              "openDisturbGroups": []
          },
          "topChatSetting": {
              "topChatGroups": [],
              "topChatFriends": []
          }
      };
      store.set('userSessionSettiongs',initData );
      localConfig = initData;
    }
    let isTop=0,disturbSetting = 0;
    if(newItem.chartType == 1){
      isTop = localConfig.topChatSetting.topChatGroups.includes(thirdID)?1:0
      disturbSetting = localConfig.disturbSetting.openDisturbGroups.includes(thirdID)?1:0
    }else{
      isTop = localConfig.topChatSetting.topChatFriends.includes(thirdID)?1:0
      disturbSetting = localConfig.disturbSetting.openDisturbFriends.includes(thirdID)?1:0
    }
    const sqlData = {
      thirdID,
      thirdType: newItem.chartType,
      sessionPic,
      sessionName,
      isTop,
      disturbSetting,
      sessionContent: '',
      sessionTime: newItem.msgTime || new Date().getTime(),
      unreadNum: isAddUnreadNum ? Math.max(addLength,0) : 0,
      show: 0
    }
    const sessionContent = await getSessionContent(newItem, sqlData)
    sqlData.sessionContent = sessionContent
    // 插入会话数据到表中
    if (newItem.messageType === 15) {
      sessionObj.sessionName = newItem.messageBody.groupName
    }
    try {
      await insertSessionToTable(sqlData)
      await notifyRendererSession()
      return ({ type: 1 })
    } catch (error) {
      console.error('setSession insertSessionToTable error', error)
    }
  }
}

/*
* 重新所有渲染会话
*/
let lastNotifyTime = 0
let oldSessionArr = []
async function notifyRendererSession() {
  let sessionArr = []
  try {
    //逐条转发消息时
    const oneForwarding = store.get('oneForwarding')
    // console.log('oneForwarding',oneForwarding)
    // 消息在0.1秒内不重复通知
    if(new Date().getTime() - lastNotifyTime < 100||oneForwarding){
      // console.log('0.1秒内不重复通知')
      sessionArr = await getSessionAllFromTable()
      // 以sessionArr构建Map，方便查找
      const sessionMap = new Map(sessionArr.map(item => [item.thirdID, item]))
      const newSessionList = []

      // 以oldSessionArr为主循环，保持原顺序
      for (const oldSession of oldSessionArr) {
        const newSession = sessionMap.get(oldSession.thirdID)
        if (newSession && newSession.sessionTime !== oldSession.sessionTime) {
          newSessionList.push(newSession)
          sessionMap.delete(oldSession.thirdID)
        } else {
          newSessionList.push(oldSession)
          sessionMap.delete(oldSession.thirdID)
        }
      }

      // 剩下sessionMap里的是新增的项，按show字段排序后拼接
      const addedList = Array.from(sessionMap.values())
      addedList.sort((a, b) => b.show - a.show)
      newSessionList.push(...addedList)
      sessionArr.sort((a, b) => a.thirdID - b.thirdID)
      notifyRenderer('notifyRendererSession', newSessionList)
      debounceNotifyRendererSession()
    }else{
      // console.log('排序')
      sessionArr = await getSessionAllFromTable()
      oldSessionArr = sessionArr
      sessionArr = sessionArr.sort((a, b) => a.thirdID - b.thirdID)
      notifyRenderer('notifyRendererSession', sessionArr)
    }
    lastNotifyTime = new Date().getTime()
    // 更新未读消息总数
    // 过滤掉disturbSetting为'1'的会话项
    // const tableSessionArr = await getSessionAllFromTable()
    // const filteredSessionArr = tableSessionArr.filter(session => session.disturbSetting != '1')
    // const totalUnread = filteredSessionArr.reduce((sum, session) => sum + (session.unreadNum || 0), 0)
    // updateUnreadCount(totalUnread)
  } catch (error) {
    console.error('notifyRendererSession getSessionAllFromTable error', error)
  }
}

const debounceNotifyRendererSession = debounce(async()=>{
  // console.log('防抖')
  const sessionArr = await getSessionAllFromTable()
  oldSessionArr = sessionArr
  notifyRenderer('notifyRendererSession', sessionArr)
  lastNotifyTime = new Date().getTime()
}, 300)

async function updateSessionToTableAndNotifyRenderer(data) {
  try {
    await insertOrReplaceSessionToTable(data)
    await notifyRendererSession()
  } catch (error) {
    console.error('updateSessionToTableAndNotifyRenderer error', error)
  }
}

// 
export { setSession, notifyRendererSession, updateSessionToTableAndNotifyRenderer }