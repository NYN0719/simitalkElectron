import request from './request'
import qs from 'qs';
import { useAsyncData } from './index'
// 获取话题列表
export function getTopicList(data) {
  return request.post('/webApi/popularTitleInfo', null, { params: data })
}

// 获取帖子列表
export function getCommunityList(data) {
  return request.post('/webApi/communityList', 
    qs.stringify(data),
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
  })
}

// 获取评论列表
export function getCommentList(articleId) {
  return request.post('/webApi/commentList', { articleId })
}

// 获取点赞用户列表
export function getLikeUserList(articleId) {
  return request.post('/webApi/getLikeUserList', null, { params: { articleId } })
} 

// 获取新版文章详情
export function getCommunityInfoNew(articleId) {
  return request.post('/webApi/communityInfoNew', 
    qs.stringify({ articleId })
  )
}



//获取分享数据
export function getUserShareInfo(shareId) {
  return request.post(
    '/webApi/getUserShareInfo',
    qs.stringify({ shareId }),
  )
}
export function getDownloadUrl() {
  return request({
      url: '/webApi/getOfficialWebsiteDownloadInfo',
      method: 'post',
  })
}


// 获取新版帖子列表
export function getCommunityListNew(data) {
  
  // return request.post('/webApi/communityListNew', 
  //   qs.stringify(data), // 使用 qs.stringify 转换为表单格式
  // );
  return useAsyncData('getCommunityListNew', data)
}

// 获取社区信息
export function getCommunityById(id) {
  
  return request.post('/webApi/getCommunityById', 
    qs.stringify({ id }), // 使用传入的 communityId，默认为1
  );
}

//社区主个人中心
export function getUserInfo(id) {
  return request.post('/webApi/getUserInfo', 
    qs.stringify({ id }),
  );
}

//我的社区
export function getMyCommunity(id) {
  return request.post('/webApi/getMyCommunity', 
    qs.stringify({ id}),
  );
}

//社区群组
export function getCommunityGroupList(params = {}){
  return request.post('/webApi/getCommunityGroupList', 
    qs.stringify({ ...params }),
  );
}


//社区大V
export function communityRecommend(params = {}){
  return request.post('/webApi/communityRecommend', 
    qs.stringify({ ...params }),
  );
}



//社区用户列表
export function getCommunityUserList(params = {}){
  return request.post('/webApi/getCommunityUserList', 
    qs.stringify({ ...params }),
  );
}


// 获取全部社区列表（GET 请求）
export function getAllCommunityList(limit = 7) {
  return request.get('/webApi/getHomeCommunityList', {
    params: {
      limit,
    },
  });
}

//获取所有认证相关信息
export function getAuth() {
  return request.get('/webApi/getAuth', {
  });
}