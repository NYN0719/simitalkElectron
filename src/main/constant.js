const MESSAGETYPE = {
  /**
   * 文本消息
   */
  TEXT: 0,
  /**
   * 图片
   */
  IMAGE: 1,
  /**
   * 语音
   */
  VOICE: 2,
  /**
   * 红包
   */
  RED_PACKET: 4,
  /**
   * 文件
   */
  FILE: 5,
  /**
   * 个人名片
   */
  CARD: 6,
  /**
   * 对方领取自己发送的红包
   */
  RECEIVEREDENVELOPES: 8,
  /**
   * 撤回消息
   */
  REVOKE: 9,
  /**
   * 群公告
   */
  GROUPANNOUNCEMENT: 11,
  /**
   * 加入群的消息
   */
  ADDGROUP: 12,
  /**
   * 视频
   */
  VIDEO: 13,
  /**
   * 主动退群给服务端发送MESSAGETYPE为14的socket
   */
  INFORMEXITGROUP: 14,
  /**
   * 群主修改了群名称
   */
  CHANGEDGROUPNAME: 15,
  /**
   * 语音通话
   */
  VOICECALL: 131,
  /**
   * 群主开启/关闭禁言
   */
  CHANGEDBAN: 17,
  /**
   * 群主开启/关闭了副群主发言
   */
  ADMINSPEAKS: 18,
  /**
   * 群主修改了群名称头像
   */
  GROUPAVATAR: 19,
  /**
   * 服务端通知用户退群
   */
  EXITGROUP: 20,
  /**
   * 新朋友
   */
  NEWFRIEND: 21,
  /**
   * 引用消息
   */
  QUOTE: 25,
  /**
   * 群禁言
   */
  USERMUTE: 27,

  /**
   * 群成员邀请进群提示
   */
  INTOGROUP: 28,
  /**
   * 管理员撤回消息
   */
  REVOKE_MANAGER: 29,
  /**
   * 合并转发消息
   */
  FORWARD: 30,
  /**
   * 群主转让群主
   */
  TRANSFER_OWNER: 32,
  /**
   * 置顶消息
   */
  PIN_MESSAGE: 33,
  /**
   * 群主添加移除群管理员
   */
  BANADMIN: 50,
  /**
   * 文章消息
   */
  ARTICLE: 69,
  /**
   * 官方消息转发
   */
  SYSTEM_FORWARD: 71,
  /**
   * 群解散后通知
   */
  GROUPDISBANDS: 100,
  /**
   * 群公告显示在聊天页面中
   */
  GROUPANNOUNCEMENTONTHECHAT: 102,
  /**
   * 外链分享
   */
  OUTLINK: 70,

  /**
   * 语音通话
   */
  CALL: 131
}
const LOCALMESSAGE = {
  /**
   * 对方不是你的好友
   */
  NOT_FRIEND: 'not_friend',
}
const OBJECTTYPE = {
  /**
   * 未读消息
   */
  UNREADMSG: 0,
  /**
   * 聊天
   */
  CHAT: 1,
  /**
   * 撤回
   */
  REVOKE: 2,
  /**
   * 发送消息回执
   */
  SENDMSGCALLBACK: 3,
  /**
   * 上线
   */
  ONLINE: 5,
  /**
   * 下线
   */
  OFFLINE: 6,
  /**
   * 逐条转发
   */
  SENDMSGONEBYONE: 7,
  /**
   * 添加好友
   */
  AddFRIEND: 8,
  /**
   * 群聊邀请确认通知
   */
  GROUP_INVITE_REQUEST: 10,
  /**
   * 获取聊天室未读消息
   */
  ROOMCHAT: 21,
  /**
   *  处理电话业务
   */
  TELSERVICE: 30,
  /**
   * 其他设备登录
   */
  OTHERDEVICELOGIN: 40,
  /**
   * 刷新token
   */
  REFRESHTOKEN: 41,
  /**
   * 心跳
   */
  HEART: 100,
  /**
   * 更新风险用户或群
   */
  UPDATARISKUSERORGROUP: 12,
  /** 
   * 用户设置的置顶、消息免打扰全部设置
   */
  SESSION_SETTING_ALL: 601,
  /**
   * 用户修改的单条或多条 置顶、消息免打扰设置
   */
  SESSION_SETTING_SINGLE: 602,
  /**
   * 已读回执
   */
  STATUS_READ: 101,
  /**
   * 系统通知
   */
  SYSTEM_NOTICE: 200,
  /**  * 订阅通知 点赞，评论等
   */
  SUBSCRIPTION_NOTICE: 201,
}
const API_IP_LIST = import.meta.env.VITE_APP_TYPE === 'global' ? [
  "https://api.simitalk.chat/v1/basics/check",
  "https://api.simitalk.top/v1/basics/check",
] : [
  "https://imapi2.simitalk.com",
  "https://imapi1.simitalk.com",
  "https://imapi3.simitalk.com",
  "https://imapi4.simitalk.com",
  "https://imapi.simitalk.com",
  "https://imapiga.clchatzts.top",
  "https://imapiga1.clchatzts.top",
  "https://imapiga2.clchatzts.top",
  "https://imapiga3.clchatzts.top",
  "https://imapiga4.clchatzts.top",
  "https://imapiga5.clchatzts.top",
];
const SOCKET_IP_LIST = import.meta.env.VITE_APP_TYPE === 'global' ? [
  "https://sk.simitalk.chat",
  "https://sk.simitalk.top",
] : [
  "https://imsk.simitalk.com",
  "https://imsk1.simitalk.com",
  "https://imsk2.simitalk.com",
  "https://imsk3.simitalk.com",
  "https://imsk4.simitalk.com",
  "https://imskga.clchatzts.top",
  "https://imskga1.clchatzts.top",
  "https://imskga2.clchatzts.top",
  "https://imskga3.clchatzts.top",
  "https://imskga4.clchatzts.top",
  "https://imskga5.clchatzts.top",
];
/**
 * 消息翻译状态
 */
const MESSAGE_TRANSLATE_STATUS = {
  /**
   * 未翻译
   */
  NOT_TRANSLATE: 0,
  /**
   * 翻译中
   */
  TRANSLATING: 1,
  /**
   * 翻译完成
   */
  TRANSLATED: 2,
  /**
   * 翻译失败
   */
  TRANSLATE_FAILED: 3,
}

// oss 加速地址，在下载资源时候，替换的地址
// let OSS_WEB_URL = 'https://oss.simitalk.chat'
// 全局配置文件
const CHINA_OSS_URL = 'https://oss.simitalk.chat'
const GLOBAL_OSS_URL = 'https://oss-ga.simitalk.top'

// 默认使用国内OSS地址
let OSS_WEB_URL = CHINA_OSS_URL
let hasSwitchedToGlobal = false // 标记是否已经切换到海外OSS

// 初始化OSS URL，优先使用国内地址
function initOssBaseUrl() {
  OSS_WEB_URL = CHINA_OSS_URL
  console.log('当前OSS地址（优先国内）:', OSS_WEB_URL)
  return OSS_WEB_URL
}

// 当文件上传或下载失败时，自动切换到海外OSS地址
function switchToGlobalOssUrl() {
  if (!hasSwitchedToGlobal && OSS_WEB_URL === CHINA_OSS_URL) {
    OSS_WEB_URL = GLOBAL_OSS_URL
    hasSwitchedToGlobal = true
    console.log('文件操作失败，已切换到海外OSS地址:', OSS_WEB_URL)
    return true // 表示已切换
  }
  return false // 表示已经切换过或无需切换
}

// 重置为国内OSS地址（用于重新尝试）
function resetToChinaOssUrl() {
  OSS_WEB_URL = CHINA_OSS_URL
  hasSwitchedToGlobal = false
  console.log('已重置为国内OSS地址:', OSS_WEB_URL)
}

// 检查是否已经切换到海外OSS
function isSwitchedToGlobal() {
  return hasSwitchedToGlobal
}

// 动态获取当前 OSS 基础域名，避免被打包期静态化
function getOssBaseUrl() {
  return OSS_WEB_URL
}

export { MESSAGETYPE, OBJECTTYPE, API_IP_LIST, SOCKET_IP_LIST, MESSAGE_TRANSLATE_STATUS, OSS_WEB_URL, initOssBaseUrl, getOssBaseUrl, switchToGlobalOssUrl, resetToChinaOssUrl, isSwitchedToGlobal, LOCALMESSAGE }