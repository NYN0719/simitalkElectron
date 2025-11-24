import { useAsyncData } from './index'

// 获取话题列表
export function getTopicList(data) {
  return useAsyncData('getTopicList', data)
}

//获取话题列表（统计广场+社区话题讨论量，topic.vue专用）
export function getTopicListNew(data) {
  return useAsyncData('getTopicListNew', data)
}


// 获取推荐用户，// 旧版大V 用户推荐，已注释，不确定后续是否使用
// export function getRecommendList(params) {
//   return useAsyncData('getRecommendList', params)
// }

// 获取帖子详情---分享需要，todo 确认分享页面是否使用communityInfoNew
export function getShareCommunityInfo(articleId) {
  return useAsyncData('getShareCommunityInfo', { articleId })
}

// 获取评论列表
export function getCommentList(articleId) {
  return useAsyncData('getCommentList', { articleId })
}

// 获取点赞用户列表
export function getLikeUserList(articleId, page = 1, size = 20) {
  return useAsyncData('getLikeUserList', { articleId, page, size })
} 

// 社区获取新版文章详情
export function getCommunityInfoNew(articleId) {
  return useAsyncData('getCommunityInfoNew', { articleId })
}

//获取分享数据
export function getUserShareInfo(shareId) {
  return useAsyncData('getUserShareInfo', { shareId })
}

export function getDownloadUrl() {
  return useAsyncData('getDownloadUrl')
}

// 获取新版帖子列表
export function getCommunityListNew(data) {
  const requestData = {
    sortField: 1,
    ...data
  }
  return useAsyncData('getCommunityListNew', requestData)
}

// 获取社区信息
export function getCommunityById(id) {
  return useAsyncData('getCommunityById', { id })
}

//社区主个人中心
export function getUserInfo(userId) {
  return useAsyncData('getUserInfo', { userId })
}

//我的社区
export function getMyCommunity(userId) {
  return useAsyncData('getMyCommunity', { userId })
}

//社区群组
export function getCommunityGroupList(params = {}){
  return useAsyncData('getCommunityGroupList', params)
}

//社区大V
export function communityRecommend(params = {}){
  return useAsyncData('communityRecommend', params)
}

//社区用户列表
export function getCommunityUserList(params = {}){
  return useAsyncData('getCommunityUserList', params)
}

// 获取全部社区列表（GET 请求）
export function getAllCommunityList() {
  return useAsyncData('getAllCommunityList')
}

//获取所有认证相关信息
export function getAuth() {
  return useAsyncData('getAuth')
}

//判断是否为好友
export function getIsFriend(data = {}) {
  return useAsyncData('getIsFriend', data)
}

//鉴权下 关注用户
export function followUser(followUserId) {
  return useAsyncData('followUser', { followUserId })
}

// 鉴权下 取消关注用户
export function unFollowUser(followUserId) {
  return useAsyncData('unFollowUser', { followUserId })
}
//发布--图片上传
export function createPublicFileAuth(data) {
  return useAsyncData('createPublicFileAuth', data)
}
// 获取好友列表
export function getFrounpList(params = {}) {
  return useAsyncData('getFrounpList', params)
}
// 获取加入的社区列表
export function getJoinCommunity(params) {
  return useAsyncData('getJoinCommunity', params)
}

// 鉴权下 帖子操作
// opeartionType:like canceLike,setAsTop cancelSetAsTop,deletePost,deleteComment
// type:article（文章）,comment（评论）,message(转发)
export function postActions(operationType, operationId, type) {
  const params = { operationType, operationId }
  if (type) {
    params.type = type
  }
  return useAsyncData('postAction', params)
}
// 获取加入的社区列表
export function publishCommunity(params) {
  return useAsyncData('publishCommunity', params)
}


//鉴权下 分享计数增加
export function shareCount(articleId) {
  return useAsyncData('shareCount', { articleId })
}

// 鉴权下 评论接口
//commentType：评论类型（文章：article，评论：comment）
//commentContent：评论内容
export function comment(articleId, commentType, commentContent) {
  return useAsyncData('comment', { articleId, commentType, commentContent })
}
