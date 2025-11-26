import { SOURCE } from '@/constants'
import { getUrlParam } from './getUrlParam'

const getSource = () => {
    return localStorage.getItem('appSource')
}

const checkElectronHasAuth = (router) => {
    const source = getSource()
    const tokenFromUrl = getUrlParam('token')
    const tokenFromStorage = getSimiClientToken()
    const token = tokenFromUrl || tokenFromStorage
    
    // 客户端
    if (source === SOURCE.INTERNATIONAL_SIMITALK_ELECTRON && token) {
        localStorage.setItem('token', token)
        
        // 如果 token 来自 URL，则从 URL 中移除
        if (tokenFromUrl && router) {
            try {
                // 使用 Vue Router 的方式移除 token 参数
                const currentRoute = router.currentRoute.value
                const query = { ...currentRoute.query }
                delete query.token
                // 使用 router.replace 更新 URL
                router.replace({
                    path: currentRoute.path,
                    query: query,
                    hash: currentRoute.hash
                }).then(() => {
                    console.log('URL 更新完成')
                }).catch(err => {
                    // 忽略导航重复错误
                    if (err.name !== 'NavigationDuplicated') {
                        console.error('移除 token 参数失败:', err)
                    }
                })
            } catch (error) {
                console.error('移除 token 参数失败:', error)
            }
        }
        
        return true
    }
    localStorage.removeItem('token')
    return false
}
const getSimiClientToken = async () => {
    const token = await window.api.getToken?.() || localStorage.getItem('token')
    if(token){
        localStorage.setItem('token', token)
    }else{
        localStorage.removeItem('token')
    }
    return token
}

const initUrlParamsToLocal = ()=>{
    const source = getUrlParam('source')
    source && localStorage.setItem('appSource', source)

    const userId = getUrlParam('userId')
    userId && localStorage.setItem('userId', userId)

    const token = getUrlParam('token')
    token && localStorage.setItem('token', token)

    const simiClientLang = getUrlParam('lang')
    simiClientLang && localStorage.setItem('simiClientLang', simiClientLang)

}
// 将parent的api挂载到window上
const setWindowApi = () => {
    window.api = window.parent?.thirdPartyAPI || {}
}

export { initUrlParamsToLocal, getSource, checkElectronHasAuth, getSimiClientToken, setWindowApi }