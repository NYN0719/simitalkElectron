export default {
	userLoginByChainless: {
		// 通过账号密码登录密聊
		method: 'post',
		url: '/v1/user/loginByChainless',
	},
	userResetPassword: {
		// 找回密码
		method: 'post',
		url: '/v1/user/resetPassword',
	},
	userRegisterByChainless: {
		// 密聊注册
		method: 'post',
		url: '/v1/user/registerByChainless',
	},
	userSendSmsCodeByChainless: {
		// 发送短信验证码
		method: 'post',
		url: '/v1/user/sendSmsCodeByChainless',
	},
	userRefreshToken: {
		// 刷新token
		method: 'post',
		url: '/v1/user/refreshToken',
	},
	// 以上五个请求不需要token
	userUpdateUserSex: {
		// 更新用户性别
		method: 'post',
		url: '/v1/user/updateUserSex',
	},
	userInfoByUserNameOrUserAccount: {
		// 根据userName用户名精确查找用户信息
		method: 'post',
		url: '/v1/user/userInfoByUserNameOrUserAccount',
	},
	userFiendList: {
		// 获取好友列表
		method: 'get',
		url: '/v1/user/friendList',
	},
	userAddFriend: {
		// 根据userId请求添加好友
		method: 'post',
		url: '/v1/user/addFriend',
	},
	userFriendReqList: {
		// 获取好友请求列表
		method: 'get',
		url: '/v1/user/friendReqList',
	},
	userVerifyFriend: {
		// 验证好友请求
		method: 'post',
		url: '/v1/user/verifyFriend',
	},
	userRemoveFriend: {
		// 删除好友
		method: 'post',
		url: '/v1/user/removeFriend',
	},
	groupGetUserInfoOrChatByKeyWord: {
		// 根据keyWord搜索好友,私密聊天室或者群
		method: 'get',
		url: '/v1/group/getUserInfoOrChatByKeyWord',
	},
	userUnreadmessagecount: {
		// 获取未读的消息数量
		method: 'get',
		url: '/v2/user/unreadmessagecount',
	},
  groupGroupList: {
		// 获取用户所在的群列表
		method: 'get',
		url: '/v1/group/groupList',
	},
  groupGetGroupUserByOrder: {
		// 获取当前群成员（排序用）
		method: 'get',
		url: '/v1/group/getGroupUserByOrder',
	},
  groupGroupInfo: {
		// 获取群详情
		method: 'get',
		url: '/v1/group/groupInfo',
	},
  userUploadIOSFile: {
		// ios文件上传接口
		method: 'post',
		url: '/v1/user/uploadIOSFile',
	},
}
