const MESSAGETYPE = {
	TEXT: 0, //文本消息
	IMAGE: 1, //图片
	VOICE: 2, //语音
	RED_PACKET: 4, //红包
	FILE: 5, //文件
	CARD: 6, //个人名片
	ADDGROUP: 12, //加入群的消息
	VIDEO: 13, //视频
  EXITGROUP:20,//退出群
}

const OBJECTTYPE = {
  HEART:100,//心跳
  ONLINE:5,//上线
  OFFLINE:6,//下线
  CHAT:1,//聊天
  SENDMSGCALLBACK:3,//发送消息回执
  UNREADMSG:0,//未读消息
  OTHERDEVICELOGIN:40,//其他设备登录
}

export { MESSAGETYPE,OBJECTTYPE }