import {
  createTable,
  insertDataToTable,
  getDataFromTable,
  getDataFromTableRow,
  deleteDataFromTable,
  updateDataInTable,
  updateMultipleDataInTable,
  selectTable,
  clearTable,
  insertOrReplaceToTable,
  getLastItemFromTable,
  getChatInfoTable
} from './SQLiteUtils'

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
 */
async function createChatTable(friendID) {
  let sql = `CREATE TABLE IF NOT EXISTS ${createTableName(friendID)}(
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    clientMsgID VARCHAR UNIQUE,
    serverMsgID VARCHAR,
    senderID INTEGER,
    msgBelong INTEGER,
    msgType INTEGER,
    msgState INTEGER,
    msgTime INTEGER,
    msgContent VARCHAR)`
  await createTable(sql)
}

/**
 * 将聊天信息插入到与朋友ID对应的表格中。
 * @param {number/string} friendID - 朋友的ID，用于生成表格的名称。
 * @param {object} chatInfo - 包含聊天内容和其他信息的对象。
 *
 */
async function insertChatToTable(friendID, chatInfo) {
  return new Promise((resolve, reject) => {
    insertDataToTable(createTableName(friendID), chatInfo).then((res) => {
      resolve(res)
    }).catch(err => {
      reject(err)
    })
  })
}

/**
 * 从聊天表中删除指定的消息
 * @param {string} friendID 好友的ID，用于生成表格名称
 * @param {string} msgID 想要删除的消息ID
 * 该函数没有返回值
 */
async function deleteChatFromTable(friendID, msgID) {
  return new Promise((resolve, reject) => {
    deleteDataFromTable(createTableName(friendID), 'clientMsgID', msgID).then((res) => {
      resolve(res)
    }).catch(err => {
      reject(err)
    })
  })
}

/**
 * 清空聊天
 * @param {string} friendID 好友的ID，用于生成表格名称
 * 该函数没有返回值
 */

async function clearChat(friendID) {
  return new Promise((resolve, reject) => {
    clearTable(createTableName(friendID)).then((res) => {
      resolve(res)
    }).catch(err => {
      reject(err)
    })
  })
}

/**
 * 将聊天信息更新到对应的表格中。
 * @param {string} friendID 好友的ID，用于生成表格的名称。
 * @param {Object} chatInfo 包含聊天信息的对象，必须包含客户端消息ID（clientMsgID）。
 */
async function updateChatToTable(friendID, chatInfo) {
  return new Promise((resolve, reject) => {
    updateDataInTable(createTableName(friendID), chatInfo, 'clientMsgID', chatInfo.clientMsgID).then(res => {
      resolve(res)
    }).catch(err => {
      reject(err)
    })
  })
}

/**
 * 将聊天信息插入到对应的表格中。
 * @param {string} friendID 好友的ID，用于生成表格的名称。
 * @param {Object} chatInfo 包含聊天信息的对象，必须包含客户端消息ID（clientMsgID）。
 * 该函数没有返回值
 */
async function insertOrReplaceChatToTable(friendID, data) {
  try {
    const result = await insertOrReplaceToTable(createTableName(friendID), data)
    return result
  } catch (error) {
    console.log('error', error)
    return error
  }
}

/**
 * 从聊天表中获取指定消息
 * @param {string} friendID 好友的ID，用于生成表格名称,表的名称
 * @param {string} msgID 想要获取的消息ID
 * @returns {Object} 返回一个包含聊天信息的对象
 */
async function getChatFromTable(clientTableId, msgID) {
  return await getDataFromTableRow(createTableName(clientTableId), 'clientMsgID', msgID)
}

/**
 * 从聊天表中获取所有消息
 * @param {string} friendID 好友的ID，用于生成表格名称
 * @returns {Array} 返回一个包含所有聊天信息的数组
 * 
 */
async function getChatAllTable(friendID) {
  return new Promise((resolve, reject) => {
    selectTable(createTableName(friendID), 'msgTime', 'ASC')
      .then(data => {
        resolve(data)
      })
      .catch(error => {
        reject(error)
      })
  })
}

async function getChatInfo(data) {
  return getChatInfoTable(data)
}


async function getChatFromTablePage(data) {

}

/**
 * 从聊天表中获取最后一条消息
 * @param {string} groupID 群组的ID，用于生成表格名称
 * @returns {Object} 返回一个包含聊天信息的对象
 *  
 * 
 * */

async function getLastItemChatFromTable(friendID) {
  let data = {
    code: '',
    content: ''
  }
  try {
    const content = await getLastItemFromTable(createTableName(friendID))
    data.code = 200;
    data.content = content
  } catch (error) {
    data.code = 500;
    data.content = error;
  }
  return data
}



export {
  createChatTable,
  insertChatToTable,
  deleteChatFromTable,
  updateChatToTable,
  getChatFromTable,
  getChatAllTable,
  clearChat,
  getLastItemChatFromTable,
  insertOrReplaceChatToTable,
  getChatInfo
}
