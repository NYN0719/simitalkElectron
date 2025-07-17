// src/utils/getUrlParam.js
export function getUrlParam(key) {
  // 1. 先查 window.location.search
  let params = new URLSearchParams(window.location.search)
  let value = params.get(key)
  if (value !== null) return value

  // 2. 再查 hash 部分
  if (window.location.hash) {
    const hash = window.location.hash
    const hashQuery = hash.includes('?') ? hash.substring(hash.indexOf('?')) : ''
    if (hashQuery) {
      params = new URLSearchParams(hashQuery)
      value = params.get(key)
      if (value !== null) return value
    }
  }

  // 3. 没有就返回 null
  return null
} 