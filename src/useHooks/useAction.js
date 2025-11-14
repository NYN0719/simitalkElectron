import { getElectronToken } from '../utils/entrance'
import { getSource } from '../utils/entrance'
import { SOURCE } from '@/constants'
import { showDialog } from '@/utils/confirmDialog'
import { useRouter} from 'vue-router'



/**
 * 处理用户操作，根据action执行不同的函数，区分鉴权和非鉴权模式，执行不同的功能
 * @param {*} action 
 * @param {*} fn 
 * @returns 
 */
export default function useAction() {
    const token = getElectronToken()
    const source = getSource()
    const router = useRouter() 

    const goDownload = (communityId = null) => {
        let downloadUrl = 'https://simitalk.top/appdownload'
        if(communityId){
            downloadUrl += `?communityId=${communityId}`
        }
        window.open(downloadUrl, '_blank')
    }
    const showLoginDialog = () => {
        showDialog({
            message: '游客模式不支持此类操作，请登录后在进行操作',
            confirmText: '登录',
            cancelText: '取消',
            onConfirm: () => {
            },
            onCancel: () => {
            }
        })
    }
    const handleActionFollow = async ({communityId,userId}) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    // 真正逻辑是调用api
                    console.log('调用api',communityId,userId)
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST:
                // 弹框提示用户登录
                showLoginDialog()
                break
            default:
                goDownload(communityId)
                break
        }
    }
    const handleActionUnfollow = async (data) => {
        return 'unfollow'
    }
    const handleActionLike = async (data) => {
        return 'like'
    }
    const handleActionUnlike = async (data) => {
        return 'unlike'
    }
    // 发布
    const handleActionPublish = async (type,id) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    // 跳转发布页面
                    const query = { type }
                    if (id) {
                        query.communityId = id
                    }
                    router.push({
                        name: 'releaseArticle',
                        query
                    })
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST:
                 await showDialog({
                    message: '游客模式不支持此类操作，请登录后在进行操作',
                    confirmText: '登录',
                    cancelText: '取消',
                    onConfirm: () => {
                        console.log('用户点击登录')
                        // 调起客户端登录窗口 自定义协议实现 或者postMessage通信
                        // window.location.href = 'simiTalk://open'
                    },
                    onCancel: () => {
                        console.log('用户取消登录')
                    }
                })
                break
            default:
                goDownload()
                break
        }
    }
    // 帖子菜单 更多操作
    const handleActionPostMore = async (communityId,callback) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    // 调用回调函数,传入的是更多按钮的逻辑方法
                    callback && callback()
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST:
                showLoginDialog()
                break
            default:
                goDownload(communityId)
                break
        }
    }

    return {
        handleActionFollow,
        handleActionUnfollow,
        handleActionLike,
        handleActionUnlike,
        handleActionPublish,
        handleActionPostMore
    }
}