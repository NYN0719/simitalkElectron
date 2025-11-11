import { useAsyncData } from './index'

// 获取个人中心数据
export function getUserCenter(data) {
  return useAsyncData('getUserCenter', data)
}

//获取用户创建的社区
export function getUserCommuntyList(data = {}) {
  return useAsyncData('getUserCommuntyList', data)
}