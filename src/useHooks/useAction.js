import { getElectronToken } from '../utils/entrance'
import { getSource } from '../utils/entrance'
import { SOURCE } from '@/constants'
import { showDialog } from '@/utils/confirmDialog'
import { useRouter} from 'vue-router'
import { followUser, unFollowUser } from '@/api/home'
import { getUrlParam } from '@/utils/getUrlParam'
import { ref } from 'vue'



/**
 * 处理用户操作，根据action执行不同的函数，区分鉴权和非鉴权模式，执行不同的功能
 * @returns 
 */
export default function useAction() {
    const token = getElectronToken()
    const source = getSource()
    const router = useRouter()
    
    // 获取当前用户ID（从URL参数中获取）
    const getCurrentUserId = () => {
        return getUrlParam('userId')
    }

    // 关注管理相关状态
    const showConfirmDialog = ref(false)
    const currentUnfollowItem = ref(null)

    // 统一的关注/取消关注操作
    const executeFollowAction = async (item, isUnfollow) => {
        try {
            const response = isUnfollow 
                ? await handleActionUnfollow({followerId: item.userId})
                : await handleActionFollow({
                    followerId: item.userId,
                    communityId: item.communityId,
                    articleId: item.articleId
                })
            
            // 判断返回状态码是否为200
            if (response?.data?.resultCode === '200') {
                // 如果有更新回调，使用回调；否则直接更新item.follower
                if (item.updateState) {
                    item.updateState(!isUnfollow)
                } else {
                    item.follower = !isUnfollow
                }
            }
        } catch (error) {
            console.error(`${isUnfollow ? '取消关注' : '关注'}失败:`, error)
        }
    }

    // 处理关注按钮点击
    const handleFollowClick = async (item) => {
        if (item.follower) {
            // 已关注状态，显示确认弹窗
            currentUnfollowItem.value = item
            showConfirmDialog.value = true
        } else {
            // 未关注状态，直接执行关注
            await executeFollowAction(item, false)
        }
    }

    // 确认取消关注
    const handleConfirmUnfollow = async () => {
        if (currentUnfollowItem.value) {
            await executeFollowAction(currentUnfollowItem.value, true)
            currentUnfollowItem.value = null
        }
    }

    // 取消操作
    const handleCancelUnfollow = () => {
        currentUnfollowItem.value = null
    } 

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
                // postMessage通信 通过parent 吊起登录窗口
                window.parent.postMessage('openLoginWindow', '*')
            },
            onCancel: () => {
            }
        })
    }
    const handleActionFollow = async ({followerId, communityId, articleId}) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON: //来源pc登录版
                if (token) {
                    try {
                        // 调用关注用户API
                        // followerId 是被关注的用户ID
                        const targetUserId = followerId
                        const response = await followUser(targetUserId)
                        return response
                    } catch (error) {
                        console.error('关注用户失败:', error)
                        throw error
                    }
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST: //游客模式，外部点击进入详情页，详情页点击提示登录
                // 根据当前页面决定不同的行为
                const currentRoute = router.currentRoute.value
                
                if (currentRoute.name === 'articledetail' || currentRoute.name === 'communityAdmin') {
                    // 详情页或communityAdmin页：弹窗提示登录
                    showLoginDialog()
                } else {
                    // 非详情页：跳转到详情页
                    if (articleId) {
                        router.push({ name: 'articledetail', params: { id: articleId } })
                    } else {
                        // 如果没有articleId，则弹窗提示登录
                        showLoginDialog()
                    }
                }
                break
            case SOURCE.FOREIGN_WEBSITE: //海外官网 来源，进入详情页，再次点击则拉起落地页
            case SOURCE.CHAINLESS_APP: //无链路app来源，进入详情页，再次点击则拉起落地页
            case SOURCE.CHAINLESS_WEBSITE: //无链官网来源，进入详情页，再次点击则拉起落地页
            case SOURCE.INTERNATIONAL_SIMITALK_APP: //国际版app来源，进入详情页，再次点击则拉起落地页
                // 根据当前页面决定不同的行为
                const currentRouteForDownload = router.currentRoute.value
                
                if (currentRouteForDownload.name === 'articledetail' || currentRouteForDownload.name === 'communityAdmin') {
                    // 详情页或communityAdmin页：执行下载，详情页时携带articleId
                    const downloadParam = currentRouteForDownload.name === 'articledetail' ? articleId : communityId
                    goDownload(downloadParam)
                } else {
                    // 非详情页：跳转到详情页
                    if (articleId) {
                        router.push({ name: 'articledetail', params: { id: articleId } })
                    } else {
                        // 如果没有articleId，则执行下载
                        goDownload(communityId)
                    }
                }
                break
            default:
                goDownload(communityId)
                break
        }
    }
    const handleActionUnfollow = async ({followerId}) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    try {
                        // 调用取消关注用户API
                        // followerId 是被取消关注的用户ID
                        const targetUserId = followerId
                        const response = await unFollowUser(targetUserId)
                        return response
                    } catch (error) {
                        console.error('取消关注失败:', error)
                        throw error
                    }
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
                 showLoginDialog()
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
        handleActionPostMore,
        getCurrentUserId,
        // 关注管理相关
        showConfirmDialog,
        currentUnfollowItem,
        handleFollowClick,
        handleConfirmUnfollow,
        handleCancelUnfollow
    }
}