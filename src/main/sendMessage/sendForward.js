/*
 * @Author: your name
 * @Date: 2024-10-15 15:43:41
 * @LastEditTime: 2025-02-20 16:37:46
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendForward.js
 */
import { sendMsg } from '../socket/index.js'
import { getTextMsg, insertChart, updateChartSession } from './sendTextMsg.js'
import { getImageMsg, insertImageChat } from './sendImageMsg.js'
import { insertFileChat } from './sendFileMsg.js'
import {fileMsgToSocketMsg} from './uitls/msgToSocketMsg.js'
import { MESSAGETYPE } from '../constant.js'
import { sendVideoMsg } from './sendVideoMsg.js'

async function sendForward(data) {
    const { messageList } = data
    console.log('messageList',messageList)
    for (let y = 0; y < messageList.length; y++) {
        const value = messageList[y]
        for (let i = 0; i < value.length; i++) {
            if (value[i].messageType === MESSAGETYPE.TEXT) {
                await insertChart(value[i]);
                await updateChartSession(value[i])
                value[i] = getTextMsg(value[i])
            } else if (value[i].messageType === MESSAGETYPE.IMAGE) {
                const data = JSON.parse(JSON.stringify(value[i]))
                // data.messageBody.imageUrl = data.localUrl
                await insertImageChat(data);
                value[i] = getImageMsg(value[i])
            } else if (value[i].messageType === MESSAGETYPE.FILE) {
                //插入的是远端的了
                await insertFileChat(value[i])
                value[i] = fileMsgToSocketMsg(value[i],true)
            }else if(value[i].messageType === MESSAGETYPE.VIDEO){
                await insertFileChat(value[i])
                sendVideoMsg(value[i]);
            }
        }
    }
    const socketMsg = getSendForwardMessage(messageList)
    console.log('发送转发的消息',socketMsg)
    sendMsg(socketMsg)
}

// 合并转发
async function sendMergedForward(messageList) {
    const socketMsg = getSendForwardMessage(messageList)
    sendMsg(socketMsg)
}

function getSendForwardMessage(messageList) {
    return {
        "objectType": "7",
        messageList
    }
}

export {
    sendForward
}

