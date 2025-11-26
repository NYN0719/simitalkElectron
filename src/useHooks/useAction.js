import { getSimiClientToken } from '../utils/entrance'
import { getSource } from '../utils/entrance'
import { SOURCE } from '@/constants'
import { showDialog } from '@/utils/confirmDialog'
import { useRouter } from 'vue-router'
import { followUser, unFollowUser, postActions, shareCount, getCommunityById } from '@/api/home'
import { getUrlParam } from '@/utils/getUrlParam'
import { ref } from 'vue'
import toast from '@/utils/toast'

// 举报功能相关状态 - 移到模块级别，确保所有组件共享同一个状态
const showReportMenu = ref(false)
const currentReportItem = ref(null)



/**
 * 处理用户操作，根据action执行不同的函数，区分鉴权和非鉴权模式，执行不同的功能
 * @returns 
 */
export default function useAction() {
    const token = getSimiClientToken()
    const source = getSource()
    const router = useRouter()

    // 获取当前用户ID（优先从localStorage获取，fallback到URL参数）
    const getCurrentUserId = () => {
        return localStorage.getItem('userId') || getUrlParam('userId')
    }

    // 关注管理相关状态
    const showConfirmDialog = ref(false)
    const currentUnfollowItem = ref(null)

    // 分享弹窗相关状态
    const showShareDialog = ref(false)
    const currentShareId = ref('')

    // 统一的关注/取消关注操作
    const executeFollowAction = async (item, isUnfollow) => {
        try {
            const response = isUnfollow
                ? await _handleActionUnfollow({ followerId: item.userId })
                : await _handleActionFollow({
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

    // 处理点赞操作的统一逻辑
    const handleLikeAction = async (item) => {
        if (item.like) {
            // 已点赞，执行取消点赞
            const response = await _handleActionUnlike(item)
            if (response?.data?.resultCode === '200') {
                item.like = false
                item.likeCount = Math.max(0, item.likeCount - 1)
            }
        } else {
            // 未点赞，执行点赞
            const response = await _handleActionLike(item)
            if (response?.data?.resultCode === '200') {
                item.like = true
                item.likeCount = item.likeCount + 1
            }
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
        if (communityId) {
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
                window.api.focusMainWindow?.()
            },
            onCancel: () => {
            }
        })
    }
    // 内部函数：关注 API 调用
    const _handleActionFollow = async ({ followerId, communityId, articleId }) => {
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
            case SOURCE.CHAINLESS_APP: //无链app来源，进入详情页，再次点击则拉起落地页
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
    // 内部函数：取消关注 API 调用
    const _handleActionUnfollow = async ({ followerId }) => {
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
    // 内部函数：点赞 API 调用
    const _handleActionLike = async (data) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON: //pc登录模式，正常点赞/取消点赞
                if (token) {
                    try {
                        const response = await postActions('like', data.articleId, 'article')
                        return response
                    } catch (error) {
                        console.error('点赞失败:', error)
                        throw error
                    }
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST: //PC 游客模式 进入详情页后唤起登录弹窗
                {
                    const currentRoute = router.currentRoute.value
                    if (currentRoute.name === 'articledetail') {
                        // 在详情页时弹窗提示登录
                        showLoginDialog()
                    } else {
                        // 在外部（列表页）时跳转到详情页
                        if (data.articleId) {
                            router.push({ name: 'articledetail', params: { id: data.articleId } })
                        } else {
                            showLoginDialog()
                        }
                    }
                }
                break
            case SOURCE.FOREIGN_WEBSITE://官网来源，进入详情页后再次互动拉起落地页
            case SOURCE.CHAINLESS_APP: //无链app来源，进入详情页后再次互动拉起落地页
            case SOURCE.CHAINLESS_WEBSITE: //无链官网来源，进入详情页后再次互动拉起落地页
                {
                    const currentRoute = router.currentRoute.value
                    if (currentRoute.name === 'articledetail') {
                        // 在详情页时跳转到下载落地页
                        goDownload(data.communityId || data.articleId)
                    } else {
                        // 在外部（列表页）时跳转到详情页
                        if (data.articleId) {
                            router.push({ name: 'articledetail', params: { id: data.articleId } })
                        } else {
                            goDownload(data.communityId)
                        }
                    }
                }
                break
        }
    }

    // 内部函数：取消点赞 API 调用
    const _handleActionUnlike = async (data) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    try {
                        const response = await postActions('cancelLike', data.articleId, 'article')
                        return response
                    } catch (error) {
                        console.error('取消点赞失败:', error)
                        throw error
                    }
                }
                break
        }
    }
    // 发布
    const handleActionPublish = async (type, id) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON: //PC登录
                if (token) {
                    // 跳转发布页面
                    const query = { type }
                    if (id) {
                        query.communityId = id || localStorage.getItem('selectedCommunityId')
                    }
                    //  如果是社区发布，需要判断是否加入社区
                    if (type === 'community') {
                            const response = await getCommunityById(id)
                            let objRes = response?.data?.content?.data
                            if (response.status == 200 && objRes.joinState == 1) {
                                query.communityName = objRes.name
                                router.push({
                                    name: 'releaseArticle',
                                    query
                                })
                               
                            } else {
                                toast('您还未加入此社区，无法在该社区下发布帖子')
                            }
                    } else {
                        router.push({
                            name: 'releaseArticle',
                            query
                        })
                    }
                     localStorage.removeItem('releaseFormData')

                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST: //PC 游客模式
                showLoginDialog()
                break
            default:
                goDownload()
                break
        }
    }
    // 帖子菜单 更多操作
    const handleActionPostMore = async (communityId, callback) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON: //PC登录
                if (token) {
                    // 调用回调函数,传入的是更多按钮的逻辑方法
                    callback && callback()
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST: //PC游客
                showLoginDialog()
                break
            default:
                goDownload(communityId)
                break
        }
    }
    // 分享
    const handleActionShare = async (data) => {
        // 先调用分享计数+1 API
        try {
            await shareCount(data.articleId || data.communityId)
            console.log('分享计数+1成功')

            // 更新本地分享计数显示
            if (data.shareCount !== undefined) {
                data.shareCount = (data.shareCount || 0) + 1
            }
        } catch (error) {
            console.error('分享计数+1失败:', error)
        }

        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON: //PC登录
                if (token) {
                    // PC登录模式下展示分享弹窗
                    currentShareId.value = data.articleId || data.communityId
                    showShareDialog.value = true
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST: //PC游客模式
                showLoginDialog()
                break
            default:
                // 检查当前是否已经在详情页
                const currentRoute = router.currentRoute.value
                if (currentRoute.path.includes('/articledetail/')) {
                    // 已经在详情页，直接下载
                    goDownload(data.communityId || data.articleId)
                } else {
                    // 不在详情页，跳转到详情页
                    router.push(`/articledetail/${data.articleId || data.communityId}`)
                }
                break
        }
    }

    // 处理举报菜单显示
    const handleActionReport = (item, fallbackCallback) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON: //PC登录
                if (token) {
                    // 判断是否点击的是同一个 item
                    const isArticleReport = item.articleId && currentReportItem.value && currentReportItem.value.articleId === item.articleId
                    const isUserReport = item.userId && !item.articleId && currentReportItem.value && currentReportItem.value.userId === item.userId && !currentReportItem.value.articleId
                    const isSameItem = isArticleReport || isUserReport
                    
                    if (isSameItem) {
                        // 点击同一个 item，切换状态
                        showReportMenu.value = !showReportMenu.value
                        if (!showReportMenu.value) {
                            currentReportItem.value = null
                        }
                    } else {
                        // 点击不同的 item，打开新的
                        currentReportItem.value = item
                        showReportMenu.value = true
                    }
                }
                // PC登录模式下不执行fallback
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST: //PC游客
                showLoginDialog()
                // PC游客模式下不执行fallback
                break
            default:
                // 其他渠道不支持举报功能，执行fallback逻辑
                // 海外官网，app内嵌访问，无链app内嵌访问，无链官网
                
                // 判断当前是否在详情页
                const currentRoute = router.currentRoute.value
                const isDetailPage = currentRoute.name === 'articledetail'
                
                if (isDetailPage) {
                    // 在详情页，跳转到落地页并携带communityId
                    const communityId = item.communityId || item.articleId
                    goDownload(communityId)
                } else {
                    // 在列表页，进入详情页
                    if (item.articleId) {
                        router.push(`/articledetail/${item.articleId}`)
                    } else if (fallbackCallback) {
                        fallbackCallback()
                    }
                }
                break
        }
    }

    // 执行举报操作
    const executeReport = async (reportType = 'default') => {
        // 检查是否有当前举报项目数据
        if (!currentReportItem.value) return
        
        // 构建举报数据
        const reportData = {
            thirdType: 2,  // 社区内容举报类型
            thirdID: currentReportItem.value.articleId  // 文章ID
        }
        
        // 判断是否有所属社区
        const hasSubCommunity = currentReportItem.value.communityId || currentReportItem.value.communityName
        if (hasSubCommunity) {
            reportData.isSubCommunity = true
            reportData.communityId = currentReportItem.value.communityId
        }
        
        // 调用举报窗口 - 尝试多种 API 路径
        const reportApis = [
            // window.parent?.thirdPartyAPI?.reportWindow,
            window.api?.reportWindow
        ]
        
        const availableApi = reportApis.find(api => typeof api === 'function')
        if (availableApi) {
            try {
                availableApi(reportData)
            } catch (error) {
                console.error('打开举报窗口失败:', error)
            }
        }
        
        // 关闭菜单
        showReportMenu.value = false
        currentReportItem.value = null
    }

    // 关闭举报菜单
    const closeReportMenu = () => {
        showReportMenu.value = false
        currentReportItem.value = null
    }

    // 转发帖子到pc
    const handleActionForward = (item) => {
        switch (source) {
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON:
                if (token) {
                    // PC登录 - H5 调用转发窗口
                    const forwardApis = [
                        window.thirdPartyAPI?.forwardWindow,
                        window.api?.forwardWindow
                    ]
                    
                    const availableApi = forwardApis.find(api => typeof api === 'function')
                    if (availableApi) {
                        try {
                            availableApi({
                                msgList: [{
                                    msgType: 70,
                                    msgContent: JSON.stringify({
                                        content: `${window.location.origin}/h5/community/articledetail/${item.articleId}`,
                                        name: item.title || item.content?.substring(0, 50) + '...',
                                        logo: item.userHeadUrl || item.thumbnailImages?.[0]
                                    }),
                                    clientMsgID: `article_${item.articleId}_${Date.now()}`,
                                    msgTime: Date.now()
                                }],
                                type: 'single'
                            })
                        } catch (error) {
                            console.error('打开转发窗口失败:', error)
                        }
                    }
                }
                break
            case SOURCE.INTERNATIONAL_SIMITALK_ELECTRON_GUEST:
                // PC游客模式转发逻辑：进入详情页，再次点击弹登录窗口
                {
                    const currentRoute = router.currentRoute.value
                    if (currentRoute.name === 'articledetail' && currentRoute.params.id === item.articleId) {
                        // 已在详情页，弹出登录窗口
                        showLoginDialog()
                    } else {
                        // 不在详情页，先跳转到详情页
                        router.push(`/articledetail/${item.articleId}`)
                    }
                }
                break
            default:
                // 其他渠道（ChainlessApp内嵌，Chainless官网，海外官网，app内嵌）转发逻辑
                // 进入详情页，再次点击后进入落地页
                {
                    const currentRoute = router.currentRoute.value
                    if (currentRoute.name === 'articledetail' && currentRoute.params.id === item.articleId) {
                        // 已在详情页，跳转到落地页
                        const landingUrl = `${window.location.origin}/h5/community/articledetail/${item.articleId}`
                        window.open(landingUrl, '_blank')
                    } else {
                        // 不在详情页，先跳转到详情页
                        router.push(`/articledetail/${item.articleId}`)
                    }
                }
                break
        }
    }

    return {
        handleLikeAction, // 点赞/取消点赞（统一处理）
        handleActionPublish, // 发布
        handleActionPostMore,
        handleActionShare, // 分享
        getCurrentUserId,
        // 关注管理相关
        showConfirmDialog,
        currentUnfollowItem,
        handleFollowClick, // 关注/取消关注（统一处理）
        handleConfirmUnfollow,
        handleCancelUnfollow,
        // 分享弹窗相关
        showShareDialog,
        currentShareId,
        // 举报功能相关
        showReportMenu,
        currentReportItem,
        handleActionReport,
        executeReport,
        closeReportMenu,
        // 转发功能相关
        handleActionForward
    }
}