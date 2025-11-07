import request from './request'
import qs from 'qs';

// 获取个人中心数据
export function getUserCenter(data) {
  return request.post('/webApi/getUserCenter', 
    qs.stringify(data),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}

//获取用户创建的社区
export function getUserCommuntyList(data = {}) {
  const params = {
    page: 1,
    size: 5,
    ...data
  }
  return request.post('/webApi/getUserCommunityList', 
    qs.stringify(params),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );
}