/*
 * @Author: your name
 * @Date: 2024-12-03 16:05:31
 * @LastEditTime: 2024-12-10 14:12:53
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/fetchObj.js
 */
export default {
  userLoginByChainless: {
    // 通过账号密码登录密聊
    method: "post",
    url: "/v1/user/loginByChainless",
  },
  userResetPassword: {
    // 找回密码
    method: "post",
    url: "/v1/user/resetPassword",
  },
  userRegisterByChainless: {
    // 密聊注册
    method: "post",
    url: "/v1/user/registerByChainless",
  },
  userSendSmsCodeByChainless: {
    // 发送短信验证码
    method: "post",
    url: "/v1/user/sendSmsCodeByChainless",
  },
  userRefreshToken: {
    // 刷新token
    method: "post",
    url: "/v1/user/refreshToken",
  },
  // 以上五个请求不需要token
  userUpdateUserSex: {
    // 更新用户性别
    method: "post",
    url: "/v1/user/updateUserSex",
  },
  userInfoByUserNameOrUserAccount: {
    // 根据userName用户名精确查找用户信息
    method: "post",
    url: "/v1/user/userInfoByUserNameOrUserAccount",
  },
  userFiendList: {
    // 获取好友列表
    method: "get",
    url: "/v1/user/friendList",
  },
  userAddFriend: {
    // 根据userId请求添加好友
    method: "post",
    url: "/v1/user/addFriend",
  },
  userFriendReqList: {
    // 获取好友请求列表
    method: "get",
    url: "/v1/user/friendReqList",
  },
  userVerifyFriend: {
    // 验证好友请求
    method: "post",
    url: "/v1/user/verifyFriend",
  },
  userRemoveFriend: {
    // 删除好友
    method: "post",
    url: "/v1/user/removeFriend",
  },
  userUpdateFriendMarkName: {
    // 更改好友备注
    method: "post",
    url: "/v1/user/updateFriendMarkName",
  },
  groupGetUserInfoOrChatByKeyWord: {
    // 根据keyWord搜索好友,私密聊天室或者群
    method: "get",
    url: "/v1/group/getUserInfoOrChatByKeyWord",
  },
  userUnreadmessagecount: {
    // 获取未读的消息数量
    method: "get",
    url: "/v2/user/unreadmessagecount",
  },
  groupGroupList: {
    // 获取用户所在的群列表
    method: "get",
    url: "/v1/group/groupList",
  },
  groupGetGroupUserByOrder: {
    // 获取当前群成员（排序用）
    method: "get",
    url: "/v1/group/getGroupUserByOrder",
  },
  groupGroupInfo: {
    // 获取群详情
    method: "get",
    url: "/v1/group/groupInfo",
  },
  // 查询不带群成员信息的详情
  simpleGroupInfo: {
    // 获取群详情
    method: "get",
    url: "/v1/group/simpleGroupInfo",
  },
  groupUpdateGroupSetting: {
    method: "post",
    url: "/v1/group/updateGroupSetting",
  },
  groupUpdateUserSetting: {
    method: "post",
    url: "/v1/group/updateUserSetting",
  },
  userUploadIOSFile: {
    // ios文件上传接口
    method: "post",
    url: "/v1/user/uploadIOSFile",
  },
  userUserInfo: {
    method: "get",
    url: "/v1/user/userInfo",
  },
  shengWangGetToken: {
    method: "post",
    url: "https://tk.clchatzts.top/getToken",
  },
  //   加入黑名单
  addBlackList: {
    method: "post",
    url: "/v1/user/addBlackList",
  },
  //   新增举报
  addReport: {
    method: "post",
    url: "/v1/user/report",
  },
  //   举报原因列表
  reportReasonList: {
    method: "post",
    url: "/v1/user/reportReasonList",
  },
  // 群公告列表
  getGroupNotice: {
    method: "get",
    url: "/v1/group/getGroupNotice",
  },
  // 更新群公告
  updateGroupNotice: {
    method: "post",
    url: "/v1/group/updateGroupNotice",
  },
  // 删除群公告
  delGroupNotice: {
    method: "post",
    url: "/v1/group/delGroupNotice",
  },
  // 修改群名称 
  updateGroupName: {
    method: "post",
    url: "/v1/group/updateGroupName",
  },
  // 退出群聊
  signOutGroup: {
    method: "post",
    url: "/v1/group/signOutGroup",
  },
  // 群主解散群
  dissGroup: {
    method: "post",
    url: "/v1/group/dissGroup",
  },
  // 管理员踢人
  kickOutGroupUser: {
    method: "post",
    url: "/v1/group/kickOutGroupUser",
  },
  //添加群成员
  addUser: {
    method: "post",
    url: "/v1/group/addUser",
  },
  // 私聊创建群

  create: {
    method: "post",
    url: "/v1/group/create",
  },
  //群文件
  getGroupFiles: {
    method: "get",
    url: "/v1/group/getGroupFiles",
  },
  // 更新用户信息
  updateUserInfo: {
    method: "post",
    url: "/v1/user/updateUserInfo",
  },

  //上传图片
  uploadPrivateChatFile: {
    method: "post",
    url: '/v1/upload/uploadPrivateChatFile',
  },

  // 创建上传文件签名, 获取上传地址,进行上传
  createUploadChatFileAuthenticationInfo: {
    method: "post",
    url: '/v1/upload/createUploadChatFileAuthenticationInfo',
  },
  // 查看文件获取签名
  getPrivateFileSignature: {
    method: "post",
    url: '/v1/upload/getPrivateFileSignature',
  },
  //创建分段上传任务
  createChatFileMultipartUpload: {
    method: "post",
    url: 'v1/upload/createChatFileMultipartUpload'
  },
  //创建分段上传认证信息
  createChatFileMultipartUploadPartAuthenticationInfo: {
    method: "post",
    url: 'v1/upload/createChatFileMultipartUploadPartAuthenticationInfo'
  },
  //提交分段上传
  commitChatFileMultipartUpload: {
    method: 'post',
    url: 'v1/upload/commitChatFileMultipartUpload'
  },
  //取消分段上传
  abortChatFileMultipartUpload: {
    method: 'post',
    url: '/v1/upload/abortChatFileMultipartUpload'
  },

  listChatFileMultipartUploadParts: {
    method: 'post',
    url: 'v1/upload/listChatFileMultipartUploadParts'
  },
  //获取查看文件Head签名
  getPrivateFileHeadSignature: {
    method: 'post',
    url: '/v1/upload/getPrivateFileHeadSignature'
  },
  // 获取敏感词
  getSensitiveWords: {
    method: 'post',
    url: '/v1/earlywarningKeyword/getAllEarlywrningWordToClient'
  },
  // 获取预警词配置
  getEarlywarningKeywordConfig: {
    method: 'post',
    url: '/v1/earlywarningKeyword/config'
  },
  // 获取白名单
  getWhiteList: {
    method: 'post',
    url: '/v1/earlywarningKeyword/getEarlywrningWordWhitelist'
  },
};
