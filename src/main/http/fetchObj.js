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
    glbUrl: "/v1/user/signIn"
  },
  userResetPassword: {
    // 找回密码
    method: "post",
    url: "/v1/user/resetPassword",
    glbUrl: "/v1/user/retrievePassword",
  },
  userRegisterByChainless: {
    // 密聊注册
    method: "post",
    url: "/v1/user/registerByChainless",
    glbUrl: "/v1/user/signUp",
  },
  userSendSmsCodeByChainless: {
    // 发送短信验证码
    method: "post",
    url: "/v1/user/sendSmsCodeByChainless",
    glbUrl: "/v1/user/sendVerificationCode",
  },
  userRefreshToken: {
    // 刷新token
    method: "post",
    url: "/v1/user/refreshToken",
    glbUrl: "/v1/user/getToken",
  },
  // 以上五个请求不需要token
  userUpdateUserSex: {
    // 更新用户性别
    method: "post",
    url: "/v1/user/updateUserSex",
    glbUrl: "/v1/user/changeUserSex",
  },
  userInfoByUserNameOrUserAccount: {
    // 根据userName用户名精确查找用户信息
    method: "post",
    url: "/v1/user/userInfoByUserNameOrUserAccount",
    glbUrl: "/v1/user/searchUser",
  },
  userFiendList: {
    // 获取好友列表
    method: "get",
    url: "/v1/user/friendList",
    glbUrl: "/v1/user/friendSet",
  },
  userAddFriend: {
    // 根据userId请求添加好友
    method: "post",
    url: "/v1/user/addFriend",
    glbUrl: "/v1/user/new",
  },
  userFriendReqList: {
    // 获取好友请求列表
    method: "get",
    url: "/v1/user/friendReqList",
    glbUrl: "/v1/user/requestSet",
  },
  userVerifyFriend: {
    // 验证好友请求
    method: "post",
    url: "/v1/user/verifyFriend",
    glbUrl: "/v1/user/requestHandle",
  },
  userRemoveFriend: {
    // 删除好友
    method: "post",
    url: "/v1/user/removeFriend",
    glbUrl: "/v1/user/deleteFriend",
  },
  userUpdateFriendMarkName: {
    // 更改好友备注
    method: "post",
    url: "/v1/user/updateFriendMarkName",
    glbUrl: "/v1/user/changeMarkNameOfFriend",
  },
  groupGetUserInfoOrChatByKeyWord: {
    // 根据keyWord搜索好友,私密聊天室或者群
    method: "get",
    url: "/v1/group/getUserInfoOrChatByKeyWord",
    glbUrl: "/v1/group/getMemberOfGroupAndChatByKeyWord",
  },
  userUnreadmessagecount: {
    // 获取未读的消息数量
    method: "get",
    url: "/v2/user/unreadmessagecount",
    glbUrl: "/v2/user/unreadMessageNumber",
  },
  groupGroupList: {
    // 获取用户所在的群列表
    method: "get",
    url: "/v1/group/groupList",
    glbUrl: "/v1/group/groupSet",
  },
  groupGetGroupUserByOrder: {
    // 获取当前群成员（排序用）
    method: "get",
    url: "/v1/group/getGroupUserByOrder",
    glbUrl: "/v1/group/getMembersInOrder",
  },
  groupGroupInfo: {
    // 获取群详情
    method: "get",
    url: "/v1/group/groupInfo",
    glbUrl: "/v1/group/information",
  },
  // 查询不带群成员信息的详情
  simpleGroupInfo: {
    // 获取群详情
    method: "get",
    url: "/v1/group/simpleGroupInfo",
    glbUrl: "/v1/group/informationNotHaveUserSet",
  },
  groupUpdateGroupSetting: {
    method: "post",
    url: "/v1/group/updateGroupSetting",
    glbUrl: "/v1/group/ownerChangeSettings",
  },
  groupUpdateUserSetting: {
    method: "post",
    url: "/v1/group/updateUserSetting",
    glbUrl: "/v1/group/changeSettings",
  },
  userUploadIOSFile: {
    // ios文件上传接口
    method: "post",
    url: "/v1/user/uploadIOSFile",
    glbUrl: "/v1/user/transmitChatFile",
  },
  userUserInfo: {
    method: "get",
    url: "/v1/user/userInfo",
    glbUrl: "/v1/user/info",
  },
  shengWangGetToken: {
    method: "post",
    url: "https://tk.clchatzts.top/getToken",
    glbUrl: "https://tk.clchatzts.top/getToken",
  },
  //   加入黑名单
  addBlackList: {
    method: "post",
    url: "/v1/user/addBlackList",
    glbUrl: "/v1/user/addBlackCollection",
  },
  //   新增举报
  addReport: {
    method: "post",
    url: "/v1/user/report",
    glbUrl: "/v1/user/complain",
  },
  //   举报原因列表
  reportReasonList: {
    method: "post",
    url: "/v2/user/reportReasonList",
    glbUrl: "/v2/user/reportCauseSet",
  },
  // 群公告列表
  getGroupNotice: {
    method: "get",
    url: "/v1/group/getGroupNotice",
    glbUrl: "/v1/group/announcement",
  },
  // 更新群公告
  updateGroupNotice: {
    method: "post",
    url: "/v1/group/updateGroupNotice",
    glbUrl: "/v1/group/changeAnnouncement",
  },
  // 删除群公告
  delGroupNotice: {
    method: "post",
    url: "/v1/group/delGroupNotice",
    glbUrl: "/v1/group/removeAnnouncement",
  },
  // 修改群名称 
  updateGroupName: {
    method: "post",
    url: "/v1/group/updateGroupName",
    glbUrl: "/v1/group/changeName",
  },
  // 退出群聊
  signOutGroup: {
    method: "post",
    url: "/v1/group/signOutGroup",
    glbUrl: "/v1/group/quit",
  },
  // 群主解散群
  dissGroup: {
    method: "post",
    url: "/v1/group/dissGroup",
    glbUrl: "/v1/group/dissolve",
  },
  // 管理员踢人
  kickOutGroupUser: {
    method: "post",
    url: "/v1/group/kickOutGroupUser",
    glbUrl: "/v1/group/deleteMember",
  },
  //添加群成员
  addUser: {
    method: "post",
    url: "/v1/group/addUser",
    glbUrl: "/v1/group/newMember",
  },
  // 私聊创建群

  create: {
    method: "post",
    url: "/v1/group/create",
    glbUrl: "/v1/group/add",
  },
  //群文件
  getGroupFiles: {
    method: "get",
    url: "/v1/group/getGroupFiles",
    glbUrl: "/v1/group/groupFileSet",
  },
  // 更新用户信息
  updateUserInfo: {
    method: "post",
    url: "/v1/user/updateUserInfo",
    glbUrl: "/v1/user/updateUserInfo",
  },

  //上传图片
  uploadPrivateChatFile: {
    method: "post",
    url: '/v1/upload/uploadPrivateChatFile',
    glbUrl: '/v1/upload/transmitFileOfPrivate',
  },
  //上传文件 - 社区文件认证
  createCommunityFileAuth: {
    method: "post",
    url: '/v1/upload/createCommunityFileAuth',
    glbUrl: '/v1/upload/createCommunityFileAuth',
  },

  // 创建上传文件签名, 获取上传地址,进行上传
  createUploadChatFileAuthenticationInfo: {
    method: "post",
    url: '/v1/upload/createUploadChatFileAuthenticationInfo',
    glbUrl: '/v1/upload/createFileAuth',
  },
  // 查看文件获取签名
  getPrivateFileSignature: {
    method: "post",
    url: '/v1/upload/getPrivateFileSignature',
    glbUrl: '/v1/upload/getSign',
  },
  //创建分段上传任务
  createChatFileMultipartUpload: {
    method: "post",
    url: 'v1/upload/createChatFileMultipartUpload',
    glbUrl: 'v1/upload/createSegment'
  },
  //创建分段上传认证信息
  createChatFileMultipartUploadPartAuthenticationInfo: {
    method: "post",
    url: 'v1/upload/createChatFileMultipartUploadPartAuthenticationInfo',
    glbUrl: 'v1/upload/createSegmentPartSign',
  },
  //提交分段上传
  commitChatFileMultipartUpload: {
    method: 'post',
    url: 'v1/upload/commitChatFileMultipartUpload',
    glbUrl: 'v1/upload/commitSegment',
  },
  //取消分段上传
  abortChatFileMultipartUpload: {
    method: 'post',
    url: '/v1/upload/abortChatFileMultipartUpload',
    glbUrl: '/v1/upload/cannelSegment',
  },
  // 应用更新
  upgradeVersion: {
    method: 'post',
    url: '/v1/version/upgrade',
    glbUrl: '/v1/version/check',
  },
  listChatFileMultipartUploadParts: {
    method: 'post',
    url: 'v1/upload/listChatFileMultipartUploadParts',
    glbUrl: 'v1/upload/segmentPartSet',
  },
  //获取查看文件Head签名
  getPrivateFileHeadSignature: {
    method: 'post',
    url: '/v1/upload/getPrivateFileHeadSignature',
    glbUrl: '/v1/upload/getHeadSign',
  },
  // 获取敏感词
  getSensitiveWords: {
    method: 'post',
    url: '/v1/earlywarningKeyword/getAllEarlywrningWordToClient',
  },
  //初始化用户配置
  uploadUserSettings: {
    method: 'post',
    url: '/v1/init/uploadUserSettings',
    glbUrl: '/v1/init/uploadUserConfig',
  },
  // 获取分组  和groupGroupInfo 接口返回内容一样，v2 做了兼容,返回值加了code，可以使用v2 
  getGroupInfo: {
    method: 'get',
    url: '/v2/group/groupInfo',
    glbUrl: '/v2/group/information',
  },
   // 翻译
   translate: {
    method: 'post',
    url: '/v1/translate/toTargetLanguage',
    glbUrl: '/v1/translate/translate'
  },
  revokeGroupMessage:{
    method:"post",
    url: '/v1/group/revokeGroupMessage',
    glbUrl: '/v1/group/revokeGroupMessage'
  },
  // 我的收藏增量接口 id page limit 国内不维护
  getMyCollectionList: {
    method: 'post',
    url: '/v2/friend/incrementCollectList',
    glbUrl: '/v2/friend/incrementCollectList'
  },
  
  voiceToken:{
    method:"post",
    url: '/v1/voice/init',
    glbUrl: '/v1/voice/init'
  },
  getSystemNoticeConfig: {
    method: 'post',
    url: '/v1/config/pcConfig',
    glbUrl: '/v1/config/pcConfig',
  },
  checkServiceStatus:{
    method: 'get',
    url: '/v1/basics/check',
    glbUrl: '/v1/basics/check'
  },
  isFriend:{
    method: 'get',
    url: '/v1/user/isFriend',
    glbUrl: '/v1/user/checkFriend'
  },
  //获取群基本信息（公钥私钥） /v1/group/groupPKAndSKInfo
  groupPKAndSKInfo:{
    method: 'get',
    url: '/v1/group/groupPKAndSKInfo',
    glbUrl: '/v1/group/groupKeyInfo'
  },
  // 创建云盘上传文件认证信息  /v1/upload/createCloudStorageFileAuth
  createCloudStorageFileAuth:{
    method: 'post',
    url: '/v1/upload/createCloudStorageFileAuth',
    glbUrl: '/v1/upload/createCloudStorageFileAuth',
  },
  // 云盘创建分段上传（随机文件名）
  createCloudStorageRandomNameSegment: {
    method: 'post',
    url: '/v1/upload/createCloudStorageRandomNameSegment',
    glbUrl: '/v1/upload/createCloudStorageRandomNameSegment',
  },
  // 获取云盘上传签名 /v1/upload/getCloudStorageSign
  getCloudStorageSign:{
    method: 'post',
    url: '/v1/upload/getCloudStorageSign',
    glbUrl: '/v1/upload/getCloudStorageSign',
  },
  // /v1/upload/getCloudStorageHeadSign
  getCloudStorageHeadSign:{
    method: 'post',
    url: '/v1/upload/getCloudStorageHeadSign',
    glbUrl: '/v1/upload/getCloudStorageHeadSign',
  },
  }