import { SOURCE } from '@/constants'
import { getUrlParam } from './getUrlParam'
const getSource = () => {
    return localStorage.getItem('appSource')
}
const setSource = () => {
    const source = getUrlParam('source')
    if (source) {
        localStorage.setItem('appSource', source)
    }
    return null
}
const checkElectronHasAuth = () => {
    const source = getSource()
    const token = getUrlParam('token') || localStorage.getItem('token')
    // 客户端
    if (source === SOURCE.INTERNATIONAL_SIMITALK_ELECTRON && token) {
        localStorage.setItem('token', token)
        return true
    }
    localStorage.removeItem('token')
    return false
}
const getElectronToken = () => {
    return localStorage.getItem('token')
}

export { setSource, getSource, checkElectronHasAuth, getElectronToken }