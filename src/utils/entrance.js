import { SOURCE } from '@/constants'
import { getUrlParam } from './getUrlParam'
const getSource = () => {
    return localStorage.getItem('appSource')
}
const setSource = () => {
    const source = getUrlParam('source')
    if(source){
        localStorage.setItem('appSource', source)
    }
    return null
}
const checkElectronHasAuth = () => {
    const source = getSource()
    const auth = getUrlParam('auth')
    // 客户端
    if(source===SOURCE.INTERNATIONAL_SIMITALK_ELECTRON&&auth){
        localStorage.setItem('auth', auth)
        return true
    }
    localStorage.removeItem('auth')
    return false
}
const getElectronAuth = () => {
    return localStorage.getItem('auth')
}

export { setSource, getSource, checkElectronHasAuth, getElectronAuth }