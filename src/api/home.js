import request from './request'
import qs from 'qs';
// 获取话题列表
export function getTopicList(params = {}) {
  const defaultParams = {
    page: 1,
    limit: 7,
    ...params
  }
  return request.post('/webApi/popularTitleInfo', null, { params: defaultParams })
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

// 获取新版文章详情
export function getCommunityInfoNew(articleId) {
  return request.post('/webApi/communityInfoNew', 
    qs.stringify({ articleId }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  )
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


// 获取新版帖子列表
export function getCommunityListNew(data) {
  
  return request.post('/webApi/communityListNew', 
    qs.stringify(data), // 使用 qs.stringify 转换为表单格式
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded' // 修改为表单格式
      }
    }
  );
}

// 获取社区信息
export function getCommunityById(communityId = 1) {
  
  return request.post('/webApi/getCommunityById', 
    qs.stringify({ id: communityId }), // 使用传入的 communityId，默认为1
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded' // 表单格式
      }
    }
  );
}

//社区主个人中心
export function getUserInfo(communityId = 1) {
  return request.post('/webApi/getUserInfo', 
    qs.stringify({ id: communityId }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}

//我的社区
export function getMyCommunity(communityId = 1) {
  return request.post('/webApi/getMyCommunity', 
    qs.stringify({ id: communityId }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}

//社区群组
export function getCommunityGroupList(params = {}){
  const defaultParams = {
    id: 1,
    page: 1,
    size: 20
  }
  return request.post('/webApi/getCommunityGroupList', 
    qs.stringify({ ...defaultParams, ...params }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}


//社区大V
export function communityRecommend(params = {}){
  const defaultParams = {
    communityId: 1,
    page: 1,
    size: 20
  }
  return request.post('/webApi/communityRecommend', 
    qs.stringify({ ...defaultParams, ...params }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}



//社区用户列表
export function getCommunityUserList(params = {}){
  const defaultParams = {
    communityId: 1,
    page: 1,
    size: 20
  }
  return request.post('/webApi/getCommunityUserList', 
    qs.stringify({ ...defaultParams, ...params }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}


// 获取全部社区列表（GET 请求）
export function getAllCommunityList(limit = 7) {
  return request.get('/webApi/getHomeCommunityList', {
    params: {
      limit: limit
    },
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  });
}

//获取所有认证相关信息
export function getAuth() {
  return request.get('/webApi/getAuth', {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    }
  });
}