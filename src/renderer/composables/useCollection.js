import { ref, reactive,onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAsyncData } from '@/api'
const { ipcRenderer } = window.electron;
import { MESSAGE_TYPE } from '@/constants'
import { getState, getUserInfo } from "@/store";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath,code2Translate } = useI18nPath('message.renderer.composables.useCollection');
import { createMessage } from "@/common/plugins/globalMessage";

export function useCollection() {
  const loading = ref(false)
  const collections = ref([])
  const total = ref(0)
  
  // 筛选参数
  const filters = reactive({
    type: null,
    keyword: ''
  })

  /**
   * 获取收藏列表
   */
  const getCollectionsByType = async (type) => {
    loading.value = true
    try {
      if(type==='recent'){
        await syncCollectToTable()
      }
      const list = await ipcRenderer.invoke('getCollectionListByType', type)
      collections.value = list
    } catch (error) {
      console.error('获取收藏列表错误:', error)
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * 添加收藏
   */
  const addCollection = async (data) => {
    try {
      const response = await useAsyncData('collectFile', data)
      
      if (response?.resultCode === '200') {
        ElMessage.success('收藏成功')
        return true
      } else {
        throw new Error(response?.resultDesc || '收藏失败')
      }
    } catch (error) {
      console.error('添加收藏错误:', error)
      return false
    }
  }

  /**
   * 删除收藏（带确认对话框）
   */
  const deleteCollection = async (id) => {
    try {
      await ElMessageBox.confirm('确定要删除这个收藏吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      
      return await removeCollection(id)
    } catch (error) {
      if (error !== 'cancel') {
        console.error('删除收藏错误:', error)
      }
      return false
    }
  }

  /**
   * 删除收藏（不带确认对话框）
   */
  const removeCollection = async (id) => {
    try {
      const respose =await useAsyncData('removePerFile', {
          id:id
      })
      if(respose?.resultCode === '200'){
        const result = await ipcRenderer.invoke('removeFromCollection', id)
        if (result?.success) {
          // 从列表中移除
          const index = collections.value.findIndex(item => item.id === id)
          if (index > -1) {
            collections.value.splice(index, 1)
            total.value--
          }
          return true
        } else {
          throw new Error(result?.error || '删除失败')
        }
      }
    } catch (error) {
      console.error('删除收藏错误:', error)
      return false
    }
  }

  /**
   * 更新操作时间
   */
  const updateOperateTime = async (id) => {
    try {
      await useAsyncData('updateCollectOperateTime', { id: id })
      await ipcRenderer.invoke('updateCollectOperateTime', id)
    } catch (error) {
      console.error('更新操作时间错误:', error)
      return false
    }
  }

  /**
   * 搜索收藏
   */
  const searchCollections = async (keyword) => {
    filters.keyword = keyword
    return await getCollectionsByType()
  }

  /**
   * 按类型筛选
   */
  const filterByType = async (type) => {
    return await getCollectionsByType(type)
  }

  /**
   * 重置筛选条件
   */
  const resetFilters = () => {
    filters.type = null
    filters.keyword = ''
  }

  /**
   * 刷新列表
   */
  const refresh = () => {
    return getCollectionsByType()
  }
  
  /**
   * 同步收藏到表格
   */
  const syncLoading = ref(false)
  const syncCollectToTable = async ()=>{
    try {
      syncLoading.value = true
      await ipcRenderer.invoke('syncCollectToTable')
      syncLoading.value = false
    } finally {
      syncLoading.value = false
    }
  }
  // 更新数据
  ipcRenderer.on('updateCollectData',(event,params)=>{
    const index = collections.value.findIndex(item => item.id === params.collectId)
    if (index > -1) {
      collections.value[index] = Object.assign(collections.value[index], params)
    }
  })
  onUnmounted(()=>{
    ipcRenderer.removeAllListeners('updateCollectData')
  })

  return {
    // 响应式数据
    loading,
    collections,
    total,
    filters,
    syncLoading,
    // 方法
    getCollectionsByType,
    addCollection,
    deleteCollection,
    removeCollection,
    updateOperateTime,
    searchCollections,
    filterByType,
    resetFilters,
    refresh,
    syncCollectToTable
  }
}


/**
 * 收藏消息的工具函数
 * @param {Object} chatItem - 聊天消息对象
 * @param {Object} nowSession - 当前会话对象
 * @returns {Promise<boolean>} - 收藏是否成功
 */
export async function collectMessage(chatItem, nowSession) {
  try {
    const userInfo = await getUserInfo()
    
    // 构建收藏数据
    const collectData = {
      sendUserId: chatItem.senderID,
      userId: userInfo.id,
      fileName: getFileName(chatItem),
      type: getMsgType(chatItem,nowSession),
      fileSizeStr: getFileSizeStr(chatItem),
      oriFileUrl: getOriFileUrl(chatItem),
      linkIconUrl: getLinkIconUrl(chatItem),
      content: getChatContent(chatItem, nowSession),
      width:'',
      height:''
    }
    console.log('collectData',collectData,chatItem)
    // return
    const response = await useAsyncData('collectFile', collectData)
    
    if (response?.resultCode === '200') {
      return true
    } else {
      throw new Error(response?.resultDesc || '收藏失败')
    }
  } catch (error) {
    console.error('收藏消息错误:', error)
    throw error
  }
}

/**
 * 批量收藏消息
 * @param {Array} chatItems - 聊天消息数组
 * @param {Object} nowSession - 当前会话对象
 * @returns {Promise<{success: number, failed: number}>} - 收藏结果统计
 */
export async function collectMultipleMessages(chatItems, nowSession) {
  const messageList = chatItems.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  const userInfo = await getState(`state.userInfo`);
  const msgList = messageList.map((item) => {
    let user = {};
    // 自己发的
    if (item.msgBelong === 0) {
      user = {
        _id: userInfo.id,
        name: userInfo.userName,
        avatar: userInfo.userHeadUrl,
        userGroupNick: "",
        userNick: userInfo.userNick,
      };
    } else {
      // 别人发的
      user = {
        _id: item.userId ? item.userId : item.senderID,
        name: item.userName ?? item.nickName,
        avatar: item.userHeadUrl ?? item.avatar,
        userGroupNick: item.userGroupNick ?? "",
        userNick: item.userNick ?? "",
      };
    }
    // 
    let quoteData = item.quoteData??''
    if(quoteData){
      // 别人引用的可能是加密的，使用解密后的重新赋值
      if(quoteData.text&&Array.isArray(quoteData .text)&&item.quotedMsgInfo){
        quoteData.text = item.quotedMsgInfo.msgContent
      }
      quoteData.revoked = item.revoked
    }

    const target = {
      _id: item.clientMsgID,
      messageType: item.msgType,
      text: item.msgType === 0 ? item.msgContent : "",
      createdAt: item.msgTime,
      msgTime:item.msgTime,
      user,
      quoteData:JSON.stringify(item.quoteData)
    };
    // 图片
    if (item.msgContent) {
      if (item.msgType === MESSAGE_TYPE.IMAGE) {
        const parseMsgContent = JSON.parse(item.msgContent);
        const imageMsg = {
          ...item,
          image: parseMsgContent.thumbURL,
          imageHeight: parseMsgContent.picHeight,
          imageWidth: parseMsgContent.picWidth,
          originalURL: parseMsgContent.picOriginalURL,
          thumbWidth: parseMsgContent.thumbWidth,
          thumbHeight: parseMsgContent.thumbHeight,
          picSuffix: parseMsgContent.picSuffix,
          // pc没有这两个字段, 不加的话，移动端点击大图不显示，暂时使用picOriginalURL
          fileReduceUrl: parseMsgContent.picOriginalURL,
          // picName:parseMsgContent.picName,
          localUrl:parseMsgContent.localUrl
        };
        Object.assign(target, imageMsg);
      } else if (item.msgType === MESSAGE_TYPE.VIDEO) {
        const fileSuffix = item.fileSuffix
        let videoName = item.fileName
        if(!videoName.includes(fileSuffix)){
          videoName = videoName+'.'+fileSuffix
        }
        const videoMsg = {
          ...item,
          video: item.fileURL,
          videoImage: item.videoImageUrl,
          fileSize: item.fileSize,
          videoImageHeight: 1920,
          videoImageWidth: 1080,
          videoName: videoName,
          isState: item.msgState,
        };
        Object.assign(target, videoMsg);
      } else if (item.msgType === MESSAGE_TYPE.FILE) {
        const fileMsg = {
          ...item,
          File:{
            ...item.File,
            fileName: item.fileName,
            fileSize: item.fileSize,
            fileSuffix: item.fileSuffix,
            type: item.fileType,
            uri: item.fileURL,
          },
        };
        Object.assign(target, fileMsg);
      } else if (item.msgType === MESSAGE_TYPE.OUTLINK) {
        const outLinkMsg = {
          MESSAGE_TYPE: item.msgType,
          linkContent: item.msgContent,
        };
        Object.assign(target, outLinkMsg);
      }
    }
    return target;
  });
  let fileName = nowSession.sessionNam
  if(nowSession.thirdType==0){
    const friend = await window.api.getFriendByUserId(nowSession.thirdID)
    fileName = `${getI18nPath('chatMessages',{friendName:friend.userNick,userName:userInfo.userNick})}`
  }else{
    fileName = `${getI18nPath('groupChatMessages')}` 
  }
  const collectData = {
    sendUserId: nowSession.thirdID,
    userId: userInfo.id,
    fileName: fileName,
    type: nowSession.thirdType==0?9:10,
    fileSizeStr: '',
    oriFileUrl: '',
    linkIconUrl: '',
    content: JSON.stringify(msgList),
    width:'',
    height:''
  };
  const response = await useAsyncData('collectFile', collectData)
  if (response?.resultCode === '200') {
    return true
  } else {
    createMessage(code2Translate(response.resultCode,'收藏失败'))
    throw new Error(response?.resultDesc || '收藏失败')
  }
}

/**
 * 获取文件名
 */
function getFileName(chatItem) {
  switch (chatItem.msgType) {
    case MESSAGE_TYPE.IMAGE: // 图片
      return chatItem?.picOriginalURL.split('/').pop() || ''
    case MESSAGE_TYPE.FILE: // 文件
      return chatItem.fileName || ''
    case MESSAGE_TYPE.VIDEO: 
      return chatItem.fileName || ''
    case MESSAGE_TYPE.FORWARD: 
      return '聊天记录'
    case MESSAGE_TYPE.OUTLINK:
      return chatItem.name || ''
    default:
      return `聊天记录`
  }
}

/**
 * 获取文件类型
 */
function getMsgType(chatItem,nowSession) {
  switch (chatItem.msgType) {
    case 0: // 文本消息
    case 25: // 引用
      return '9' // 聊天记录类型
    case 1: // 图片
      return '6' // 图片类型
    case 5: // 文件
      return '7' // 文件类型
    case 70: // 链接
      return '8' // 链接类型
    case 13: // 视频
      return '12' // 视频类型
    case 69: // 合并转发
     const isGroup = nowSession.thirdType==1
      return isGroup?'10':'9' // 聊天记录类型
    default:
      return '7' // 默认文件类型
  }
}

/**
 * 获取文件大小字符串
 */
function getFileSizeStr(chatItem) {
  if (chatItem.msgType === 5 || chatItem.msgType === 13) {
    try {
      const msgContent = JSON.parse(chatItem.msgContent || '{}')
      return msgContent.fileSize || ''
    } catch {
      return ''
    }
  }else{
    return ''
  }
}

/**
 * 获取原始文件URL
 */
function getOriFileUrl(chatItem) {
  if (chatItem.msgType === MESSAGE_TYPE.FILE || chatItem.msgType === MESSAGE_TYPE.VIDEO) {
    return chatItem.fileURL 
  }
  if (chatItem.msgType === MESSAGE_TYPE.IMAGE) {
    return chatItem.picOriginalURL 
  }
  if (chatItem.msgType === MESSAGE_TYPE.OUTLINK) {
    return chatItem.content || ''
  }

  return ''
}

/**
 * 获取链接图标URL
 */
function getLinkIconUrl(chatItem) {
  if (chatItem.msgType === MESSAGE_TYPE.OUTLINK) {
    return chatItem.logo
  }
  if (chatItem.msgType === MESSAGE_TYPE.VIDEO) {
    return chatItem.videoImageUrl
  }
  return ''
}

/**
 * 获取聊天记录预览
 */
function getFirstChatMessage(chatItem) {
  if (chatItem.msgType === 0 || chatItem.msgType === 25) {
    // 文本消息
    return JSON.stringify([{
      name: chatItem.senderNick || chatItem.senderName || '未知用户',
      text: chatItem.msgContent?.substring(0, 100) || ''
    }])
  }
  
  if (chatItem.msgType === 70) {
    // 引用消息
    try {
      const quoteContent = JSON.parse(chatItem.msgContent || '{}')
      return JSON.stringify([{
        name: chatItem.senderNick || chatItem.senderName || '未知用户',
        text: quoteContent.text?.substring(0, 100) || ''
      }])
    } catch {
      return JSON.stringify([])
    }
  }
  
  return JSON.stringify([])
}

/**
 * 获取完整聊天内容
 */
function getChatContent(chatItem, nowSession) {
  const chatData = {
    user: {
      name: chatItem.senderNick || chatItem.senderName || '未知用户',
      userNick: chatItem.senderNick || chatItem.senderName || '未知用户',
      avatar: chatItem.senderAvatar || ''
    },
    text: '',
    createdAt: new Date(chatItem.msgTime).toISOString(),
    quoteData: null
  }

  switch (chatItem.msgType) {
    case 0: // 文本消息
    case 25: // 自定义文本
      chatData.text = chatItem.msgContent || ''
      break
    case 1: // 图片
      chatData.text = '[图片]'
      break
    case 5: // 文件
      chatData.text = `[文件] ${chatItem.fileName || '未知文件'}`
      break
    case 8: // 链接
      chatData.text = '[链接分享]'
      break
    case 13: // 视频
      chatData.text = '[视频]'
      break
    case 70: // 引用消息
      try {
        const quoteContent = JSON.parse(chatItem.msgContent || '{}')
        chatData.text = quoteContent.text || ''
        if (quoteContent.quoteMsg) {
          chatData.quoteData = {
            user: {
              name: quoteContent.quoteMsg.senderNick || '未知用户'
            },
            text: quoteContent.quoteMsg.msgContent || ''
          }
        }
      } catch {
        chatData.text = '[引用消息]'
      }
      break
    default:
      chatData.text = '[不支持的消息类型]'
  }

  return JSON.stringify([chatData])
}

/**
 * 获取URL标题
 */
function getUrlTitle(chatItem) {
  if (chatItem.msgType === 8) {
    try {
      const msgContent = JSON.parse(chatItem.msgContent || '{}')
      return msgContent.title || msgContent.url || ''
    } catch {
      return ''
    }
  }
  return ''
}

/**
 * 检查消息是否可以收藏
 */
export function canCollectMessage(chatItem) {
  // 支持收藏的消息类型
  const supportedTypes = [0, 1, 5, 13, 25, 30, 70]
  
  // 检查消息类型
  if (!supportedTypes.includes(chatItem.msgType)) {
    return false
  }
  
  // 检查消息状态（必须是已发送成功的消息）
  if (chatItem.msgState !== 2) {
    return false
  }
  
  // 对于文件和视频，检查是否已下载
  if ((chatItem.msgType === 5 || chatItem.msgType === 13) && chatItem.fileState !== 1) {
    return false
  }
  
  return true
}