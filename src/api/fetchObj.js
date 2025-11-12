// 鉴权接口前缀，因为代理和路由冲突（community），单独增加前缀，所有的authUrl都要加
export const authPrefix = "/authApi"

export default {
  getTopicList: {
      method: "post",
      url: "/webApi/popularTitleInfo",
      authUrl: `${authPrefix}/v1/shequ/popularTitleInfo`
    },
    getCommunityList: {
      method: "post",
      url: "/webApi/communityList",
      authUrl: "/webApi/communityList"
    },
    getCommunityListNew: {
      method: "post",
      url: "/webApi/communityListNew",
      authUrl: `${authPrefix}/v1/shequ/set`
    },
    getRecommendList: {
      method: "post",
      url: "/webApi/recommend",
      authUrl: "/webApi/recommend"
    },
    getCommunityInfo: {
      method: "post",
      url: "/webApi/communityInfo",
      authUrl: "/webApi/communityInfo"
    },
    getCommentList: {
      method: "post",
      url: "/webApi/commentList",
      authUrl: "/webApi/commentList"
    },
    getLikeUserList: {
      method: "post",
      url: "/webApi/getLikeUserList",
      authUrl: "/webApi/getLikeUserList"
    },
    getCommunityInfoNew: {
      method: "post",
      url: "/webApi/communityInfoNew",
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
    getCommunityById: {
      method: "post",
      url: "/webApi/getCommunityById",
      authUrl: "/webApi/getCommunityById"
    },
    getUserInfo: {
      method: "post",
      url: "/webApi/getUserInfo",
      authUrl: "/webApi/getUserInfo"
    },
    getMyCommunity: {
      method: "post",
      url: "/webApi/getMyCommunity",
      authUrl: "/webApi/getMyCommunity"
    },
    getCommunityGroupList: {
      method: "post",
      url: "/webApi/getCommunityGroupList",
      authUrl: "/webApi/getCommunityGroupList"
    },
    communityRecommend: {
      method: "post",
      url: "/webApi/communityRecommend",
      authUrl: "/webApi/communityRecommend"
    },
    getCommunityUserList: {
      method: "post",
      url: "/webApi/getCommunityUserList",
      authUrl: "/webApi/getCommunityUserList"
    },
    getAllCommunityList: {
      method: "get",
      url: "/webApi/getHomeCommunityList",
      authUrl: "/community/getCommunityList"
    },
    getAuth: {
      method: "get",
      url: "/webApi/getAuth",
      authUrl: "/webApi/getAuth"
    },
    getUserCenter: {
      method: "post",
      url: "/webApi/getUserCenter",
      authUrl: `${authPrefix}/v1/user/home`
    },
    // 鉴权method 为get, 待服务端处理
    getUserCommuntyList: {
      method: "post",
      url: "/webApi/getUserCommunityList",
      authUrl: `${authPrefix}/community/getMyCommunity`
    },
    getTopicListNew: {
      method: "post",
      url: "/webApi/topicList",
      authUrl: "/webApi/topicList"
    }
  }