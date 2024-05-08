import { handleReadCallback } from '../socket/readCallback'
//临时处理冗余消息，主要功能给后台回执
function callback(msgItem) {
  const reData = {
    objectType: 3,
    chartType: msgItem.chartType,
    messageId: msgItem.messageBody.messageId,
  }
  handleReadCallback(reData)
}

export { callback }