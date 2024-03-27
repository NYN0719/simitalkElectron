const baseUrl = 'http://192.168.1.21:18005'
export default {
	userLoginByChainless: {
		// 通过账号密码登录密聊
		method: 'post',
		url: baseUrl + '/v1/user/loginByChainless',
	},
	userResetPassword: {
		// 找回密码
		method: 'post',
		url: baseUrl + '/v1/user/resetPassword',
	},
	userRegisterByChainless: {
		// 密聊注册
		method: 'post',
		url: baseUrl + '/v1/user/registerByChainless',
	},
	userSendSmsCodeByChainless: {
		// 发送短信验证码
		method: 'post',
		url: baseUrl + '/v1/user/sendSmsCodeByChainless',
	},
	userRefreshToken: {
		// 刷新token
		method: 'post',
		url: baseUrl + '/v1/user/refreshToken',
	},
	// 以上五个请求不需要token
	userUpdateUserSex: {
		// 更新用户性别
		method: 'post',
		url: baseUrl + '/v1/user/updateUserSex',
	},
}
