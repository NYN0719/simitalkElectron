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
    let refreshTokenObj = await useAsyncData('userRefreshToken', reData)
    console.log('refreshTokenObj===>',refreshTokenObj)
    if(refreshTokenObj.content.token && refreshTokenObj.content.refreshToken){
      newGlobal.token = refreshTokenObj.content.token
      newGlobal.refreshToken = refreshTokenObj.content.refreshToken
      setState(newGlobal, 'state')
      resolve({ type:1,msg: '刷新token成功',token: refreshTokenObj.content.token })
    }else{
      resolve({ type:0,msg: '刷新token失败' })
    }
    
	})
}

export default refreshToken
