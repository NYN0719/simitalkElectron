// 鉴权接口前缀，因为代理和路由冲突（community），单独增加前缀，所有的authUrl都要加
export const authPrefix = "/authApi"

export default {
  //获取话题列表
  getTopicList: {
    method: "post",
    url: "/openApi/community/popularTitleInfo",
    authUrl: `${authPrefix}/v1/shequ/popularTitleInfo`
  },
  // getCommunityList: {
  //   method: "post",
  //   url: "/webApi/communityList",
  //   authUrl: "/webApi/communityList"
  // },

  //获取新版帖子列表
  getCommunityListNew: {
    method: "post",
    url: "/openApi/community/communityList",
    authUrl: `${authPrefix}/v1/shequ/set`
  },

  // 旧版大V 用户推荐，已注释，不确定后续是否使用
  // getRecommendList: { 
  //   method: "post",
  //   url: "/webApi/recommend",
  //   authUrl: "/webApi/recommend"
  // },

  //分享页面中使用的该接口
  getShareCommunityInfo: { 
    method: "post",
    url: "/webApi/communityInfo",
    authUrl: "/webApi/communityInfo"
  },

  //获取评论列表
  getCommentList: {
    method: "post",
    url: "/openApi/community/commentList",
    authUrl: `${authPrefix}/v1/shequ/discussSet`
  },

  //获取点赞列表
  getLikeUserList: {
    method: "post",
    url: "/openApi/community/getLikeUserList",
    authUrl: `${authPrefix}/v1/shequ/upvoterSet`
  },

  // 社区获取新版文章详情
  getCommunityInfoNew: {
    method: "post",
    url: "/openApi/community/communityInfo",
    authUrl: `${authPrefix}/v1/shequ/info`
  },

  //获取分享数据
  getUserShareInfo: {
    method: "post",
    url: "/webApi/getUserShareInfo",
    authUrl: "/webApi/getUserShareInfo"
  },

  //下载链接
  getDownloadUrl: {
    method: "post",
    url: "/webApi/getOfficialWebsiteDownloadInfo",
    authUrl: "/webApi/getOfficialWebsiteDownloadInfo"
  },

  //查看社区信息
  getCommunityById: { 
    method: "get",
    url: "/openApi/community/getCommunityById",
    authUrl: `${authPrefix}/community/getCommunityById`
  },

  //社区 获取用户信息
  getUserInfo: {
    method: "post",
    url: "/openApi/user/getUserCenter",
    authUrl:`${authPrefix}/v1/user/home`
  },

  //我创建的社区
  getMyCommunity: {
    method: "get",
    url: "/openApi/community/getMyCommunity",
    authUrl: `${authPrefix}/community/getMyCommunity`
  },

  //社区群
  getCommunityGroupList: {
    method: "get",
    url: "/openApi/community/getCommunityGroupList",
    authUrl: `${authPrefix}/community/getCommunityGroupList`
  },

  //社区大V
  communityRecommend: {
    method: "get",
    url: "/openApi/community/getCommunityBigVPage",
    authUrl: `${authPrefix}/community/getCommunityBigVPage`
  },

  //社区成员列表
  getCommunityUserList: {
    method: "get",
    url: "/openApi/community/getCommunityUserPage",
    authUrl: `${authPrefix}/community/getCommunityUserPage`
  },

  //获取所有社区列表
  getAllCommunityList: {
    method: "get",
    url: "/openApi/community/getCommunityList",
    authUrl: `${authPrefix}/community/getCommunityList`
  },

  //获取认证信息
  getAuth: {
    method: "get",
    url: "/openApi/config/getAuth",
    authUrl: `${authPrefix}/v1/user/getAuth`
  },

  // getUserCenter: {
  //   method: "post",
  //   url: "/openApi/user/getUserCenter",
  //   authUrl: `${authPrefix}/v1/user/home`
  // },

  getTopicListNew: {
    method: "post",
    url: "/openApi/community/topicList",
    authUrl: `${authPrefix}/v1/shequ/topicList`
  },

  // 鉴权状态下 判断是否为好友
  getIsFriend: {
    method: 'get',
    url: '/v1/user/isFriend',
    authUrl: `${authPrefix}/v1/user/checkFriend`
  },

  //鉴权状态下 关注用户
  followUser: {
    method: 'post',
    url: '/v1/user/followUser', //非鉴权不需要关注，应该用不到这个链接
    authUrl: `${authPrefix}/v1/user/addAttention`
  },

  //鉴权状态下 取消关注用户
  unFollowUser: {
    method: 'post',
    url: '/v1/user/unFollowUser',
    authUrl: `${authPrefix}/v1/user/removeAttention`
  },
  // 我管理的社区
  getMyManagenmentCommunity: {
    method: 'post',
    authUrl: `${authPrefix}/community/getCommunityPage`
  },

  // 发布页--上传图片
  createPublicFileAuth:{
    method: 'post',
    url: '/v1/upload/createCommunityFileAuth',
    authUrl: `${authPrefix}/v1/upload/createCommunityFileAuth`
  },
  createPublicVideoAuth:{
    method: 'post',
    url: '/v1/upload/createCommunityVideoAuth',
    authUrl: `${authPrefix}/v1/upload/createCommunityVideoAuth`
  },
  getFrounpList:{
    method: 'get',
    url: "/v1/group/groupSet",
    authUrl: `${authPrefix}/v1/group/groupSet`
  },
  getJoinCommunity:{
    method: 'get',
    url: "/community/getJoinCommunity",
    authUrl: `${authPrefix}/community/getJoinCommunity`
  },
  //鉴权下 帖子操作
  postAction: {
    method: 'post',
    url: '/v1/shequ/postAction',
    authUrl: `${authPrefix}/v1/shequ/operate`
  },
  // 社区发布
  publishCommunity:{
    method: 'post',
    url: '/v1/shequ/publishCommunity',
    authUrl: `${authPrefix}/v1/shequ/publishCommunity`
  },
  //鉴权下 分享计数增加
  shareCount: {
    method: 'post',
    url: '/v1/shequ/shareCount',
    authUrl: `${authPrefix}/v1/shequ/shareIncr`
  },
  updateCommunity: {
    method: 'post',
    authUrl: `${authPrefix}/community/updateCommunity`
  },
  // 创建社区
  createCommunity: {
    method: 'post',
    authUrl: `${authPrefix}/community/addCommunity`
  },
  // 鉴权下 评论接口
  comment: {
    method: 'post',
    url: '/v1/shequ/comment',
    authUrl: `${authPrefix}/v1/shequ/discussNew`
  },
  //群聊绑定申请
  getGroupBindCommunityApplyList: {
    method: 'get',
    authUrl: `${authPrefix}/community/groupBindCommunityApplyList`
  },
  // 申请通过
  approveGroupBindCommunityApply: {
    method: 'post',
    authUrl: `${authPrefix}/community/approved`
  },
  // 申请拒绝
  rejectGroupBindCommunityApply: {
    method: 'post',
    authUrl: `${authPrefix}/community/rejected`
  },
  // 获取举报帖子列表
  getReportPostList: {
    method: 'post',
    authUrl: `${authPrefix}/v1/shequ/reportList`
  },
  //根据社区ID查询群聊（带群主详情）
  getGroupListByCommunityId: {
    method: 'get',
    authUrl: `${authPrefix}/community/queryGroupPage`
  },
  // 社区升级为超级群
  upgradeGroup: {
    method: 'post',
    authUrl: `${authPrefix}/community/upgradeGroup`
  },
  // 社区降级为普通群
  downgradeGroup: {
    method: 'post',
    authUrl: `${authPrefix}/community/downgradeGroup`
  },
  // 解除群聊绑定
  unbindGroup: {
    method: 'post',
    authUrl: `${authPrefix}/community/groupUnBindCommunity`
  },
  // 获取社区成员 查询指定结果分页社区成员列表
  getCommunityUserListAll: {
    method: 'get',
    authUrl: `${authPrefix}/community/selectCommunityUserPage`
  },
  getOperationLogList:{
    method: 'get',
    authUrl: `${authPrefix}/community/getCommunityLogPage`
  },
  getOperatorList:{
    method: 'get',
    authUrl: `${authPrefix}/community/getCommunityLogOperator`
  },
  // 更新用户权限
  updateUserPermission: {
    method: 'post',
    authUrl: `${authPrefix}/community/updateUserPermission`
  },
  // 添加大V
  addCommunityBigV: {
    method: 'post',
    authUrl: `${authPrefix}/community/addCommunityBigV`
  },
  // 移除大V
  removeCommunityBigV: {
    method: 'post',
    authUrl: `${authPrefix}/community/removeCommunityBigV`
  },
  // 添加拉黑
  addBlackList: {
    method: 'post',
    authUrl: `${authPrefix}/community/addBlackList`
  },
  // 移除拉黑
  removeBlackList: {
    method: 'post',
    authUrl: `${authPrefix}/community/removeBlackList`
  },
  // 删除成员
  deleteCommunityUser:{
    method: 'post',
    authUrl: `${authPrefix}/community/deleteCommunityUser`
  },
  // 加入社区
  joinCommunity:{
    method: 'post',
    authUrl: `${authPrefix}/community/joinCommunity`
  },
  // 退出社区
  quitCommunity:{
    method: 'post',
    authUrl: `${authPrefix}/community/quitCommunity`
  },
  // 解散社区
  deleteCommunity:{
    method: 'post',
    authUrl: `${authPrefix}/community/deleteCommunity`
  },
  communityData:{
    method: 'get',
    authUrl: `${authPrefix}/community/communityData`
  },
  // 举报详情
  reportInfo: {
    method: 'post',
    authUrl: `${authPrefix}/v1/shequ/reportInfo`
  },
  // 社区管理员删除帖子
  deleteByAdmin: {
    method: 'post',
    authUrl: `${authPrefix}/v1/shequ/deleteByAdmin`
  },
  operationAdSignage: {
    method: 'post',
    authUrl: `${authPrefix}/v1/shequ/operationAdSignage`
  }
}
