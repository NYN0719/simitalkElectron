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
    glbUrl: "/v1/group/getGroupInfo",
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
  // 黑名单列表
  blackList: {
    method: "get",
    url: "/v1/user/blackList",
    glbUrl: "/v1/user/blackSet",
  },
  // 移除黑名单
  removeBlackList: {
    method: "post",
    url: "/v1/user/removeBlackList",
    glbUrl: "/v1/user/deleteBlackCollection",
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
  //社区举报
  communityReport: {
    method: "post",
    url: "/v1/shequ/report",
    glbUrl: "/v1/shequ/report",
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
  // 转让群主
  transferGroupOwner: {
    method: "post",
    url: "/v1/group/transferGroupOwner",
    glbUrl: "/v1/group/transferOwnership",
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
  //上传文件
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
    url: 'abortChatFileMultipartUpload',
    glbUrl: '/v1/upload/cannelSegment',
  },
  // 应用更新
  upgradeVersion: {
    method: 'post',
    url: '/v1/version/upgrade',
    glbUrl: '/v1/version/check',
  },
  // 获取预警词配置
  getEarlywarningKeywordConfig: {
    method: 'post',
    url: '/v1/earlywarningKeyword/config',
  },
  // 获取白名单
  getWhiteList: {
    method: 'post',
    url: '/v1/earlywarningKeyword/getEarlywrningWordWhitelist'
  },
  // 获取用户信息
  getFriendInfo: {
    method: 'post',
    url: '/v2/userfriend/friendInfo',
    glbUrl: '/v2/friend/friendInfo'
  },
  // 获取分组  和groupGroupInfo 接口返回内容一样，v2 做了兼容,返回值加了code，可以使用v2 
  getGroupInfo: {
    method: 'get',
    url: '/v2/group/groupInfo',
    glbUrl: '/v2/group/information',
  },
  setFriendTopChat: {
    method: 'post',
    url: '/v2/userfriend/setFriendTopChat',
    glbUrl: '/v2/friend/changeTopChat'
  },
  setFriendDisturb: {
    method: 'post',
    url: '/v2/userfriend/setFriendDisturb',
    glbUrl: '/v2/friend/changeDisturb'
  },
  // 问题反馈
  questionFeedback: {
    method: 'post',
    url: '/v1/feedback/save'
  },
  // 翻译
  translate: {
    method: 'post',
    url: '/v1/translate/toTargetLanguage',
    glbUrl: '/v1/translate/translate'
  },
  getConfig: {
    method: 'post',
    url: '/v1/config/data/first',
    glbUrl: '/v1/config/one',
  },
  // 获取翻译语言列表
  translateLanguageList: {
    method: 'post',
    url: '/v1/config/translateLanguageList',
    glbUrl: '/v1/config/languageConverterCollection',
  },
  // 更新用户翻译语言
  updateTranslateLanguage: {
    method: 'post',
    url: '/v1/user/updateTranslateLanguage',
    glbUrl: '/v1/user/changeTranslateTargetLanguage',
  },
  // 获取用户翻译语言 /v1/user/getUserTranslateLanguage
  getUserTranslateLanguage: {
    method: 'post',
    url: '/v1/user/getUserTranslateLanguage',
    glbUrl: '/v1/user/getTranslateTargetLanguage',
  },
  // 翻译反馈
  translateFeeback: {
    method: 'post',
    url: '/v1/translate/feedbackTranslate',
    glbUrl: '/v1/translate/opinion',
  },
  revokeGroupMessage: {
    method: "post",
    url: '/v1/group/revokeGroupMessage',
    glbUrl: '/v1/group/revokeGroupMessage'
  },
  voiceToken: {
    method: "post",
    url: '/v1/voice/init',
    glbUrl: '/v1/voice/init'
  },
  // 添加群副主
  addGroupDeputyMaster: {
    method: "post",
    url: '/v1/group/addGroupDeputyMaster',
    glbUrl: '/v1/group/addDeputyManager'
  },
  // 删除群副主
  delGroupDeputyMaster: {
    method: "post",
    url: '/v1/group/delGroupDeputyMaster',
    glbUrl: '/v1/group/deleteDeputyManager'
  },
  // 更新群权限
  updateGroupRevokePermissions: {
    method: "post",
    url: '/v1/group/updateGroupRevokePermissions',
    glbUrl: '/v1/group/updateGroupRevokePermissions'
  },
  // 更新用户禁言状态
  updateUserWordsState: {
    method: "post",
    url: '/v1/group/updateUserWordsState',
    glbUrl: '/v1/group/setBannedFromSpeaking'
  },
  //群邀请确认变更接口
  getGroupInviteConfirmation: {
    method: 'post',
    url: '/v1/group/getGroupInviteConfirmation',
    glbUrl: '/v1/group/getGroupInviteConfirmation'
  },
  //群邀请确认变更接口----管理员端
  changeGroupInviteConfirmation: {
    method: 'post',
    url: '/v1/group/changeClass',
    glbUrl: '/v1/group/changeClass'
  },
  //获取群邀请列表
  groupRequestList: {
    method: 'post',
    url: '/v1/group/getGroupInvitationList',
    glbUrl: '/v1/group/requestSet'
  },

  //用户申请入群邀请处理
  groupRequestHandle: {
    method: 'post',
    url: 'v1/group/dealUserGroupInvitation',
    glbUrl: '/v1/group/requestHandle'
  },
  // 添加收藏文件
  collectFile: {
    method: 'post',
    url: '/v2/friend/collect',
    glbUrl: '/v2/friend/collect'
  },
  // 删除收藏
  removePerFile: {
    method: 'post',
    url: '/v2/friend/removePerFile',
    glbUrl: '/v2/friend/removePerFile'
  },
  // 修改收藏文件的操作时间
  updateCollectOperateTime: {
    method: 'post',
    url: '/v2/friend/updateOperateTime',
    glbUrl: '/v2/friend/updateOperateTime'
  },
  //校验验证码
  checkVerificationCode: {
    method: 'post',
    url: '/v1/user/checkSmsCodeByRegister',
    glbUrl: '/v1/user/checkSmsCodeByRegister'
  },

  //检测账号是否存在
  checkAccountExist: {
    method: 'post',
    url: '/v1/user/loginPhoneCheck',      //国内无该功能，和国外接口保持一致
    glbUrl: '/v1/user/loginPhoneCheck'
  },
  // 删除联系人
  deleteFriend: {
    method: 'post',
    url: '/v1/user/deleteFriend',
    glbUrl: '/v1/user/deleteFriend'
  },
  // 批量删除联系人
  batchDeleteFriend: {
    method: 'post',
    url: '/v1/user/deleteFriendList',
    glbUrl: '/v1/user/deleteFriendList'
  },
  // 批量移除黑名单
  batchRemoveBlackList: {
    method: 'post',
    url: '/v1/user/removeBlackLists',
    glbUrl: '/v1/user/deleteBlackCollections'
  },
  // 批量添加黑名单
  batchAddBlackList: {
    method: 'post',
    url: '/v1/user/addBlackLists',
    glbUrl: '/v1/user/addBlackCollections'
  },

  //官方标识接口
  getUserAuth: {
    method: 'get',
    url: '/v1/user/getAuth',     //国内无该功能，和国外接口保持一致
    glbUrl: '/v1/user/getAuth'
  },
  isFriend: {
    method: 'get',
    url: '/v1/user/isFriend',
    glbUrl: '/v1/user/checkFriend'
  },
  isSpecial: {
    method: 'post',
    url: '/v2/friend/querySpecialFriend',
    glbUrl: '/v2/friend/querySpecialFriend'
  },
  setSpecialFriend:{
    method: 'post',
    url: '/v2/friend/setSpecialFriend',
    glbUrl: '/v2/friend/setSpecialFriend'
  },
  getLabelList: {
    method: 'get',
    url: '/v1/user/labels',
    glbUrl: '/v1/user/labels'
  },
  createLabel: {
    method: 'post',
    url: '/v1/user/newLabel',
    glbUrl: '/v1/user/newLabel'
  },
  removeLabel: {
    method: 'post',
    url: '/v1/user/removeLabel',
    glbUrl: '/v1/user/removeLabel'
  },
  changeFriendLabel: {
    method: 'post',
    url: '/v1/user/changeFriendLabel',
    glbUrl: '/v1/user/changeFriendLabel'
  },
  updateLabel: {
    method: 'post',
    url: '/v1/user/updateLabelName',
    glbUrl: '/v1/user/updateLabelName'
  },
  changeFriendInLabel: {
    method: 'post',
    url: '/v1/user/updatelabelfriends',
    glbUrl: '/v1/user/changeFriendInLabel'
  },
  addWelcomeMessage: {
    method: 'post',
    url: '/v1/user/createWelcomeMessage',
    glbUrl: '/v1/user/createWelcomeMessage'
  },
  getWelcomeMessageList: {
    method: 'get',
    url: '/v1/user/getWelcomeMessagePage',
    glbUrl: '/v1/user/getWelcomeMessagePage'
  },
  deleteWelcomeMessage: {
    method: 'post',
    url: '/v1/user/deleteWelcomeMessage',
    glbUrl: '/v1/user/deleteWelcomeMessage'
  },
  updateWelcomeMessageSort: {
    method: 'post',
    url: '/v1/user/modifyWelcomeMessage',
    glbUrl: '/v1/user/modifyWelcomeMessage'
  },
  updateWelcomeMessage: {
    method: 'post',
    url: '/v1/user/modifyWelcomeMessage',
    glbUrl: '/v1/user/modifyWelcomeMessage'
  },
  updateUserWelcomeConfig: {
    method: 'post',
    url: '/v1/config/updateUserWelcomeConfig',
    glbUrl: '/v1/config/updateUserWelcomeConfig'
  },
  getUserConfig: {
    method: 'get',
    url: '/v1/config/notice',
    glbUrl: '/v1/config/notice'
  },
  getFriendAutoProcessStrategy: {
    method: 'get',
    url: '/v1/user/getFriendAutoProcessStrategy',
    glbUrl: '/v1/user/getFriendAutoProcessStrategy'
  },
  setFriendAutoProcessStrategy: {
    method: 'post',
    url: '/v1/user/setFriendAutoProcessStrategy',
    glbUrl: '/v1/user/setFriendAutoProcessStrategy'
  },
  // deepLink 打开app 请求群组信息
  getH5ToGroupInfo: {
    method: 'get',
    url: '/v1/group/getH5ToGroupInfo',
    glbUrl: '/v1/group/getH5ToGroupInfo'
  },
  // 获取群组信息
  joinToTheGroup: {
    method: 'post',
    url: '/v1/group/toJoinGroup',
    glbUrl: '/v1/group/joinToTheGroup'
  },
  createChatRoom: {
    method: 'post',
    url: '/v1/voice/create',
    glbUrl: '/v1/voice/create'
  },
  joinChatRoom: {
    method: 'post',
    url: '/v1/voice/join',
    glbUrl: '/v1/voice/join'
  },
  heartBeat: {
    method: 'post',
    url: '/v1/voice/heartbeat',
    glbUrl: '/v1/voice/heartbeat'
  },
  // 获取社区列表
  getJoinCommunity: {
    method: 'get',
    url: '/community/getJoinCommunity',
    glbUrl: '/community/getJoinCommunity'
  },
  // 群组绑定社区
  groupBindCommunity: {
    method: 'post',
    url: '/community/groupBindCommunity',
    glbUrl: '/community/groupBindCommunity'
  },
  // 群组解绑社区
  groupUnBindCommunity: {
    method: 'post',
    url: '/community/groupUnBindCommunity',
    glbUrl: '/community/groupUnBindCommunity'
  },
  // 撤回申请绑定社区
  revokeBindingCommunity: {
    method: 'post',
    url: '/v1/group/revokeBinding',
    glbUrl: '/v1/group/revokeBinding'
  },
  // 社区管理员删除帖子
  deleteCommunityPost: {
    method: 'post',
    url: '/v1/shequ/deleteByAdmin',
    glbUrl: '/v1/shequ/deleteByAdmin'
  },

  // 标记广告
  markAdvertisement: {
    method: 'post',
    url: '/v1/shequ/operationAdSignage',
    glbUrl: '/v1/shequ/operationAdSignage'
  },
  //  获取系统通知列表
  getSubscribeNoticeList: {
    method: 'post',
    url: '/notice/page',
    glbUrl: '/notice/page',
  },
  // 标记系统通知为已读
  subscribeNoticeRead: {
    method: 'post',
    url: '/notice/read',
    glbUrl: '/notice/read',
  },
  // 设置评论是否通知
  setCommentNotice: {
    method: 'post',
    url: '/v1/user/setCommentNotice',
    glbUrl: '/v1/user/setCommentNotice',
  },
  // 设置点赞是否通知 
  setLikeNotice: {
    method: 'post',
    url: '/v1/user/setLikeNotice',
    glbUrl: '/v1/user/setLikeNotice',
  },
  setMasterSwitch: {
    method: 'post',
    url: '/v1/user/setMasterSwitch',
    glbUrl: '/v1/user/setMasterSwitch',
  },
  getAutoReply: {
    method: 'get',
    glbUrl: '/v1/user/getAutoReplyMessagePage'
  },
  addKeywordReply: {
    method: 'post',
    glbUrl: '/v1/user/addAutoReplyMessage'
  },
  updateKeywordReply: {
    method: 'post',
    glbUrl: '/v1/user/updateAutoReplyMessage'
  },
  deleteKeywordReply: {
    method: 'post',
    glbUrl: '/v1/user/deleteAutoReply'
  },
  updateAutoReplyConfig: {
    method: 'post',
    glbUrl: '/v1/config/updateUserAutoReplyConfig'
  },
  updateWelcomeMessageIsEnabled: {
    method: 'post',
    glbUrl: '/v1/user/updateWelcomeMessageIsEnabled'
  },
  unCheckWelcomeMessage: {
    method: 'post',
    glbUrl: '/v1/user/unCheckWelcomeMessage'
  },
  //转发社区帖子+1统计
  countOfForwardToDialogue:{
    method: 'post',
    glbUrl: '/v1/shequ/countOfForwardToDialogue'
  },
  // 设置群组转让
  transferGroup: {
    method: 'post',
    glbUrl: '/v1/group/transfer'
  },
  queryUnread:{
    method: 'post',
    glbUrl: '/notice/queryUnread'
  },

  //查询群聊消息置顶
  checkGroupPinMsg: {
    method: 'post',
    glbUrl: '/v1/group/messagePin/list'
  },
  //群聊消息置顶
  pinGroupMsg: {
    method: 'post',
    glbUrl: '/v1/group/messagePin/add'
  },
  // 移除群聊消息置顶
  unpinGroupMsg: {
    method: 'post',
    glbUrl: '/v1/group/messagePin/remove'
  },
  //已读置顶消息
  readPinMsg: {
    method: 'post',
    glbUrl: '/v1/group/messagePin/read'
  },
  // 通知全部已读/notice/allRead
  notifyAllRead: {
    method: 'post',
    glbUrl: '/v1/userRead/clearRedDot'
  },
  //  取好友禁言时间/v1/user/friendBanTime
  friendBanTime:{
    method: 'post',
    glbUrl: '/v1/user/friendBanTime'
  },
  // 群聊绑定申请详细信息 /community/groupBindCommunityInfo
  groupBindCommunityInfo: {
    method: 'post',
    url: '/community/groupBindCommunityInfo',
    glbUrl: '/community/groupBindCommunityInfo'
  },
  // 查询社区日志
  getCommunityLogInfo: {
    method: 'post',
    url: '/community/getCommunityLogInfo',
    glbUrl: '/community/getCommunityLogInfo'
  },
  // 个人卡片-最新发布的文章图片
  listOfPreviewImagesInUserCenter: {
    method: 'post',
    glbUrl: '/v1/shequ/listOfPreviewImagesInUserCenter'
  },
  lastActiveCommunity:{
    method: 'post',
    glbUrl: '/v1/shequ/lastActiveCommunity'
  },

  //帖子转发
  forwardPost:{
    method: 'post',
    url: '/v1/shequ/transfer',
    glbUrl: '/v1/shequ/transfer'
  },
  // 转发窗口中使用，查看我的社区
  // type 1 我创建的。type 2 我加入的,还有 page size
  myCommunityList:{
    method: 'post',
    glbUrl: 'community/queryCommunityPage'
  },
  // 保存文件信息
  saveFileInfo:{
    method: 'post',
    glbUrl: '/space/saveUploadedFile'
  },
  // 搜索云存储文件list
  searchCloudStorageFile:{
    method: 'get',
    glbUrl: '/space/queryFilePage'
  },
  // 通过文件名称搜索
  searchFileNamePage:{
    method: 'get',
    glbUrl: '/space/searchFileNamePage'
  },
  // 删除文件
  deleteFile:{
    method: 'post',
    glbUrl: '/space/deleteFile'
  },
  // 移除隐藏空间
  removeHiddenSpace:{
    method: 'post',
    glbUrl: '/space/removeHiddenSpace'
  },
  // 共享文件
  shareFile:{
    method: 'post',
    glbUrl: '/space/shareFile'
  },
  // 重命名文件
  renameFile:{
    method: 'post',
    glbUrl: '/space/renameFile'
  },
  // 查询共享空间用户分页
  querySharedUserPage:{
    method: 'get',
    glbUrl: '/space/querySharedUserPage'
  },
  // 查询共享文件分页
  querySharedFilePage:{
    method: 'get',
    glbUrl: '/space/querySharedFilePage'
  },
  // 查询共享文件子级分页
  querySharedFileChildPage:{
    method: 'get',
    glbUrl: '/space/querySharedFileChildPage'
  },
  // 搜索共享文件名称分页
  searchSharedFileNamePage:{
    method: 'get',
    glbUrl: '/space/searchSharedFileNamePage'
  },
  // 群空间文件列表分页
  queryGroupFilePage:{
    method: 'get',
    glbUrl: '/space/queryGroupFilePage'
  },
  // 群空间文件名称搜索分页
  searchGroupSharedFileNamePage:{
    method: 'get',
    glbUrl: '/space/searchGroupSharedFileNamePage'
  },
  // 新增隐藏空间验证
  createHiddenSpace:{
    method: 'post',
    glbUrl: '/space/createHiddenSpace'
  },
  // 隐藏空间验证密码登录
  verifyHiddenSpacePassword:{
    method: 'post',
    glbUrl: '/space/verifyHiddenSpacePassword'
  },
  // 修改隐藏空间密码
  updateHiddenSpacePassword:{
    method: 'post',
    glbUrl: '/space/updateHiddenSpacePassword'
  },
  // 修改隐藏空间问题
  updateHiddenSpaceQuestion:{
    method: 'post',
    glbUrl: '/space/updateHiddenSpaceQuestion'
  },
  // 查询隐藏空间的问题
  queryHiddenSpaceQuestion:{
    method: 'post',
    glbUrl: '/space/queryHiddenSpaceQuestion'
  },
  getCloudStorageHeadSign:{
    method: 'post',
    url: '/v1/upload/getCloudStorageHeadSign',
    glbUrl: '/v1/upload/getCloudStorageHeadSign',
  },
  cancelShareFile:{
    method: 'post',
    glbUrl: '/space/cancelShareFile'
  },
  // 移动文件
  moveFile:{
    method: 'post',
    glbUrl: '/space/moveFile'
  },
  //邮箱验证码接口
  sendEmailCode:{
    method: 'post',
    glbUrl: '/v1/login/sendEmailCode'
  },

  //邮箱注册接口
  registerByEmail:{
    method: 'post',
    glbUrl: '/v1/login/emailRegister '
  },

  //邮箱登录接口
  loginByEmail:{
    method: 'post',
    glbUrl: '/v1/login/emailLogin '
  },

  //获取验证方式
  getVerifyType:{
    method: 'get',
    glbUrl: '/v1/user/getVerifyType '
  },
  //获取账号绑定信息
  getAccountBindInfo:{
    method: 'get',
    glbUrl: '/v1/user/getUserAccountInfo '
  },

  //设置邮箱
  setEmail:{
    method: 'post',
    glbUrl: '/v1/user/setEmail'
  },
  //校验验证码
  checkCode:{
    method: 'post',
    glbUrl: '/v1/user/verifyCode'
  },

  //校验邮箱验证码
  checkEmailCode:{
    method: 'post',
    glbUrl: '/v1/user/checkEmailCode'
  },

  //换绑 邮箱 手机
  changeBind:{
    method: 'post',
    glbUrl: '/v1/user/modifyBindAccount'
  },
  //记住密码下，修改密码
  changePassword:{
    method: 'post',
    glbUrl: '/v1/user/modifyPassword'
  },

  //通过邮箱重置密码
  resetPasswordByEmail:{
    method: 'post',
    glbUrl: '/v1/user/updatePasswordByEmail'
  },
  //通过手机号重置密码
  resetPasswordByPhone:{
    method: 'post',
    glbUrl: '/v1/user/retrievePassword'
  },
  //允许游客查看开关
  visitorView:{
    method: 'post',
    glbUrl: '/v1/group/ownerChangeSettings'
  },
  // 查询通知未读消息数
   unreadCount:{
      method: 'post',
      glbUrl: '/v1/userRead/unreadCount' // 国际用这个接口
    },
    // 老板本清除红点通知
  oldNotifyAllRead: {
    method: 'post',
    glbUrl: '/notice/allRead'
  },
};


