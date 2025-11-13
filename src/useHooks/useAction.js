import { getElectronToken } from '../utils/entrance'
import { getSource } from '../utils/entrance'
import { SOURCE } from '@/constants'

export const ACTION_TYPE = {
    FOLLOW: 'follow',
    UNFOLLOW: 'unfollow',
    LIKE: 'like',
    UNLIKE: 'unlike',
    COMMENT: 'comment',
    UNCOMMENT: 'uncomment',
    SHARE: 'share',
    UNSHARE: 'unshare',
}

/**
 * 处理用户操作，根据action执行不同的函数，区分鉴权和非鉴权模式，执行不同的功能
 * @param {*} action 
 * @param {*} fn 
 * @returns 
 */
export default function useAction() {
    const token = getElectronToken()
    const source = getSource()
    const handleActionFollow = async ({communityId,userId}) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    // 真正逻辑是调用api
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST:
                // 弹框提示用户登录
                ElMessage.warning('请先登录')
                break
            default:
                const downloadUrl = `https://simitalk.top/appdownload?communityId=${communityId}`
                window.open(downloadUrl, '_blank')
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

    return {
        handleActionFollow,
        handleActionUnfollow,
        handleActionLike,
        handleActionUnlike,
    }
}