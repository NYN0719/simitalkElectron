/*
 * @Author: your name
 * @Date: 2024-11-25 16:20:30
 * @LastEditTime: 2024-11-25 16:50:02
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/socket/messageQueue.js
 */

/**
 * 消息队列, 暂时和移动端对其保持一致
 */
export default class MessageQueue {
    constructor() {
        this.queue = [];
    }

    enqueue(message) {
        this.queue.push({ message: message, timestamp: Date.now(), isSend: false });
    }

    dequeue() {
        return this.queue.shift();
    }

    isEmpty() {
        return this.queue.length === 0;
    }
}