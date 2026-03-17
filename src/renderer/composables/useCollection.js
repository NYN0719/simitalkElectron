import { ref, reactive, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAsyncData } from '@/api'
const { ipcRenderer } = window.electron;
import { MESSAGE_TYPE, FORWARD_MSG_TYPE } from '@/constants'
import { getState, getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath, code2Translate } = useI18nPath('message.renderer.composables.useCollection');
const { getI18nPath: getCollectI18nPath } = useI18nPath('message.renderer.components.collect.index');
import { createMessage } from "@/common/plugins/globalMessage";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { formatBytes } from "@/common/utils";
const FILE_TYPE = {
  IMAGE: '6',
  VIDEO: '12',
  FILE: '7',
  LINK: '8',
  SINGLE_CHAT: '9',
  GROUP_CHAT: '10',
  AUDIO: '13',
  SYSTEM_FORWARD: '14',
}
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
  const getCollectionsByType = async (type,isLoading = true) => {
    if(isLoading){
      loading.value = true
    }
    try {
      if (type === 'recent') {
        await syncCollectToTable()
      }
      const list = await ipcRenderer.invoke('getCollectionListByType', type)
      collections.value = list.map((item)=>{
        return {
          ...item,
          isSelected: false,
          downloadStatus: item.downloadStatus??'silence',
          videoImageDownloadStatus: item.videoImageDownloadStatus??'silence',
        }
      })
      // 按照operateTime 排序
      if(type === 'recent'){
        collections.value = collections.value.sort((a,b)=>{
          let aTime = a.operateTime??a.createTime
          let bTime = b.operateTime??b.createTime
          return new Date(bTime).getTime() - new Date(aTime).getTime()
        })
      }else{
        collections.value = collections.value.sort((a,b)=>{
          return new Date(b.createTime).getTime() - new Date(a.createTime).getTime()
        })
      }
    } catch (error) {
      console.error('获取收藏列表错误:', error)
      return null
    } finally {
      loading.value = false
    }
  }


  const removeCollection = async (id) => {
    try {
      const respose = await useAsyncData('removePerFile', {
        id: id
      })
      if (respose?.resultCode === '200') {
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
          throw new Error(result?.error)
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
    if (!keyword || keyword.trim() === '') {
      // 如果没有搜索关键词，返回当前类型的数据
      return await getCollectionsByType()
    }

    // 有搜索关键词时，获取全量数据进行搜索
    loading.value = true
    try {
      const allData = await ipcRenderer.invoke('getAllCollectionList')
      const searchResults = filterCollectionsByKeyword(allData, keyword.trim())
      collections.value = searchResults
      return searchResults
    } catch (error) {
      console.error('搜索收藏错误:', error)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * 根据关键词过滤收藏数据
   */
  const filterCollectionsByKeyword = (data, keyword) => {
    if (!keyword) return data

    const lowerKeyword = keyword.toLowerCase()

    return data.filter(item => {
      item.fileType = String(item.fileType)
      // 搜索用户名
      if (item.sendUserName && item.sendUserName.toLowerCase().includes(lowerKeyword)) {
        return true
      }
      // 搜索文件名
      if ([FILE_TYPE.LINK, FILE_TYPE.FILE].includes(item.fileType) && item.fileName && item.fileName.toLowerCase().includes(lowerKeyword)) {
        return true
      }
      // 搜索聊天记录标题
      if ([FILE_TYPE.SINGLE_CHAT, FILE_TYPE.GROUP_CHAT].includes(item.fileType) && item.fileName && item.fileName.toLowerCase().includes(lowerKeyword)) {
        return true
      }
      // 搜索聊天记录内容
      if (item.chatContent&&[FILE_TYPE.SINGLE_CHAT, FILE_TYPE.GROUP_CHAT].includes(item.fileType)) {
        try {
          const chatList = JSON.parse(item.chatContent)
          if (Array.isArray(chatList)) {
            return chatList.some(chat => {
              const text = chat.text??''
              const user = chat.user.name??''
              // 文件名搜索
              if(chat.messageType==MESSAGE_TYPE.FILE){
                const fileName = chat?.File?.fileName??''
                return text.toLowerCase().includes(lowerKeyword)||user.toLowerCase().includes(lowerKeyword)||fileName.toLowerCase().includes(lowerKeyword)
              }
              return text.toLowerCase().includes(lowerKeyword)||user.toLowerCase().includes(lowerKeyword)
            })
          }
        } catch (error) {
          console.log('chatContent解析失败',error)
        }
      }
      
      // 搜索系统转发内容
      if (item.fileType === FILE_TYPE.SYSTEM_FORWARD && item.chatContent) {
        try {
          const systemForward = JSON.parse(item.chatContent)?.systemForward
          if (systemForward) {
            // 搜索标题
            if (systemForward.title && systemForward.title.toLowerCase().includes(lowerKeyword)) {
              return true
            }
          }
        } catch (error) {
          console.log('系统转发内容解析失败', error)
        }
      }

      return false
    })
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
  const syncCollectToTable = async () => {
    try {
      syncLoading.value = true
      await ipcRenderer.invoke('syncCollectToTable')
      syncLoading.value = false
    } finally {
      syncLoading.value = false
    }
  }
  // 更新数据
  ipcRenderer.on('updateCollectData', (event, params) => {
    const index = collections.value.findIndex(item => item.id === params.collectId)
    if (index > -1) {
      collections.value[index] = Object.assign(collections.value[index], params)
    }
  })
  const forwardMsgList = ref([])
  const forwardSessionShow = ref(false)
  const forwardType = ref(FORWARD_MSG_TYPE.SINGLE)
  const getMsgList = async (item) => {
    forwardType.value = FORWARD_MSG_TYPE.SINGLE
    try {
      forwardMsgList.value = await genForwardMsg(item)

    } catch (error) {
      console.error('构建转发消息列表失败:', error)
      forwardMsgList.value = []
    }
  }
  const genForwardMsg = async (item,isSingle = true) => {
    const userInfo = await getUserInfo()
    let forwardMsg = []
      switch (item.fileType) {
        case '0':
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        // 旧版本兼容类型
          forwardMsg = createOldCompatibleMessage(item, userInfo)
          break
        case '6': // 图片类型
          forwardMsg = createImageMessage(item, userInfo)
          break
        case '7': // 文件类型
          forwardMsg = createFileMessage(item, userInfo)
          break
        case '8': // 链接类型
          forwardMsg = createLinkMessage(item, userInfo)
          break
        case '9': // 单聊聊天记录
        case '10': // 群聊聊天记录
          let msgList = []
          if (typeof item.chatContent === 'string') {
            msgList = JSON.parse(item.chatContent)
          } else if (Array.isArray(item.chatContent)) {
            msgList = item.chatContent
          }
          // 只有一条单条转发的文本消息，作为文本消息处理
          if(msgList.length === 1&&msgList[0].messageType === MESSAGE_TYPE.TEXT){
            forwardMsg = createTextMessage(msgList[0], userInfo)
            break 
          }
          if(isSingle){
            forwardType.value = FORWARD_MSG_TYPE.MERGED
          }
          forwardMsg = createChatMessage(item, userInfo)
          break
        case '12': // 视频类型
          forwardMsg = createVideoMessage(item, userInfo)
          break
        case '13': // 语音类型
          forwardMsg = createVoiceMessage(item, userInfo)
          break
        case '14': // 官方转发
          forwardMsg = createSystemForwardMessage(item, userInfo)
          break
        default:
          // 默认作为文本消息处理
          forwardMsg = createTextMessage(item, userInfo)
          break
      }
      // 保留收藏中的转发来源信息；若无则标记跳过，避免被当成当前用户发出的转发
      if (item.messageOrigin) {
        forwardMsg = forwardMsg.map(msg => ({ ...msg, messageOriginAuthor: item.messageOrigin }))
      } else {
        forwardMsg = forwardMsg.map(msg => ({ ...msg, __skipOriginAuthor: true }))
      }
      return forwardMsg
  }
  // 处理转发收藏
  const handleForwardCollection = async (item) => {
    try {
      await getMsgList(item)
      forwardSessionShow.value = true
    } catch (error) {
      console.error('处理转发收藏失败:', error)
    }
  }

  // 处理多选转发收藏
  const handleMultiForwardCollection = async (multiCollectList) => {
    try {
      if(multiCollectList.length === 0){
        createMessage(getI18nPath('selectAtLeastOne'))
        return
      }
      // 逐条转发
      forwardType.value = FORWARD_MSG_TYPE.MULTI_ONE_BY_ONE
      forwardSessionShow.value = true
      forwardMsgList.value = []
      for(let i = 0; i < multiCollectList.length; i++){
        let data = await genForwardMsg(multiCollectList[i],false)
        let msg = {
          isMerged:(multiCollectList[i].fileType==='9'||multiCollectList[i].fileType==='10')&&data.length>1,
          data,
        }
        forwardMsgList.value.push(msg)
      }
      return forwardMsgList.value
    } catch (error) {
      console.error('处理多选转发收藏失败:', error)
    }
  }

  // 处理多选删除收藏
  const handleMultiDeleteCollection = async () => {
    try {
      const collectIds = collections.value.reduce((acc, item) => {
        if(item.isSelected){
          acc.push(item.id)
        }
        return acc
      }, [])
      if(collectIds.length === 0){
        createMessage(getI18nPath('selectAtLeastOne'))
        return
      }
      await ElMessageBox.confirm('确定要删除选中的收藏吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      console.log('多选删除收藏:', collectIds)
      // await removeCollection(collectIds)
    } catch (error) {
      console.error('处理多选删除收藏失败:', error)
    }
  }

  onUnmounted(() => {
    ipcRenderer.removeAllListeners('updateCollectData')
  })

  return {
    // 响应式数据
    loading,
    collections,
    total,
    filters,
    syncLoading,
    forwardMsgList,
    forwardSessionShow,
    forwardType,
    // 方法
    getCollectionsByType,
    removeCollection,
    updateOperateTime,
    searchCollections,
    filterByType,
    resetFilters,
    refresh,
    syncCollectToTable,
    handleForwardCollection,
    filterCollectionsByKeyword,
    handleMultiForwardCollection,
    handleMultiDeleteCollection
  }
}

/**
 * 创建图片消息结构
 */
function createImageMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()
  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.IMAGE,
    msgType: MESSAGE_TYPE.IMAGE,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    localUrl: item.localUrl,
    msgContent: JSON.stringify({
      picWidth: item.width || 200,
      picHeight: item.height || 200,
      picSuffix: item.oriFileUrl.split('.').pop(),
      thumbWidth: item.width || 200,
      thumbHeight: item.height || 200,
      thumbURL: item.oriFileUrl,
      picOriginalURL: item.oriFileUrl,
    })
  }]
}

/**
 * 创建文件消息结构
 */
function createFileMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()

  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.FILE,
    msgType: MESSAGE_TYPE.FILE,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    localUrl: item.localUrl,
    msgContent: JSON.stringify({
      fileName: item.fileName,
      fileSize:  item.fileSizeStr || item.fileSize || 0,
      fileSuffix: getFileSuffix(item.fileName),
      fileType: getFileType(item.fileName),
      localUrl: item.localUrl,
      fileURL: item.oriFileUrl,
      isUpload: false,
      fileState: item.localUrl ? 1 : 0,
    })
  }]
}


/**
 * 创建旧版本兼容消息结构
 */
function createOldCompatibleMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()
  // 过滤掉文件名中的_$outside$_
  const fileUrl = item.oriFileUrl.replace(/_\$outside\$\_/, '');
  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.FILE,
    msgType: MESSAGE_TYPE.FILE,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    localUrl: item.localUrl,
    msgContent: JSON.stringify({
      fileName: item.fileName,
      fileSize: item.fileSizeStr || item.fileSize,
      fileSuffix: getFileSuffix(item.fileName),
      fileType: getFileType(item.fileName),
      localUrl: item.localUrl,
      fileURL: fileUrl,
      isUpload: false,
      fileState: item.localUrl ? 1 : 0,
    })
  }]
}

/**
 * 创建视频消息结构
 */
function createVideoMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()

  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.VIDEO,
    msgType: MESSAGE_TYPE.VIDEO,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    localUrl: item.localUrl,
    msgContent: JSON.stringify({
      fileName: item.fileName,
      fileSize: item.fileSizeStr,
      fileSuffix: getFileSuffix(item.fileName),
      fileType: getFileType(item.fileName),
      videoImageLocalUrl: item.videoImageLocalUrl,
      localUrl: item.localUrl,
      fileURL: item.oriFileUrl,
      videoImageUrl: item.linkIconUrl,
      videoImageHeight: item.height || 1920,
      videoImageWidth: item.width || 1080,
      isUpload: false,
      fileState: item.localUrl ? 1 : 0,
    })
  }]
}

/**
 * 创建链接消息结构
 */
function createLinkMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()

  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.OUTLINK,
    msgType: MESSAGE_TYPE.OUTLINK,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    msgContent: JSON.stringify({
      content: item.oriFileUrl,
      name: item.fileName,
      logo: item.linkIconUrl,
    })
  }]
}

/**
 * 创建聊天记录消息结构
 */
function createChatMessage(item) {
  try {
    // 如果content是字符串，尝试解析为JSON
    let msgList = []
    if (typeof item.chatContent === 'string') {
      msgList = JSON.parse(item.chatContent)
    } else if (Array.isArray(item.chatContent)) {
      msgList = item.chatContent
    }
    // 确保每条消息都有正确的结构
    return msgList.map(e => {
      let baseData = {
        ...e,
        ...e.user,
        msgType: e.messageType,
        clientMsgID:e._id,
        _id:e._id,
      }
      if (e.messageType === MESSAGE_TYPE.TEXT) {
        return {
          ...baseData,
          msgContent: e.text
        }
      } else if(e.messageType === MESSAGE_TYPE.OUTLINK) {
        return {
          ...baseData,
          msgContent: e.linkContent
        }
      }else if(e.messageType === MESSAGE_TYPE.FILE) {
        let msgContent = {}
        try {
          msgContent = e.msgContentJson || JSON.parse(e.msgContent);
        } catch (error) {
          msgContent = e.File || {};
        }
        // 优先使用 msgContent 中的值，如果没有则使用 e.File 中的值
        // 注意：不要使用 e.fileName 等，因为 baseData 中可能包含其他文件的信息
        const fileName = msgContent.fileName || msgContent.name || e.File?.fileName || "";
        const fileSize = msgContent.fileSize || e.File?.fileSize || 0;
        const fileSuffix = msgContent.fileSuffix || e.File?.fileSuffix || "";
        const fileType = msgContent.fileType || msgContent.type || e.File?.type || "";
        const fileURL = msgContent.fileURL || msgContent.uri || e.File?.uri || "";
        const localUrl = e.localUrl || msgContent.fileURL|| e.File?.localUrl || "";
        return {
          ...baseData,
          fileName: fileName,
          fileSize: fileSize,
          fileSuffix: fileSuffix,
          fileType: fileType,
          fileURL: fileURL,
          localUrl: localUrl,
          msgContent: JSON.stringify({
            ...e?.File,
            fileName: fileName,
            fileSize: fileSize,
            fileSuffix: fileSuffix,
            fileType: fileType,
            fileURL: fileURL,
            isUpload: false,
            localUrl: localUrl,
            fileState: localUrl ? 1 : 0,
          })
        }
      }else if(e.messageType === MESSAGE_TYPE.IMAGE) {
        return {
          ...baseData,
          msgContent: JSON.stringify({
            ...e,
            thumbURL:e.image,
            picHeight:e.imageHeight,
            picWidth:e.imageWidth,
            picOriginalURL:e.originalURL,
            thumbWidth:e.imageWidth,
            thumbHeight:e.imageHeight,
            picSuffix:e.picSuffix,
            fileReduceUrl:e.originalURL,
            localUrl:e.localUrl,
          })
        }
      }else if(e.messageType === MESSAGE_TYPE.VIDEO) {
        return {
          ...baseData,
          fileSuffix:e.fileSuffix,
          fileName:e.videoName,
          fileURL:e.video,
          videoImageUrl:e.videoImage,
          fileSize:e.fileSize,
          localUrl:e.localUrl,
          fileState:0,
          percentage:0,
          msgState:e.isState,
          fileState: e.localUrl ? 1 : 0,
          msgContent: JSON.stringify({
            ...e,
            fileSuffix:e.fileSuffix,
            fileName:e.videoName,
            fileURL:e.video,
            videoImageUrl:e.videoImage,
            fileSize:e.fileSize,
            localUrl:e.localUrl,
            percentage:0,
            msgState:e.isState,
            fileState: e.localUrl ? 1 : 0,
          })
        }
      }else if(e.messageType === MESSAGE_TYPE.VOICE) {
        return {
          ...baseData,
          msgContent: JSON.stringify({
            ...e,
          })
        }
      } else {
        return {
          ...e,
          ...e.user,
          msgType: e.messageType,
        }
      }
    })
  } catch (error) {
    console.error('解析聊天记录失败:', error)
  }
}

/**
 * 创建文本消息结构
 */
function createTextMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = `${userInfo.id}_${msgTime}_${Math.random().toString(36).substr(2, 9)}`

  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.TEXT,
    msgType: MESSAGE_TYPE.TEXT,
    text: item.text || '',
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    quoteData: '',
    msgContent: item.text || ''
  }]
}

/**
 * 创建语音消息结构
 */
function createVoiceMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()
  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.VOICE,
    msgType: MESSAGE_TYPE.VOICE,
    createdAt: msgTime,
    msgTime: msgTime,
     user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    msgContent: JSON.stringify({
      voiceURL: item.voiceURL,
      voiceTime: item.voiceTime,
      voiceSize: item.voiceSize,
      voiceSuffix: item.voiceSuffix,
      localUrl: item.localUrl,
    })
  }]
}

/**
 * 创建官方转发消息结构
 */
function createSystemForwardMessage(item, userInfo) {
  const msgTime = Date.now()
  const clientMsgID = messageIdGenerator()

  // 解析收藏时存储的内容
  let content = {}
  try {
    const parsed = item.content || item.chatContent || ''
    const data = parsed ? JSON.parse(parsed) : []
    const payload = Array.isArray(data) ? data[0] : data
    if (payload?.systemForward) {
      content = payload.systemForward
    } else if (payload?.msgContent) {
      content = JSON.parse(payload.msgContent)
    } else {
      content = payload || {}
    }
  } catch (error) {
    content = {}
  }

  // 原始 msgContent（优先使用收藏时保存的）
  let rawMsgContent = ''
  try {
    if (item.content) {
      const data = JSON.parse(item.content)
      rawMsgContent = Array.isArray(data) && data[0]?.msgContent ? data[0].msgContent : ''
    }
  } catch (error) {
    rawMsgContent = ''
  }
  if (!rawMsgContent && Object.keys(content).length) {
    rawMsgContent = JSON.stringify(content)
  }

  return [{
    _id: clientMsgID,
    messageType: MESSAGE_TYPE.SYSTEM_FORWARD,
    msgType: MESSAGE_TYPE.SYSTEM_FORWARD,
    createdAt: msgTime,
    msgTime: msgTime,
    user: {
      _id: userInfo.id,
      name: userInfo.userNick,
      avatar: userInfo.userHeadUrl,
      userGroupNick: '',
      userNick: userInfo.userNick,
    },
    msgContent: rawMsgContent || item.msgContent || '',
    systemForward: content
  }]
}

/**
 * 获取文件后缀
 */
function getFileSuffix(fileName) {
  if (!fileName) return ''
  const lastDotIndex = fileName.lastIndexOf('.')
  return lastDotIndex > -1 ? fileName.substring(lastDotIndex + 1) : ''
}

/**
 * 获取文件类型
 */
function getFileType(fileName) {
  const suffix = getFileSuffix(fileName).toLowerCase()
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp']
  const videoTypes = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'mkv']
  const docTypes = ['doc', 'docx']
  const xlsTypes = ['xls', 'xlsx']
  const pdfTypes = ['pdf']
  const zipTypes = ['zip', 'rar', '7z', 'tar', 'gz']

  if (imageTypes.includes(suffix)) return '0'
  if (videoTypes.includes(suffix)) return '1'
  if (docTypes.includes(suffix)) return '2'
  if (xlsTypes.includes(suffix)) return '3'
  if (pdfTypes.includes(suffix)) return '4'
  if (zipTypes.includes(suffix)) return '6'
  return '5'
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
      type: getMsgType(chatItem, nowSession),
      fileSizeStr: getFileSizeStr(chatItem),
      oriFileUrl: getOriFileUrl(chatItem),
      linkIconUrl: getLinkIconUrl(chatItem),
      content: getChatContent(chatItem, nowSession, userInfo),
      width: chatItem.thumbWidth || chatItem.videoImageWidth|| '',
      height: chatItem.thumbHeight || chatItem.videoImageHeight ||'',
    }
    const messageOrigin = chatItem.messageOriginAuthor || chatItem.messageBody?.messageOriginAuthor || null;
    if (messageOrigin) {
      collectData.messageOrigin = messageOrigin;
    }
    // 语音消息
    if(chatItem.msgType == MESSAGE_TYPE.VOICE){
      collectData.sendUserId = nowSession.thirdType == 0 ? chatItem.senderID : nowSession.thirdID
      collectData.customParams = nowSession.thirdType == 0 ? '1' : '2'
    }
    if(collectData.type=='10'){
      collectData.sendUserId = nowSession.thirdID
    }
    const response = await useAsyncData('collectFile', collectData)
    if (response&&response?.resultCode === '200') {
      return true
    } else {
      throw new Error(code2Translate(response.resultCode, getI18nPath('collectFailed')))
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
  // 如果多选只有一条，按照单条收藏处理
  if (chatItems.length === 1) {
    return await collectMessage(chatItems[0], nowSession)
  }
   // 系统消息
  const isSystemForward = nowSession.thirdID === 'system'
  const messageList = chatItems.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  const userInfo = await getState(`state.userInfo`);
  const chatStore = useChatStore()
  const msgList = messageList.map((item) => {
    let user = {};
    // 自己发的
    if (item.msgBelong === 0) {
      user = {
        _id: userInfo.id,
        name: userInfo.userNick,
        avatar: userInfo.userHeadUrl,
        userGroupNick: "",
        userNick: userInfo.userNick,
      };
    } else {
      console.log('item.userId', item)
      let name = isSystemForward ? getCollectI18nPath('systemForward') : item.userNick ?? ''
      const avatar = isSystemForward ? chatStore.systemNoticeConfig?.head_url || '' : (item.userHeadUrl ?? item.avatar)
      // 别人发的
      user = {
        _id: item.userId ? item.userId : item.senderID,
        name: name,
        avatar: avatar,
        userGroupNick: item.userGroupNick ?? "",
        userNick: name,
      };
    }
    const quoteData = generateQuoteData(item)
    const target = {
      _id: item.clientMsgID,
      messageType: item.msgType,
      text: item.msgType === 0 ? item.msgContent : "",
      createdAt: item.msgTime,
      msgTime: item.msgTime,
      user,
      quoteData: quoteData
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
          localUrl: parseMsgContent.localUrl
        };
        Object.assign(target, imageMsg);
      } else if (item.msgType === MESSAGE_TYPE.VIDEO) {
        const fileSuffix = item.fileSuffix
        let videoName = item.fileName
        if (!videoName.includes(fileSuffix)) {
          videoName = videoName + '.' + fileSuffix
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
          File: {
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
      else if (item.msgType === MESSAGE_TYPE.SYSTEM_FORWARD) {
        const sysMsg = {
          msgContent: item.msgContent,
          simiOfficialContent: item.msgContent,
        };
        Object.assign(target, sysMsg);
      }
      else if (item.msgType === MESSAGE_TYPE.QUOTE) {
        const quoteMsg = {
          messageType: MESSAGE_TYPE.TEXT,
          text: JSON.parse(item.msgContent).text,
        }
        Object.assign(target, quoteMsg);
      }else if (item.msgType === MESSAGE_TYPE.VOICE) {
        const voiceMsg = {
          ...item,
          Voice: item.voiceURL,
          VoiceTime: item.voiceTime,
          VoiceSize: item.voiceSize,
        };
        Object.assign(target, voiceMsg);
      }
    }
    return target;
  });
  let fileName = nowSession.sessionNam
 
  if(isSystemForward){
    fileName = `${getCollectI18nPath('systemForward')}`
  } else if (nowSession.thirdType == 0) {
    const friend = await window.api.getFriendByUserId(nowSession.thirdID)
    fileName = `${getI18nPath('chatMessages', { friendName: friend.userNick, userName: userInfo.userNick })}`
  } else {
    fileName = `${getI18nPath('groupChatMessages')}`
  }
  const firstMetaMessage = msgList.find(item=>item.messageType === MESSAGE_TYPE.IMAGE || item.messageType === MESSAGE_TYPE.VIDEO)
  const isFirstImage = firstMetaMessage?.messageType === MESSAGE_TYPE.IMAGE
  const isFirstVideo = firstMetaMessage?.messageType === MESSAGE_TYPE.VIDEO
  let linkIconUrl = '', oriFileUrl = '', iconType = ''
  if (isFirstImage) {
    oriFileUrl = firstMetaMessage.originalURL
    linkIconUrl = firstMetaMessage.originalURL
    iconType = 1
  } else if (isFirstVideo) {
    linkIconUrl = firstMetaMessage.videoImage
    oriFileUrl = firstMetaMessage.video
    iconType = 2
  }
  let sendUserId = nowSession.thirdID
  // 系统转发消息，发送人id固定为100，服务端根据这个id区分是否展示官方转发标签,和移动端保持一致
  if(isSystemForward){
    const firstMsg = messageList[0]
    sendUserId = 100
  }
  const collectData = {
    sendUserId: sendUserId,
    userId: userInfo.id,
    fileName: fileName,
    type: nowSession.thirdType == 0 ? 9 : 10,
    fileSizeStr: '',
    oriFileUrl: oriFileUrl,
    linkIconUrl: linkIconUrl,
    content: JSON.stringify(msgList),
    iconType: iconType,
    width: '',
    height: ''
  };
  // 服务端要求 单聊和群聊不传原始文件URL
  if(collectData.type==9||collectData.type==10){
    delete collectData.oriFileUrl
  }
  const response = await useAsyncData('collectFile', collectData)
  if (response?.resultCode === '200') {
    return true
  } else {
    throw new Error(code2Translate(response.resultCode, getI18nPath('collectFailed')))
  }
}

/**
 * 获取文件名
 */
function getFileName(chatItem) {
  switch (chatItem.msgType) {
    case MESSAGE_TYPE.TEXT:
      return '' // 单条设置为空，显示时候判断展示云收藏
    case MESSAGE_TYPE.IMAGE: // 图片
      return chatItem?.picOriginalURL.split('/').pop() || ''
    case MESSAGE_TYPE.FILE: // 文件
      return chatItem.fileName || ''
    case MESSAGE_TYPE.VIDEO:
      if(chatItem.fileName.includes(chatItem.fileSuffix)){
        return chatItem.fileName
      }else{
        return chatItem.fileName + '.' + chatItem.fileSuffix
      }
    case MESSAGE_TYPE.OUTLINK:
      // 换行过滤
      return chatItem.name.replace(/[\r\n]/g, ' ') || ''
    default:
      return ``
  }
}

/**
 * 获取文件类型
 */
function getMsgType(chatItem, nowSession) {
  switch (chatItem.msgType) {
    case MESSAGE_TYPE.TEXT: // 文本消息
    case MESSAGE_TYPE.QUOTE: // 引用
    case MESSAGE_TYPE.VOICECALL: // 名片
      return nowSession.thirdType == 0 ? '9' : '10' // 聊天记录类型
    case MESSAGE_TYPE.IMAGE: // 图片
      return '6' // 图片类型
    case MESSAGE_TYPE.FILE: // 文件
      return '7' // 文件类型
    case MESSAGE_TYPE.OUTLINK: // 链接
      return '8' // 链接类型
    case MESSAGE_TYPE.VIDEO: // 视频
      return '12' // 视频类型
    case MESSAGE_TYPE.VOICE: // 语音消息
      return '13' // 语音类型
    case MESSAGE_TYPE.SYSTEM_FORWARD:
      return '14' // 官方转发消息
    default:
      return '7' // 默认文件类型
  }
}

/**
 * 获取文件大小字符串
 */
function getFileSizeStr(chatItem) {
  if (chatItem.msgType === MESSAGE_TYPE.FILE || chatItem.msgType === MESSAGE_TYPE.VIDEO) {
    try {
      const msgContent = JSON.parse(chatItem.msgContent || '{}')
      return formatBytes(msgContent.fileSize) || ''
    } catch {
      return ''
    }
  }else if (chatItem.msgType === MESSAGE_TYPE.VOICE) {
    return formatBytes(chatItem.voiceSize) || ''
  }else {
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
  if (chatItem.msgType === MESSAGE_TYPE.VOICE) {
    return chatItem.voiceURL
  }

  return ''
}

/**
 * 获取链接图标URL
 */
function getLinkIconUrl(chatItem) {
  if (chatItem.msgType === MESSAGE_TYPE.OUTLINK) {
    return chatItem.logo??''
  }
  if (chatItem.msgType === MESSAGE_TYPE.VIDEO) {
    return chatItem.videoImageUrl
  }
  if(chatItem.msgType === MESSAGE_TYPE.IMAGE){
    return chatItem.thumbURL || chatItem.picOriginalURL
  }
  return ''
}


/**
 * 获取完整聊天内容
 */
function getChatContent(chatItem, nowSession, userInfo) {
  const isSelf = chatItem.senderID === userInfo.id
  const userNick = isSelf ? userInfo.userNick : chatItem.senderUserNick || chatItem.userNick || '未知用户'
  const userName = isSelf ? userInfo.userName : chatItem.senderUserName || chatItem.nickName || '未知用户'
  const userAvatar = isSelf ? userInfo.userHeadUrl : chatItem.senderUserHeadUrl || chatItem.userHeadUrl || ''
  const chatData = {
    _id: chatItem.clientMsgID,
    user: {
      _id: chatItem.senderID,
      name: userName,
      userNick: userNick,
      avatar: userAvatar
    },
    text: '',
    createdAt: chatItem.msgTime,
    msgTime: chatItem.msgTime,
    messageType: chatItem.msgType
  }
  let parseMsgContent = {}
  try {
    parseMsgContent = chatItem.msgContent?JSON.parse(chatItem.msgContent):{}
  } catch (error) {
    parseMsgContent = {}
  }
  switch (chatItem.msgType) {
    case MESSAGE_TYPE.TEXT: // 文本消息
      chatData.text = chatItem.msgContent || ''
      break
    case MESSAGE_TYPE.QUOTE: // 引用
      // 引用消息类型为文本消息
      chatData.messageType = MESSAGE_TYPE.TEXT
      chatData.text = parseMsgContent.text || ''
      chatData.quoteData = generateQuoteData(chatItem)
      break
    case MESSAGE_TYPE.VOICE:
      chatData.Voice = parseMsgContent.voiceURL
      chatData.VoiceTime = parseMsgContent.voiceTime
      chatData.VoiceSize = parseMsgContent.voiceSize
      break
    case MESSAGE_TYPE.VOICECALL: // 语音通话
      chatData.messageType = MESSAGE_TYPE.TEXT
      chatData.text = getI18nPath('voiceCall')
      break
    case MESSAGE_TYPE.SYSTEM_FORWARD:
      chatData.msgContent = chatItem.msgContent || ''
      try {
        const content = chatItem.msgContent ? JSON.parse(chatItem.msgContent) : {}
        chatData.systemForward = {
          title: content.title || '',
          mainBody: content.mainBody || '',
          images: content.images || [],
          video: content.video || '',
          videoCover: content.videoCover || ''
        }
        chatData.text = content.mainBody || content.title || ''
      } catch (error) {
        chatData.systemForward = {}
        chatData.text = ''
      }
      return JSON.stringify(chatData)
    default:
      chatData.text = '[不支持的消息类型]'
      return ''
  }

  return JSON.stringify([chatData])
}

/**
 * 检查消息是否可以收藏
 */
export function canCollectMessage(chatItem) {
  // 支持收藏的消息类型
  const supportedTypes = [0, 1, 2, 5, 13, 25, 70, MESSAGE_TYPE.SYSTEM_FORWARD]

  // 检查消息类型
  if (!supportedTypes.includes(chatItem.msgType)) {
    return false
  }

  // 检查消息状态（必须是已发送成功的消息）
  if (chatItem.msgState !== 2) {
    return false
  }

  // 对于文件和视频，检查是否已下载
  if ((chatItem.msgType === 5 ) && chatItem.fileState !== 1) {
    return false
  }

  return true
}

const generateQuoteData = (chatItem) => {
  let quoteData = chatItem.quoteData ?? ''
  if (quoteData) {
    if (quoteData.text && Array.isArray(quoteData.text) && chatItem.quotedMsgInfo) {
      quoteData.text = chatItem.quotedMsgInfo.msgContent
    }
    quoteData.revoked = chatItem.revoked
    if(chatItem.quotedMsgInfo){
      const quotedMsgInfo = chatItem.quotedMsgInfo??{}
      const msgType = quotedMsgInfo.msgType
      let newQuoteMsgData = {}
      switch(msgType){
        case MESSAGE_TYPE.VIDEO:
          newQuoteMsgData = {
            video:quotedMsgInfo.fileURL,
            videoImage:quotedMsgInfo.videoImageUrl,
            fileSize:quotedMsgInfo.fileSize,
            fileSuffix:quotedMsgInfo.fileSuffix,
            videoName:quotedMsgInfo.fileName,
            videoImageHeight:quotedMsgInfo.videoImageHeight,
            videoImageWidth:quotedMsgInfo.videoImageWidth,
            isState:2
          }
          break
        case MESSAGE_TYPE.IMAGE:
          newQuoteMsgData = {
            image:quotedMsgInfo.thumbURL||quotedMsgInfo.picOriginalURL,
            originalURL:quotedMsgInfo.picOriginalURL,
            imageHeight:quotedMsgInfo.picHeight,
            imageWidth:quotedMsgInfo.picWidth,
            picSuffix:quotedMsgInfo.picSuffix,
            isState:2
          }
          break
        case MESSAGE_TYPE.FILE:
          newQuoteMsgData = {
            File: {
              fileName:quotedMsgInfo.fileName,
              fileSize:quotedMsgInfo.fileSize,
              fileSuffix:quotedMsgInfo.fileSuffix,
              type:quotedMsgInfo.fileType,
              uri:quotedMsgInfo.fileURL,
            },
            isState:2
          }
          break
        case MESSAGE_TYPE.VOICE:
          newQuoteMsgData = {
            Voice:quotedMsgInfo.voiceURL,
            VoiceTime:quotedMsgInfo.voiceTime,
            VoiceSize:quotedMsgInfo.voiceSize,
            isState:2
          }
          break
        case MESSAGE_TYPE.ARTICLE:
          newQuoteMsgData = {
            articleContent:JSON.stringify({
              ...JSON.parse(quotedMsgInfo.msgContent),
              userNick:quotedMsgInfo.senderUserNick,
            }),
            isState:2
          }
          break
        case MESSAGE_TYPE.CARD:
          newQuoteMsgData = {
            BusinessCard:{
              userHeadUrl:quotedMsgInfo.cardAvatarURL,
              userNick:quotedMsgInfo.cardNick,
              userName:quotedMsgInfo.cardName,
              userId:quotedMsgInfo.cardID,
              userAccount:quotedMsgInfo.cardAccount,
            },
            isState:2
          }
          break
      }
     Object.assign(quoteData, newQuoteMsgData)
    }
  }
   // 撤回的数据不传quoteData
  if(chatItem.revoked){
    quoteData = ''
  }else{
    quoteData = JSON.stringify(quoteData)
  }
  return quoteData
}

export {
  createImageMessage,
  createVideoMessage,
}