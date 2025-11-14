// 鉴权接口前缀，因为代理和路由冲突（community），单独增加前缀，所有的authUrl都要加
export const authPrefix = "/authApi"

export default {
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
  getCommunityInfo: { 
    method: "post",
    url: "/webApi/communityInfo",
    authUrl: "/webApi/communityInfo"
  },
  getCommentList: {
    method: "post",
    url: "/openApi/community/commentList",
    authUrl: "/webApi/commentList"
  },
  getLikeUserList: {
    method: "post",
    url: "/openApi/community/getLikeUserList",
    authUrl: "/webApi/getLikeUserList"
  },
  getCommunityInfoNew: {
    method: "post",
    url: "/openApi/community/communityInfo",
    authUrl: "/webApi/communityInfoNew"
  },
  getUserShareInfo: {
    method: "post",
    url: "/webApi/getUserShareInfo",
    authUrl: "/webApi/getUserShareInfo"
  },
  getDownloadUrl: {
    method: "post",
    url: "/webApi/getOfficialWebsiteDownloadInfo",
    authUrl: "/webApi/getOfficialWebsiteDownloadInfo"
  },
  getCommunityById: { //查看社区信息
    method: "get",
    url: "/openApi/community/getCommunityById",
    authUrl: "/webApi/getCommunityById"
  },
  getUserInfo: {
    method: "post",
    url: "/openApi/user/getUserCenter",
    authUrl: "/webApi/getUserInfo"
  },
  getMyCommunity: {
    method: "post",
    url: "/openApi/community/getMyCommunity",
    authUrl: "/webApi/getMyCommunity"
  },
  getCommunityGroupList: {
    method: "get",
    url: "/openApi/community/getCommunityGroupList",
    authUrl: "/webApi/getCommunityGroupList"
  },
  communityRecommend: {
    method: "get",
    url: "/openApi/community/getCommunityBigVPage",
    authUrl: "/webApi/communityRecommend"
  },
  getCommunityUserList: {
    method: "post",
    url: "/openApi/community/getCommunityUserPage",
    authUrl: "/webApi/getCommunityUserList"
  },
  getAllCommunityList: {
    method: "get",
    url: "/openApi/community/getCommunityList",
    authUrl: "/community/getCommunityList"
  },
  getAuth: {
    method: "get",
    url: "/openApi/config/getAuth",
    authUrl: "/webApi/getAuth"
  },
  getUserCenter: {
    method: "post",
    url: "/openApi/user/getUserCenter",
    authUrl: `${authPrefix}/v1/user/home`
  },
  // 鉴权method 为get, 待服务端处理
  getUserCommuntyList: {
    method: "get",
    url: "/openApi/community/getMyCommunity",
    authUrl: `${authPrefix}/community/getMyCommunity`
  },
  getTopicListNew: {
    method: "post",
    url: "/openApi/community/topicList",
    authUrl: "/webApi/topicList"
  }
}