import router from '@/router'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'

const refreshToken = () => {
  return new Promise(async (resolve, reject) => {
    //刷新访问token
    const global = await getState()
    let newGlobal = Object.assign({}, global)
    const reData = {
      token: newGlobal.refreshToken,
    }
    try {
      let refreshTokenObj = await useAsyncData('userRefreshToken', reData)
      if (refreshTokenObj.content.token && refreshTokenObj.content.refreshToken) {
        newGlobal.token = refreshTokenObj.content.token
        newGlobal.refreshToken = refreshTokenObj.content.refreshToken
        setState(newGlobal, 'state')
        resolve({ type: 1, msg: '刷新token成功', token: refreshTokenObj.content.token })
      } else {
        resolve({ type: 0, msg: '刷新token失败' })
      }
    } catch (error) {
      console.log('刷新失败')
      resolve({ type: 2, msg: '没有网络' })
    }


  })
}

export default refreshToken
