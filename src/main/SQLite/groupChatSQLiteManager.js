import { createTable, insertDataToTable, getDataFromTable, deleteDataFromTable, updateDataInTable,selectTable } from './SQLiteUtils'

function groupChatTableName(groupID) {
	return `groupChatTable_${groupID}`
}
/**
  *   createGroupChatTable     创建群聊天表,每一个群都有一个表

  *   ID                 主键
  *   clientMsgID        客户端发送时自己生成的id，服务端是 clientMessageId
  *   serverMsgID
  *   senderID           谁发送的这条消息，就是谁的id
  *   msgBelong          谁发送的
  *   msgType 0          消息类型
  *   msgState           消息状态  0原生  1  发送中  2 成功  3 失败
  *   msgTime            消息时间
  *   userPic            发消息人的头像
  *   userName           发消息人的昵称

  *   msgContent         消息内容（文本）
  *   withdrawText       撤回消息内容（文本）

  *   picOriginalURL     原图地址
  *   picWidth           原图宽
  *   picHeight          原图高
  *   picSuffix          图片类型；后缀名
  *   thumbURL           缩略图
  *   thumbWidth         缩略图宽
  *   thumbHeight        缩略图高
  *   picName            图片的名称
  *   thumbName          缩略图片的名称

  *   voiceURL           语音地址
  *   voiceTime          语音时间
  *   voiceName          语音名称
  *   voiceSize          语音大小
  *   voiceSuffix        语音 后缀名

  *   fileURL            文件地址
  *   fileName           文件名
  *   fileSize           文件大小
  *   fileType           文件类型
  *   fileSuffix         文件后缀
  *   filePayPrice       文件价值
  *   filePayCurrency    文件收费货币类型
  *   fileState          文件状态
  *   fileIsPay          是否付费

  *   redPacketPrice     红包价值
  *   redPacketCurrency  货币种类
  *   redPacketDesc      红包文字
  *   redPacketState     红包状态 1 已领取  0 未领取
  *   redPacketCount     红包数量（群红包）
  *   redbagId           红包ID

  *   groupID            群ID
  *   groupAvatarURL     群头像
  *   groupName          群名称
  *   groupDes           群简介
  *   callIDList         群中被@的人的id列表
 */
async function createGroupChatTable(groupID) {
	let sql = `CREATE TABLE IF NOT EXISTS ${groupChatTableName(groupID)}(
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    clientMsgID VARCHAR UNIQUE,
    serverMsgID VARCHAR,
    senderID INTEGER,
    msgBelong INTEGER,
    msgType INTEGER,
    msgState INTEGER,
    msgTime INTEGER,
    userPic VARCHAR,
    userName VARCHAR,
    msgContent VARCHAR,
    picOriginalURL VARCHAR,
    picWidth INTEGER,
    picHeight INTEGER,
    picSuffix VARCHAR,
    picName VARCHAR,
    thumbURL VARCHAR,
    thumbWidth INTEGER,
    thumbHeight INTEGER,
    thumbName VARCHAR,
    voiceURL VARCHAR,
    voiceTime INTEGER,
    voiceName VARCHAR,
    voiceSize INTEGER,
    voiceSuffix VARCHAR,
    fileURL VARCHAR,
    fileName VARCHAR,
    fileSize INTEGER,
    fileType INTEGER,
    fileSuffix VARCHAR,
    filePayPrice VARCHAR,
    filePayCurrency VARCHAR,
    fileState INTEGER,
    fileIsPay INTEGER,
    redPacketPrice VARCHAR,
    redPacketCurrency VARCHAR,
    redPacketDesc VARCHAR,
    redPacketState INTEGER,
    redPacketCount INTEGER,
    redbagId INTEGER,
    groupID VARCHAR,
    groupAvatarURL VARCHAR,
    groupName VARCHAR,
    groupDes VARCHAR,
    withdrawText VARCHAR,
    quoteData TEXT,
    callIDList VARCHAR)`
	await createTable(sql)
}

/**
 * 将聊天信息插入到与群ID对应的表格中。
 * @param {number/string} groupID - 群的ID，用于生成表格的名称。
 * @param {object} chatInfo - 包含聊天内容和其他信息的对象。
 *
 */
async function insertGroupChatToTable(groupID, chatInfo) {
  return new Promise(async (resolve, reject) => {
    insertDataToTable(groupChatTableName(groupID), chatInfo).then((res)=>{
      resolve(res)
    }).catch((err)=>{
      reject(err)
    })
  })
}

/**
 * 从聊天表中删除指定的消息
 * @param {string} groupID 群组的ID，用于生成表格名称
 * @param {string} msgID 想要删除的消息ID
 * 该函数没有返回值
 */
async function deleteGroupChatFromTable(groupID, msgID) {
	await deleteDataFromTable(groupChatTableName(groupID), 'clientMsgID', msgID)
}

/**
 * 将聊天信息更新到对应的表格中。
 * @param {string} groupID 群组的ID，用于生成表格的名称。
 * @param {Object} chatInfo 包含聊天信息的对象，必须包含客户端消息ID（clientMsgID）。
 */
async function updateGroupChatToTable(groupID, chatInfo) {
  return new Promise((resolve, reject) => {
    updateDataInTable(groupChatTableName(groupID), chatInfo, 'clientMsgID', chatInfo.clientMsgID).then(res => {
      resolve(res)
    }).catch(err => {
      reject(err)
    })
  })
}

/**
 * 从聊天表中获取指定消息
 * @param {string} groupID 群组的ID，用于生成表格名称
 * @param {string} msgID 想要获取的消息ID
 * @returns {Object} 返回一个包含聊天信息的对象
 */
async function getGroupChatFromTable(groupID, msgID) {
	await getDataFromTable(groupChatTableName(groupID), 'clientMsgID', msgID)
}

async function getGroupChatAllTable(groupID) {
  return new Promise((resolve, reject) => {
    selectTable(groupChatTableName(groupID),'msgTime','ASC')
      .then(data => {
        resolve(data)
      })
      .catch(error => {
        reject(error)
      })
  })
}

export { createGroupChatTable, insertGroupChatToTable, deleteGroupChatFromTable, updateGroupChatToTable, getGroupChatFromTable,getGroupChatAllTable }
