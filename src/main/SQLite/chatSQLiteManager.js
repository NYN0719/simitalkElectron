import {
  createTable,
  insertDataToTable,
  getDataFromTableRow,
  deleteDataFromTable,
  updateDataToTable,
  selectTable,
  clearTable,
  insertOrReplaceToTable,
  getLastItemFromTable,
  getChatInfoTable,
  getChatInfoByMsgID,
  getChatInfoTableAfter,
  updateTableAllColumnValue,
  getChatTableLatest
} from './SQLiteUtils'
import ChatManager from '../sqlManager/chatManager'
function createTableName(friendID) {
  return `friend_msg_${friendID}`
}
/**
  *   createChatTable     创建聊天表,每一位好友都有一个聊天表
 * @param {string} friendID 朋友的ID，用于在表名中标识不同的朋友。

  *   ID                 主键
  *   clientMsgID        客户端发送时自己生成的id
  *   serverMsgID
  *   senderID           谁发送的这条消息，就是谁的id
  *   msgBelong          谁发送的   0 自己  1 朋友  2 提醒消息
  *   msgType 0          0  文本消息  1 图片   2 语音  4 红包   5 文件   6 个人名片  13 视频
  *   msgState           消息状态  0原生  1  发送中  2 成功  3 失败
  *   msgTime            消息时间
  *   msgRiskInfo        消息风险信息 存储该消息是否有风险和风险等级，提示语等数据，格式json字符串

  *   msgContent         消息内容（文本）
  *   withdrawText       撤回的消息文本内容（文本）

  *   picOriginalURL     原图地址
  *   picWidth           原图宽
  *   picHeight          原图高
  *   picSuffix          图片类型；后缀名
  *   thumbURL           缩略图
  *   thumbName          缩略图名称
  *   thumbWidth         缩略图宽
  *   thumbHeight        缩略图高
  *   picName            图片的名称  （存放的是本地名字，获取时拼接本地路径得到图片的本地绝对路径）

  *   voiceURL           语音地址
  *   voiceTime          语音时间
  *   voiceName          语音名称
  *   voiceSize          语音大小
  *   voiceSuffix        语音 后缀名

  *   fileURL            文件地址
  *   fileName           文件名     （存放的是本地名字，获取时拼接本地路径得到图片的本地绝对路径）
  *   fileSize           文件大小
  *   fileType           文件类型    0-图片，1-语音，2-word，3-excel，4-pdf，5-其他，6-视频，7-压缩包
  *   fileSuffix         文件后缀
  *   filePayPrice       文件价值
  *   filePayCurrency    文件收费货币类型
  *   fileState          文件状态    0 未下载  1 下载
  *   fileIsPay          是否付费

  *   cardNick           名片昵称
  *   cardName           名片用户名
  *   cardAvatarURL      名片头像
  *   cardID             名片Id
  *   cardAccount

  *   redPacketPrice     红包价值
  *   redPacketCurrency  货币种类
  *   redPacketDesc      红包文字
  *   redPacketState     红包状态   0 未领取  1 领取
  
  *   quoteData          引用

  *   articleContent     文章内容
  *   messageTranslateContent 翻译内容
  *   messageTranslateStatus 翻译状态
 */
export async function createChatTable(friendID) {
  let sql = `CREATE TABLE IF NOT EXISTS ${createTableName(friendID)}(
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    clientMsgID VARCHAR UNIQUE,
    serverMsgID VARCHAR,
    senderID INTEGER,
    msgBelong INTEGER,
    msgType INTEGER,
    msgState INTEGER,
    msgTime INTEGER,
    msgRiskInfo VARCHAR,
    msgContent VARCHAR,
    messageTranslateContent VARCHAR,
    messageTranslateStatus INTEGER
  )
    `
  await createTable(sql)
}

/**
 * 将聊天信息插入到与朋友ID对应的表格中。
 * @param {number/string} friendID - 朋友的ID，用于生成表格的名称。
 * @param {object} chatInfo - 包含聊天内容和其他信息的对象。
 *
 */
export function insertChatToTable(friendID, chatInfo) {
  // return insertDataToTable(createTableName(friendID), chatInfo)
  return ChatManager.insertChatData({...chatInfo,sessionID:friendID,chatType:0})
}

/**
 * 从聊天表中删除指定的消息
 * @param {string} friendID 好友的ID，用于生成表格名称
 * @param {string} msgID 想要删除的消息ID
 * 该函数没有返回值
 */
export function deleteChatFromTable(friendID, msgID) {
  // return deleteDataFromTable(createTableName(friendID), 'clientMsgID', msgID)
  return ChatManager.deleteChatData({clientMsgID:msgID,sessionID:friendID})
}

/**
 * 清空聊天
 * @param {string} friendID 好友的ID，用于生成表格名称
 * 该函数没有返回值
 */

export function clearChat(friendID) {
  // return clearTable(createTableName(friendID))
  return ChatManager.deleteSessionChatData(friendID,0)
}

/**
 * 将聊天信息更新到对应的表格中。
 * @param {string} friendID 好友的ID，用于生成表格的名称。
 * @param {Object} chatInfo 包含聊天信息的对象，必须包含客户端消息ID（clientMsgID）。
 */
export async function updateChatToTable(friendID, chatInfo) {
  // return updateDataToTable(createTableName(friendID), chatInfo, 'clientMsgID', chatInfo.clientMsgID)
  return ChatManager.updateChatData(friendID,chatInfo.clientMsgID,chatInfo)
}

/**
 * 将聊天信息插入到对应的表格中。
 * @param {string} friendID 好友的ID，用于生成表格的名称。
 * @param {Object} chatInfo 包含聊天信息的对象，必须包含客户端消息ID（clientMsgID）。
 * 该函数没有返回值
 */
export async function insertOrReplaceChatToTable(friendID, data) {
  // await insertOrReplaceToTable(createTableName(friendID), data)
  return ChatManager.insertChatData({...data,sessionID:friendID,chatType:0})
}



/*
* 分页获取 chatInfo 信息
*/

export async function getChatFromTable(data) {
  if(data.locateMsgId){
    // return getChatInfoByMsgID(data)
    return ChatManager.getChatInfoByLocateMsgID({clientMsgID:data.locateMsgId,sessionID:data.friendID,chatType:data.chatType})
  }
  if(data.beforeOrAfter === "after"){
    console.log('after')
    // return getChatInfoTableAfter(data)
    return ChatManager.getChatInfoTableAfter({pageSize:data.pageSize,msgTime:data.msgTime,sessionID:data.friendID,chatType:data.chatType})
  }
  if(data.latest){
    console.log('latest')
    // return getChatTableLatest(data)
    return ChatManager.getChatTableLatest({sessionID:data.friendID,pageSize:data.pageSize,chatType:data.chatType})
  }
  console.log('default',data)
  return ChatManager.getChatInfoTable({pageSize:data.pageSize,msgTime:data.msgTime,sessionID:data.friendID,chatType:data.chatType})
  // return getChatInfoTable(data)
}
/**
 * 从聊天表中获取最后一条消息
 * @param {string} groupID 群组的ID，用于生成表格名称
 * @returns {Object} 返回一个包含聊天信息的对象
 *  
 * 
 * */

export function getLastItemChatFromTable(friendID) {
  // return getLastItemFromTable(createTableName(friendID))
  return ChatManager.getLastItemChatData(friendID,0)
}


/**
 * 从聊天表中获取指定消息
 * @param {string} friendID 好友的ID，用于生成表格名称,表的名称
 * @param {string} msgID 想要获取的消息ID
 * @returns {Object} 返回一个包含聊天信息的对象
 */
export function getChatByclientMsgIDFromTable(clientTableId, msgID) {
  // return getDataFromTableRow(createTableName(clientTableId), 'clientMsgID', msgID)
  return ChatManager.getChatDataByClientMsgID({sessionID:clientTableId,chatType:0,clientMsgID:msgID})
}
/**
 * 更新数据表中所有数据指定字段值
 * @param {string} friendID 好友的ID，用于生成表格名称
 * @param {string} columnName 字段名
 * @param {string} columnValue 字段值
 * @returns {Promise} 返回一个Promise对象，成功时resolve一个包含操作类型和消息的对象，失败时reject一个错误对象。
 */
export function updateChatTableAllColumnValue(friendID,columnName,columnValue){
  // return updateTableAllColumnValue(createTableName(friendID),columnName,columnValue)
  return ChatManager.updateChatDataAllColumnValue(friendID,0,columnName,columnValue)
}