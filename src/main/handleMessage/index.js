import { handleTextMessage } from './textMsg'
import { handleImageMessage } from './imageMsg'
import { handleFileMessage } from './fileMsg'
import { handleRevokeMessage } from './revokeMsg'
import { handleVoiceMessage } from './voiceMessage'
import { handCardMessage } from './cardMessage'
import { handArticleMessage } from './articleMessage'
import { handleVideoMessage } from './videoMessage'
import { handleQuoteMessage } from './quoteMessage'
import { handleGroupAnnouncementMessage } from './groupAnnouncementMessage'
import { setSession } from './session'
import { createChatTable } from '../SQLite/chatSQLiteManager'
import { createGroupChatTable } from '../SQLite/groupChatSQLiteManager'
import { MESSAGETYPE } from '../constant'
import { callback } from './temporary'
import { notifyRenderer } from '../ipcMainEvents'
import handleTelMessage from './telMessage'
import handleHeBingMessage from './handleHeBingMessage'

/**
 * 并行处理好友消息的函数。
 * 该函数首先检查未读消息列表是否为空，然后使用 Promise.all 并行处理列表中的每个好友的消息。
 * 对于每个好友，首先创建一个聊天表，然后处理好友的聊天消息列表，将每条消息分类。
 *
 * @param {Array} unreadList 一个包含好友未读消息信息的数组。每个元素都包含一个 friendUserId 和一个 chartList。
 *                           friendUserId 用于标识好友的用户ID，chartList 是该好友的未读消息列表。
 */
async function handleFirendMessage(unreadList) {
  if (!unreadList && unreadList.length == 0) {
    return
  }

  for (let i = 0; i < unreadList.length; i++) {
    const element = unreadList[i]
    // 创建好友消息表
    await createChatTable(element.friendUserId)
    // 排序
    element.chartList.sort((a, b) => a.msgTime - b.msgTime)
    // 过滤撤回消息
    let revokeMsg = []
    element.chartList.forEach(item => {
      if (item.messageType == MESSAGETYPE.REVOKE) {
        revokeMsg.push(item)
      }
    })
    element.chartList = element.chartList.filter(item => revokeMsg.some(item2 => item2.messageBody.withdrawMessageId != item.messageBody.messageBody))
    const promises = element.chartList.map(item => {
      const { clientTableId } = item
      if (!clientTableId) {
        item.clientTableId = Number(item.sendUserId || item.friendUserId)
      }
      item.chartType = 0
      item.messageType = Number(item.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
      return identifyMessageType(item)
    })
    await Promise.all(promises)
    await unreadSetSession(element.chartList)
  }

  // try {
  //   // 使用 Promise.all 来并行处理 unreadList 中的好友消息

  //   await Promise.all(
  //     unreadList.map(async element => {
  //       // 创建好友消息表
  //       await createChatTable(element.friendUserId)
  //       // 排序
  //       element.chartList.sort((a, b) => a.msgTime - b.msgTime);
  //       const promises = element.chartList.map(item => {
  //         item.chartType = 0
  //         item.messageType = Number(item.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
  //         return identifyMessageType(item)
  //       })
  //       await Promise.all(promises)
  //       await unreadSetSession(element.chartList)
  //     })
  //   )
  // } catch (error) {
  //   // 错误处理逻辑
  //   console.error('An error occurred while handling friend messages:', error)
  //   // 根据业务需求，这里可以添加更多的错误处理逻辑，例如回滚操作、重试机制等
  // }
}

/**
 * 并行处理未读群组消息的函数。
 * @param {Array} unreadList 一个包含群组未读消息对象的数组。每个对象包含群组ID和消息列表。
 * 不返回任何内容，即没有返回值。
 */
async function handleGroupMessage(unreadList) {
  if (!unreadList && unreadList.length === 0) {
    return
  }
  try {
    // 使用 Promise.all 来并行处理 unreadList 中的好友消息, 不要并行处理
    for (let i = 0; i < unreadList.length; i++) {
      const element = unreadList[i]
      // 创建群组消息表
      await createGroupChatTable(element.groupId)
      element.chartList.sort((a, b) => a.msgTime - b.msgTime);
      // 过滤撤回消息
      let revokeMsg = []
      element.chartList.forEach(item => {
        if (item.messageType == MESSAGETYPE.REVOKE) {
          revokeMsg.push(item)
        }
      })
      element.chartList = element.chartList.filter(item => revokeMsg.some(item2 => item2.messageBody.withdrawMessageId != item.messageBody.messageBody))
      // 将 chartList 处理转换为 Promise 数组
      const promises = element.chartList.map(item => {
        item.chartType = 1
        item.messageType = Number(item.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
        return identifyMessageType(item)
      })
      await Promise.all(promises)
      await unreadSetSession(element.chartList)
    }
    // await Promise.all(
    //   unreadList.map(async element => {
    //     // 创建群组消息表
    //     await createGroupChatTable(element.groupId)
    //     element.chartList.sort((a, b) => a.msgTime - b.msgTime);
    //     // 将 chartList 处理转换为 Promise 数组
    //     const promises = element.chartList.map(item => {
    //       item.chartType = 1
    //       item.messageType = Number(item.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
    //       return identifyMessageType(item)
    //     })
    //     await Promise.all(promises)
    //     await unreadSetSession(element.chartList)
    //   })
    // )
  } catch (error) {
    // 错误处理逻辑
    console.error('An error occurred while handling group messages:', error)
  }
}

/**
 * 处理聊天消息的异步函数。
 * @param {Object} chatObj 聊天对象，必须包含chartType, sendUserId和groupId属性。
 *                          chartType定义消息类型（0：好友消息，1：群组消息）。
 *                          sendUserId是发送消息的用户ID，groupId是群组ID（仅当chartType为1时需要）。
 * @throws {Error} 如果chatObj不是对象或其属性不符合要求，则抛出错误。
 */
async function handleChatMessage(chatObj) {
  if (chatObj.messageType !== 130) {
    if (!chatObj || typeof chatObj !== 'object') {
      throw new Error('Invalid chat object')
    }
    chatObj.chartType = Number(chatObj.chartType) //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
    chatObj.messageType = Number(chatObj.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
    const { chartType, sendUserId, groupId, clientTableId } = chatObj
    if (typeof chartType !== 'number' || (!sendUserId && chartType === 0) || (!groupId && chartType !== 0)) {
      throw new Error('Invalid chat object properties')
    }
    if (chatObj.chartType === 0) {
      if (!clientTableId) {
        chatObj.clientTableId = Number(chatObj.sendUserId || chatObj.friendUserId)
      }
      chatObj.friendUserId = chatObj.sendUserId //为了兼容未读消息的格式做的妥协
      // 创建好友消息表
      await createChatTable(chatObj.clientTableId)
    } else if (chatObj.chartType === 1) {
      // 创建群组消息表
      await createGroupChatTable(chatObj.groupId)
    }

    await identifyMessageType(chatObj)

    if (chatObj.messageType != MESSAGETYPE.NEWFRIEND) {
      const setSessionObj = await setSession(chatObj)
    }
  }

}

async function telMessage(chatObj) {
  if (!chatObj || typeof chatObj !== 'object') {
    throw new Error('Invalid chat object')
  }

  chatObj.chartType = Number(chatObj.chartType) //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
  chatObj.messageType = Number(chatObj.messageType)
  if (chatObj.messageType === 18) {
    return
  }
  //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
  if (chatObj.chartType === 0) {
    chatObj.friendUserId = chatObj.userBody.userId
    chatObj.sendUserId = chatObj.userBody.userId
    if (!chatObj.clientTableId) {
      chatObj.clientTableId = Number(chatObj.sendUserId || chatObj.friendUserId)
    } else {
      chatObj.clientTableId = Number(chatObj.clientTableId)
    }
    // 创建好友消息表
    await createChatTable(chatObj.clientTableId)
    await identifyMessageType(chatObj)
    if (chatObj.messageType != MESSAGETYPE.NEWFRIEND) {
      chatObj.friendUserId = chatObj.userBody.userId;
      const setSessionObj = await setSession(chatObj)
    }
  }
}

async function handleChatRevokeMessage(chatObj) {
  if (!chatObj || typeof chatObj !== 'object') {
    throw new Error('Invalid chat object')
  }
  chatObj.chartType = Number(chatObj.chartType) //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
  chatObj.messageType = Number(chatObj.messageType) //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
  if (chatObj.chartType === 0) {
    if (!chatObj.clientTableId) {
      chatObj.clientTableId = Number(chatObj.sendUserId || chatObj.friendUserId)
    }
  }
  await identifyMessageType(chatObj)
  //处理会话消息
  await setSession(chatObj)
}

/**
 * 根据消息类型识别并处理消息。
 * @param {Object} item - 消息对象，包含消息类型和消息内容。
 * @returns {Promise<void>} 不返回任何内容。
 */
async function identifyMessageType(item) {
  switch (item.messageType) {
    case MESSAGETYPE.TEXT:
      await handleTextMessage(item)
      break
    case MESSAGETYPE.IMAGE:
      await handleImageMessage(item)
      break
    case MESSAGETYPE.VOICE:
      await handleVoiceMessage(item)
      break
    case MESSAGETYPE.RED_PACKET:
      callback(item)
      break
    case MESSAGETYPE.FILE:
      handleFileMessage(item)
      break
    case MESSAGETYPE.REVOKE:
      await handleRevokeMessage(item)
      break
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      await handleGroupAnnouncementMessage(item)
      break
    case MESSAGETYPE.ADDGROUP:
      callback(item)
      break
    case MESSAGETYPE.CARD:
      //名片
      handCardMessage(item)
      break
    case MESSAGETYPE.ARTICLE:
      handArticleMessage(item)
      break
    case MESSAGETYPE.VIDEO:
      handleVideoMessage(item)
      break
    case MESSAGETYPE.EXITGROUP:
      callback(item)
      break
    case MESSAGETYPE.NEWFRIEND:
      //新朋友 告诉渲染进程做相应处理
      notifyRenderer('send-friend-request', {})
      callback(item)
      break
    case MESSAGETYPE.QUOTE:
      //引用消息
      handleQuoteMessage(item)
      break
    // 电话消息
    case 18:
      handleTelMessage(item)
      break
    // 电话消息
    case 14:
      handleTelMessage(item)
      break
    // 合并消息
    case 30:
      handleHeBingMessage(item)
      break
    default:
      callback(item)
      console.log(`identifyMessageType switch default:${item.messageType}`)
  }
}

async function unreadSetSession(chartList) {
  //获取chartList中msgTime 最大的一条消息
  let maxMsg = chartList.reduce((max, current) => {
    // 将 msgTime 转换为 Date 对象进行比较
    let maxDate = new Date(max.msgTime);
    let currentDate = new Date(current.msgTime);

    // 如果当前消息的 msgTime 更大，则更新 max
    if (currentDate > maxDate) {
      return current;
    } else {
      return max;
    }
  }, chartList[0]);
  if (maxMsg.messageType !== 9) {
    //会话表插入数据p
    const setSessionObj = await setSession(maxMsg, chartList.length)
  } else if (maxMsg.messageType === 9) {
    let charList = chartList.filter(item => item.messageType !== 9);
    const maxTimeMsg = charList.reduce((max, current) => {
      // 将 msgTime 转换为 Date 对象进行比较
      let maxDate = new Date(max.msgTime);
      let currentDate = new Date(current.msgTime);

      // 如果当前消息的 msgTime 更大，则更新 max
      if (currentDate > maxDate) {
        return current;
      } else {
        return max;
      }
    }, charList[0]);
    if (maxTimeMsg.msgTime > maxMsg.messageBody.withdrawTime) { //这个判断可能有问题
      //会话表插入数据
      const setSessionObj = await setSession(maxTimeMsg, chartList.length)
    } else {
      const setSessionObj = await setSession(maxMsg, chartList.length)
    }

  }
}
export { handleFirendMessage, handleGroupMessage, handleChatMessage, handleChatRevokeMessage, telMessage }
