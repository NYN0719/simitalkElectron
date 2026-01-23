import MultiSelectBar from "../components/MultiSelectBar.vue";

// 和主线程的常量保持一致
const MESSAGE_TYPE = {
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
   * 
   */
  REVOKE_MANAGER: 29,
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
   * 群成员邀请进群提示
   */
  INTOGROUP: 28,
  /**
   * 合并转发消息
   */
  FORWARD: 30,
  /**
   * 群转让
   */
  GROUPTRANSFER: 32,
  /**
   * 置顶消息提示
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
   * 系统转发
   */
  SYSTEM_FORWARD: 71,
  /**
   * 群禁言
   */
  USERMUTE: 27,
};

// 置顶消息配置
const PIN_MESSAGE_CONFIG = {
  MAX_COUNT: 5, // 最大置顶消息数量
  REFRESH_DELAY: 500, // 刷新延迟时间（毫秒）
};

// 工具函数：判断接口返回是否成功
const isSuccessCode = (code) => code === 200 || code === '200';

const LOCALMESSAGE = {
  /**
   * 对方不是你的好友
   */
  NOT_FRIEND: 'not_friend',
}
const PROGRESS_COLORS = [
  { color: "#f56c6c", percentage: 25 },
  { color: "#f56c6c", percentage: 50 },
  { color: "#f56c6c", percentage: 75 },
  { color: "#f56c6c", percentage: 100 },
];
// 转发类型
const FORWARD_MSG_TYPE = {
  SINGLE: 'single', // 单条
  ONE_BY_ONE: 'oneByone', // 逐条转发
  MERGED: 'merged', // 合并转发
  MULTI_ONE_BY_ONE: 'multiOneByOne', // 多选逐条转发, 显示是逐条转发，实际上是把多选的消息当成一个个单独的消息去转发，收藏中多选转发会用到
}
/**
 * 预览来源
 * hebingMsg: 合并转发消息
 * chat: 聊天页面
 */
const PREVIEW_SOURCE = {
  HEBING_MSG: 'hebingMsg',
  CHAT: 'chat',
  SYSTEM_NOTICE: 'systemNotice',
}
/**
 * 预览模块
 */
const PREVIEW_MODULE = {
  CHAT: 'chat',
  COLLECT: 'collect',
}
// 消息翻译状态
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
// 消息最大长度
const MESSAGE_MAX_LENGTH = 10922
const reasonIdList = [
  {
    name: '赌博',
    value: 1,
  },
  {
    name: '色情低俗',
    value: 2,
  },
  {
    name: '政治谣言',
    value: 3,
  },
  {
    name: '暴恐血腥',
    value: 4,
  },
  {
    name: '违法犯罪及违禁品',
    value: 5,
  },
  {
    name: '传播谣言信息',
    value: 6,
  },
  {
    name: '欺诈',
    value: 7,
  },
  {
    name: '骚扰',
    value: 8,
  },
  {
    name: '其他行为',
    value: 9,
  },
];
export { MESSAGE_TYPE, PROGRESS_COLORS, FORWARD_MSG_TYPE, MESSAGE_TRANSLATE_STATUS, MESSAGE_MAX_LENGTH, PREVIEW_SOURCE, LOCALMESSAGE, PREVIEW_MODULE, PIN_MESSAGE_CONFIG, isSuccessCode, reasonIdList };