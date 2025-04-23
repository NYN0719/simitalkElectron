import router from '@/router'
import { setState, getState } from '@/store'
import { useAsyncData } from '@/api'
import judgeRefreshToken from './judgeToken'


const refreshToken = async () => {
  try {
    const global = await getState()
    let newGlobal = Object.assign({}, global)
    
    // 验证refreshToken的有效性
    if (!newGlobal.refreshToken || judgeRefreshToken(newGlobal.refreshToken)) {
      return { type: 0, msg: 'refresh token已失效或不存在' }
    }

    const reData = {
      token: newGlobal.refreshToken,
    }
    let refreshTokenObj = await useAsyncData('userRefreshToken', reData)
    if (refreshTokenObj.content.token && refreshTokenObj.content.refreshToken) {
      newGlobal.token = refreshTokenObj.content.token
      newGlobal.refreshToken = refreshTokenObj.content.refreshToken
      setState(newGlobal, 'state')
      return { type: 1, msg: '刷新token成功', token: refreshTokenObj.content.token }
    } else {
      return { type: 0, msg: '刷新token失败' }
    }
  } catch (error) {
    console.log("刷新token失败",error);
    return { type: 2, msg: '没有网络' }
  }
}

export default refreshToken
