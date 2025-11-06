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

