const MESSAGETYPE = {
	TEXT: 0, //文本消息
	IMAGE: 1, //图片
	VOICE: 2, //语音
	RED_PACKET: 4, //红包
	FILE: 5, //文件
	CARD: 6, //个人名片
	RECEIVEREDENVELOPES: 8, //对方领取自己发送的红包
	REVOKE: 9, //撤回消息
	GROUPANNOUNCEMENT: 11, //群公告
	ADDGROUP: 12, //加入群的消息
	VIDEO: 13, //视频
	INFORMEXITGROUP: 14, //主动退群给服务端发送MESSAGETYPE为14的socket
  CHANGEDGROUPNAME:15,//群主修改了群名称
  VOICECALL:16,//语音通话
  CHANGEDBAN:17,//群主开启/关闭禁言
  ADMINSPEAKS:18,//群主开启/关闭了副群主发言
  GROUPAVATAR:19,//群主修改了群名称头像
  EXITGROUP:20,//服务端通知用户退群
  NEWFRIEND:21,//新朋友
  QUOTE:25,//引用消息
  INTOGROUP:28,//群成员邀请进群提示
  FORWARD:30,//合并转发消息
  BANADMIN:50,//群主添加移除群管理员
  ARTICLE:69,//文章消息
  GROUPDISBANDS:100,//群解散后通知
  GROUPANNOUNCEMENTONTHECHAT:102,//群公告显示在聊天页面中
}

const OBJECTTYPE = {
  UNREADMSG:0,//未读消息
  CHAT:1,//聊天
  REVOKE:2,//撤回
  SENDMSGCALLBACK:3,//发送消息回执
  ONLINE:5,//上线
  OFFLINE:6,//下线
  AddFRIEND:8,//添加好友
  ROOMCHAT:21, //获取聊天室未读消息
  TELSERVICE:30,// 处理电话业务
  OTHERDEVICELOGIN:40,//其他设备登录
  REFRESHTOKEN:41,//刷新token
  HEART:100,//心跳
}
const API_IP_LIST = [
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
const SOCKET_IP_LIST = [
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


export { MESSAGETYPE,OBJECTTYPE,API_IP_LIST,SOCKET_IP_LIST }