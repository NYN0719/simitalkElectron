import request from './request'
import qs from 'qs';
// 获取话题列表
export function getTopicList(params) {
  return request.post('/webApi/topicList', null, { params })
}

// 获取帖子列表
export function getCommunityList(data) {
  return request.post('/webApi/communityList', 
    qs.stringify(data),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}

// 获取推荐用户
export function getRecommendList(params) {
  return request.post('/webApi/recommend', null, { params })
}

// 获取帖子详情
export function getCommunityInfo(articleId) {
  return request.post('/webApi/communityInfo', {
    articleId
  }, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  })
}

// 获取评论列表
export function getCommentList(articleId) {
  return request.post('/webApi/commentList', { articleId }, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  })
}

// 获取点赞用户列表
export function getLikeUserList(articleId) {
  return request.post('/webApi/getLikeUserList', null, { params: { articleId } })
} 



//获取分享数据
export function getUserShareInfo(shareId) {
  return request.post(
    '/webApi/getUserShareInfo',
    qs.stringify({ shareId }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  )
}
export function getDownloadUrl() {
  return request({
      url: '/webApi/getOfficialWebsiteDownloadInfo',
      method: 'post',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
  })
}