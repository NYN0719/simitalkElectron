import request from './request'
// 获取话题列表
export function getTopicList(params) {
  return request.post('/api/webApi/topicList', null, { params })
}

// 获取帖子列表
export function getCommunityList(data) {
  return request.post('/api/webApi/communityList', data)
}

// 获取推荐用户
export function getRecommendList(params) {
  return request.post('/api/webApi/recommend', null, { params })
}

// 获取帖子详情
export function getCommunityInfo(articleId) {
  return request.post('/api/webApi/communityInfo', { articleId })
}

// 获取评论列表
export function getCommentList(articleId) {
  return request.post('/api/webApi/commentList', { articleId })
}

// 获取点赞用户列表
export function getLikeUserList(articleId) {
  return request.post('/api/webApi/getLikeUserList', null, { params: { articleId } })
} 