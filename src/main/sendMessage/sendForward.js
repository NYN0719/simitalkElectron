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

async function sendForward(data) {
    const { messageList } = data
    for (let y = 0; y < messageList.length; y++) {
        const value = messageList[y]
        for (let i = 0; i < value.length; i++) {
            if (value[i].messageType === 0) {
                await insertChart(value[i]);
               await updateChartSession(value[i])
                value[i] = getTextMsg(value[i])
            } else if (value[i].messageType === 1) {
                const data = JSON.parse(JSON.stringify(value[i]))
                // data.messageBody.imageUrl = data.localUrl
                await insertImageChat(data);
                value[i] = getImageMsg(value[i])
            } else if (value[i].messageType === 5) {
                //插入的是远端的了
                await insertFileChat(value[i])
                value[i] = fileMsgToSocketMsg(value[i],true)
            }
        }
    }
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

