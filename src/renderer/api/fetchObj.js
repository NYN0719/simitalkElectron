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
	userAddFriend: {
		// 根据userId请求添加好友
		method: 'post',
		url: '/v1/user/addFriend',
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
}
