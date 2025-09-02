import ChatManager from "../SQLite/chatManager"
const isJson = (str) => {
  try {
    JSON.parse(str);
    return true;
  } catch (e) {
    return false;
  }
}
export async function getDataFromTable({ id,sessionID }) {
    let data = null;
    data = await ChatManager.getChatDataByClientMsgID(id,sessionID)
    if(!data){
      return null
    }
    try {
        const { msgContent } = data
        if(msgContent&&isJson(msgContent)){
            const msgContentParse = JSON.parse(msgContent)
            data = { ...data, ...msgContentParse }
        }
    } catch (error) {
       console.log('parse msgContent error',error)
    }
    return data
}

export function debounce(func, delay) {
    let timerId
    return function (...args) {
      // 每次调用防抖函数时，先清除之前的定时器
      clearTimeout(timerId)
      // 创建一个新的定时器，在指定的延迟时间后执行传入的函数
      timerId = setTimeout(() => {
        func.apply(this, args)
      }, delay)
    }
}
export function messageIdGenerator() {
  return "xxxxxxxxxxxx4xxxyxxxyyxxxxxxxxyx".replace(/[xy]/g, (c) => {
    let r = (Math.random() * 16) | 0,
      v = c == "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}