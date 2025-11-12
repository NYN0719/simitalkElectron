import { useAsyncData } from './index'

// 获取话题列表
export function getTopicList(data) {
  return useAsyncData('getTopicList', data)
}

//获取话题列表（统计广场+社区话题讨论量，topic.vue专用）
export function getTopicListNew(data) {
  return useAsyncData('getTopicListNew', data)
}

// 获取帖子列表
export function getCommunityList(data) {
  return useAsyncData('getCommunityList', data)
}

// 获取推荐用户
export function getRecommendList(params) {
  return useAsyncData('getRecommendList', params)
}

// 获取帖子详情
export function getCommunityInfo(articleId) {
  return useAsyncData('getCommunityInfo', { articleId })
}

// 获取评论列表
export function getCommentList(articleId) {
  return useAsyncData('getCommentList', { articleId })
}

// 获取点赞用户列表
export function getLikeUserList(articleId) {
  return useAsyncData('getLikeUserList', { articleId })
} 

// 获取新版文章详情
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
  return useAsyncData('getCommunityListNew', data)
}

// 获取社区信息
export function getCommunityById(id) {
  return useAsyncData('getCommunityById', { id })
}

//社区主个人中心
export function getUserInfo(id) {
  return useAsyncData('getUserInfo', { id })
}

//我的社区
export function getMyCommunity(id) {
  return useAsyncData('getMyCommunity', { id })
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
export function getAllCommunityList(limit = 7) {
  return useAsyncData('getAllCommunityList', { limit })
}

//获取所有认证相关信息
export function getAuth() {
  return useAsyncData('getAuth')
}