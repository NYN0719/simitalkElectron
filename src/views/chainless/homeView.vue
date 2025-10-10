<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import { useRouter,useRoute} from 'vue-router'
import { useI18n } from 'vue-i18n'
import BaseToast from '@/components/simiPublic/BaseToast.vue'
import { getTopicList, getCommunityById , getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import { getUrlParam } from '@/utils/getUrlParam'
import { isMobile } from '@/utils/isMobile'
import AppDialog from '@/components/simiPublic/AppDialog.vue'
import { fetchDownloadInfo, getDownloadLinks } from '@/utils/downloadManager'
const { t } = useI18n()
const topicNames = ref([]) // 添加topicNames响应式变量
const communityList = ref([]) // 添加communityList响应式变量
const topicData = ref(null)
const loading = ref(true)
const loading1 = ref(true)
const userInfo = ref([])
const currentImageIndex = ref({})   // 当前图片索引
const page = ref(1)
const pagesize = ref(10)
const hasMore = ref(true)
const lastLoadTime = ref(0) // 记录上次加载时间，防止重复请求
const isLoadingMore = ref(false) // 防止重复加载更多数据
const isInitialLoading = ref(true) // 区分初始加载和触底加载
const router = useRouter()
const route = useRoute()
const currentSortLabel = computed(() => {
    const found = sortOptions.find(opt => opt.value === sortField.value)
    return found ? found.label : ''
})
const communityInfo = ref({}) // 存储社区信息

// 添加格式化成员数量的计算属性
const formattedMemberCount = computed(() => {
    const count = Number(communityInfo.value.currentNum || 0)
    if (count >= 10000) {
        const wan = Math.floor(count / 10000)
        const remainder = Math.floor((count % 10000) / 1000)
        if (remainder > 0) {
            return `${wan}.${remainder}${t('homeView.message.tenThousand')}`
        }
        return `${wan}${t('homeView.message.tenThousand')}`
    }
    return count.toString()
})
const showToast = ref(false)
const toastMsg = ref('')

const showFilter = ref(false)

const sortField = ref(1) // 1:最新,2:点赞,3:评论,4:收藏,5:观看时长,6:浏览量
const sortOptions = [
    { label: t('homeView.message.new'), value: 1 },
    { label: t('homeView.message.like'), value: 2 },
    { label: t('homeView.message.comment'), value: 3 },
    { label: t('homeView.message.collect'), value: 4 },
    { label: t('homeView.message.watch'), value: 5 },
    { label: t('homeView.message.views'), value: 6 },
]
const recommendList = ref([]) // 推荐用户列表
const topicsParam = ref([]) // 选中的话题参数，初始为空数组


function handleShowToast(msg) {
    if (localStorage.getItem('appSource') == 1 || localStorage.getItem('appSource') == '1') {
        showToast.value = true;
        toastMsg.value = msg;
        return;
    }
    if (msg === t('homeView.message.downAppTips')) {
        if (isMobile()) {
            router.push('/appdownload');
        } else {
            window.open('http://simitalk.top/appdownload/ios', '_blank');
        }
        return;
    }
}
//   toastMsg.value = msg;
function showMoreContent(item) {
    return item.content && item.content.length > 300
}

function handleForward(item) {
    // 构造帖子详情页链接
    const url = window.location.origin + '/articledetail/' + item.articleId
    if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
            handleShowToast(t('homeView.message.shareTips'))
        })
    } else {
        // 兼容旧浏览器
        const input = document.createElement('input')
        input.value = url
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        handleShowToast(t('homeView.message.shareTips'))
    }
}

onMounted(async () => {
    // 获取下载链接信息
    await fetchDownloadInfo()
    
    // 初始化loading状态
    loading1.value = false
    
    fetchData()
    fetchData1(false)
    fetchCommunityInfo()
    window.addEventListener('scroll', throttle(handleScroll, 16))
    document.addEventListener('click', () => {
        showDownloadMenu.value = false
    })
    // 初始化滚动按钮状态
    handleScrollButtonsVisibility()
})
// 添加获取社区信息的函数
const fetchCommunityInfo = async () => {
    try {
        const response = await getCommunityById()
        if (response?.data?.resultCode == '200') {
            const data = response.data.content.data
            data.headUrl = data?.headUrl?.replace(data.headUrl.split('/n')[0], BASE_OSS_URL)
            // 处理用户头像列表的OSS地址替换
            if (data.userHeadUrlList && Array.isArray(data.userHeadUrlList)) {
                data.userHeadUrlList = data.userHeadUrlList.map(url => url ? url.replace(url.split('/n')[0], BASE_OSS_URL) : url)
            }
            communityInfo.value  = data
        }
    } catch (error) {
        console.error('获取社区信息失败:', error)
    }
}
onUnmounted(() => {
    window.removeEventListener('scroll', handleScroll)
    document.removeEventListener('click', () => {
        showDownloadMenu.value = false
    })
})

// 获取话题
const fetchData = async () => {
    try {
        const response = await getTopicList({ page: 1, size: 10 })
        if (response.data && response.data.content) {
            topicData.value = response.data.content
            loading.value = false
            // 提取topicName并只取前5个
            topicNames.value = response.data.content.data.map(item => item.topicName)
        }
    } catch (error) {
        loading.value = true
        if (error.response) {
            console.error('错误状态码：', error.response.status)
            console.error('错误信息：', error.response.data)
        }
    } finally {
        loading.value = false
    }
}

//获取帖子列表
const fetchData1 = async (isOfficial = false, isAppend = false) => {
    // 防止重复请求
    if (loading1.value) {
        return
    }
    
    // 设置加载状态
    loading1.value = true
    if (isAppend) {
        isLoadingMore.value = true
    }
    
    try {
        const params = {
            page: page.value,
            size: pagesize.value,
            sortField: sortField.value,
        }
        // 只有选中具体话题时才带topics参数
        if (topicsParam.value && Array.isArray(topicsParam.value) && topicsParam.value[0]) {
            params.topics = topicsParam.value
        }
        if (isOfficial) {
            params.official = "1"
        }
        
        
        // 使用新接口 getCommunityListNew 替换原来的 getCommunityList
        const response = await getCommunityListNew(params)

        if (response.data && response.data.content) {
            const data = response.data.content.data
            communityList.value = Object.values(data)
            const newList = communityList.value[3].map(item => ({
                userHeadUrl: item.userHeadUrl ? item.userHeadUrl.replace(item.userHeadUrl.split('/n')[0], BASE_OSS_URL) : item.userHeadUrl,
                userNick: item.userNick,
                relativeTime: item.relativeTime,
                contentPreview: item.contentPreview,
                topics: item.topics,
                thumbnailImages: Array.isArray(item.thumbnailImages)
                    ? item.thumbnailImages.map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img)
                    : [item.thumbnailImages].filter(Boolean).map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img),
                likeCount: item.likeCount,
                commentCount: item.commentCount,
                forwardCount: item.forwardCount,
                browseCount: item.browseCount,
                articleId: item.articleId,
                content: item.content,
                groupName: item.groupName,
                groupHeadUrl: item.groupHeadUrl ? item.groupHeadUrl.replace(item.groupHeadUrl.split('/n')[0], BASE_OSS_URL) : item.groupHeadUrl,
                groupCurrenPersonNum: item.groupCurrenPersonNum,
                userName: item.userName,
                // 存储 authTypeInfo 信息
                authTypeInfo: item.authTypeInfo ? {
                    authType: item.authTypeInfo.authType,
                    color: item.authTypeInfo.color,
                    iconUrl: item.authTypeInfo.iconUrl ? item.authTypeInfo.iconUrl.replace(item.authTypeInfo.iconUrl.split('/n')[0], BASE_OSS_URL) : item.authTypeInfo.iconUrl
                } : null
            }))
            
            // 优化数据拼接逻辑
            if (isAppend) {
                // 触底加载：追加数据，避免闪烁
                userInfo.value = [...userInfo.value, ...newList]
            } else {
                // 初始加载或刷新：替换数据
                userInfo.value = newList
            }
            
            hasMore.value = newList.length === pagesize.value
            loading.value = false
            isInitialLoading.value = false
        } else {
            communityList.value = []
            if (!isAppend) userInfo.value = []
            hasMore.value = false
        }
    } catch (error) {
        console.error('数据加载失败:', error)
        communityList.value = []
        if (!isAppend) userInfo.value = []
        hasMore.value = false
    } finally {
        loading1.value = false
        isLoadingMore.value = false // 重置加载更多状态
    }
}

const handleSort = (option) => {
    sortField.value = option.value
    showFilter.value = false
    page.value = 1
    // pagesize.value=10
    // 滚动到顶部
    // fetchData1(activeContentTab.value === 'announcement', false) // 注释掉原来的
    fetchData1(false, false) // 添加这行，调用 communityListNew 接口
}


// 切换图片的方法
const changeImage = (postIndex, direction) => {
    if (!currentImageIndex.value[postIndex]) {
        currentImageIndex.value[postIndex] = 0
    }
    const post = userInfo.value[postIndex]
    const totalImages = post.thumbnailImages.length

    if (direction === 'next') {
        currentImageIndex.value[postIndex] = (currentImageIndex.value[postIndex] + 1) % totalImages
    } else {
        currentImageIndex.value[postIndex] = (currentImageIndex.value[postIndex] - 1 + totalImages) % totalImages
    }
}



const handleScroll = () => {
    // 只在首页时处理滚动逻辑
    if (route.name !== 'homeView') {
        return
    }
    
    const scrollTop = window.scrollY || document.documentElement.scrollTop
    const windowHeight = window.innerHeight
    const docHeight = document.documentElement.scrollHeight
    
    // 处理滚动按钮显示/隐藏
    handleScrollButtonsVisibility()
    
    // 处理加载更多 - 添加更严格的防重复请求机制
    if (!loading1.value && !isLoadingMore.value && hasMore.value && scrollTop + windowHeight >= docHeight - 100) { // 距底100px时加载
        // 防止快速连续触发
        if (Date.now() - lastLoadTime.value < 1500) { // 1.5秒内只允许触发一次
            return
        }
        lastLoadTime.value = Date.now()
        
        // 确保分页逻辑正确，避免重置到第一页
        const nextPage = page.value + 1
        page.value = nextPage
        
        // 延迟一点时间再开始加载，让用户看到加载指示器
        setTimeout(() => {
            fetchData1(false, true) // 用于加载更多数据
        }, 100)
    }
}

const selectContentTab = (tab) => {
    // activeContentTab.value = tab
    page.value = 1
    hasMore.value = true
    console.log('内容标签切换，重置分页到第一页')
    if (tab === 'announcement') {
        fetchData1(true, false)
    } else {
        fetchData1(false, false)
    }
}

const goToDetails = (item) => {
    // 立即滚动到顶部，确保用户看到滚动效果
    window.scrollTo({
        top: 0,
        behavior: 'instant'
    })
    
    // 使用 nextTick 确保滚动完成后再跳转
    nextTick(() => {
        router.push({ name: 'articledetail', params: { id: item.articleId } })
    })
}

const goToCommunityAdmin = () => {
    router.push({ name: 'communityAdmin' })
}

const goToCommunityList = () => {
    router.push({ name: 'communityList', params: { type: 'member' } })
}

const goToCommunityGroup = () => {
    router.push({ name: 'communityList', params: { type: 'group' } })
}

const goToCommunityVip = () => {
    router.push({ name: 'communityList', params: { type: 'vip' } })
}

const goDownload = () => {
    if (isMobile()) {
        router.push('/appdownload')
    } else {
        const links = getDownloadLinks()
        window.open(links.ios, '_blank');
    }
}



const selectTopic = (topic) => {
    topicsParam.value = [topic]
    page.value = 1
    console.log('话题选择，重置分页到第一页')
    fetchData1(false, false)
}

// 点击全部时重置topicsParam并刷新
const selectAllTopic = () => {
    topicsParam.value = []
    page.value = 1
    console.log('选择全部话题，重置分页到第一页')
    fetchData1(false, false)
}


const showDownloadMenu = ref(false)

const handleDownloadMenuClick = async (type) => {
    showDownloadMenu.value = false
    const links = getDownloadLinks()
    if (type === 'ios') {
        window.location.href = links.ios
    } else {
        window.location.href = links.android
    }
}

const showDialog = ref(false)
function handleShowDialog() {
    showDialog.value = true
}

// 链接识别和处理 - 支持 http(s):// 和 www. 开头的链接
const linkRegex = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/g

// 处理文本中的链接
const processTextWithLinks = (text) => {
  if (!text) return text
  
  return text.replace(linkRegex, (url) => {
    // 移除末尾的标点符号
    const cleanUrl = url.replace(/[.,;!?]+$/, '')
    const punctuation = url.slice(cleanUrl.length)
    
    // 如果是 www. 开头的链接，添加 https:// 前缀
    const fullUrl = cleanUrl.startsWith('www.') ? `https://${cleanUrl}` : cleanUrl
    
    return `<a href="${fullUrl}" target="_blank" rel="noopener noreferrer" class="text-link" onclick="event.stopPropagation()">${cleanUrl}</a>${punctuation}`
  })
}

// 处理链接点击
const handleLinkClick = (event, url) => {
  event.stopPropagation()
  window.open(url, '_blank', 'noopener,noreferrer')
}

// 滚动按钮功能
const showScrollButtons = ref(false)
const showTopButton = ref(false)
const showDownButton = ref(false)

// 吸顶效果相关
const tabContent = ref(null)
const isSticky = ref(false)
const originalOffsetTop = ref(0)

// 节流函数
let scrollTimer = null
const throttle = (func, delay) => {
  return (...args) => {
    if (scrollTimer) return
    scrollTimer = setTimeout(() => {
      func.apply(this, args)
      scrollTimer = null
    }, delay)
  }
}

// 监听滚动显示/隐藏按钮
const handleScrollButtonsVisibility = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  const windowHeight = window.innerHeight
  
  // 吸顶效果逻辑 - 优化防闪屏
  if (tabContent.value) {
    // 记录原始位置
    if (originalOffsetTop.value === 0) {
      originalOffsetTop.value = tabContent.value.offsetTop
    }
    
    // 更精确的吸顶判断，避免闪屏
    const shouldStick = scrollTop >= originalOffsetTop.value
    
    // 使用防抖避免频繁切换
    if (shouldStick !== isSticky.value) {
      isSticky.value = shouldStick
    }
  }
  const docHeight = document.documentElement.scrollHeight
  
  // TOP按钮：滚动超过60px时显示
  showTopButton.value = scrollTop > 60
  
  // 向下按钮：在页面顶部显示，距离底部100px时隐藏
  showDownButton.value = scrollTop + windowHeight < docHeight - 100
  
  // 只有当至少有一个按钮需要显示时才显示按钮组
  showScrollButtons.value = showTopButton.value || showDownButton.value
}

// 回到顶部
const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
}

// 向下滚动一页
const scrollDown = () => {
  const windowHeight = window.innerHeight
  const currentScroll = window.scrollY || document.documentElement.scrollTop
  window.scrollTo({
    top: currentScroll + windowHeight,
    behavior: 'smooth'
  })
}
const appSource = localStorage.getItem('appSource')
</script>

<template>
    <div class="box">
        <div class="header-top" v-if="appSource == 5 || !appSource">
            <div class="header-top-content">
                <div class="header-top-left">
                    <img src="@/assets/images/header-top-logo.png" class="logo-img">
                </div>
                <div class="header-top-right" @click.stop="showDownloadMenu = !showDownloadMenu">
                    <img src="@/assets/images/header-down.png" class="msg-img">
                    <span class="msg-text">
                    {{t('headerTop.download')}}
                    </span>
                    <img
                        src="@/assets/images/header-down-arrow.png"
                        class="down-arrow-img"
                        :style="{ transform: showDownloadMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }"
                        />
                    <div v-if="showDownloadMenu" class="download-menu-card" @click.stop>
                        <div class="download-menu-item" @click="handleDownloadMenuClick('ios')">
                            <span>{{t('headerTop.ios')}}</span>
                            <span class="arrow">&gt;</span>
                        </div>
                        <div class="download-menu-item" @click="handleDownloadMenuClick('android')">
                            <span>{{t('headerTop.android')}}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- <div class="header-down"  v-if="!getUrlParam('source')">
            <div class="header-down-text">
                <span>{{t('headerTop.title')}}</span>
            </div>
            <div class="header-down-content-box">
                <span>{{t('headerTop.desc')}}</span>
            </div>
        </div> -->
        <div class="header-down-content">
            <div class="content">
                <div class="community-header">
                    <div class="top">
                        <!-- <img v-lazy="communityInfo.headUrl" class="newTop"> -->
                        <img src="@/assets/images/NewCommunity.png" class="newTop">
                    </div>
                    <div class="center">
                        <div class="new-header">
                            <img v-lazy="communityInfo.headUrl" class="newHeader">
                        </div>
                        <div class="community-info">
                            <div class="community-name">
                                {{ communityInfo.name }}
                            </div>
                            <div class="people-info">   
                                <div class="people-num">
                                    <img v-for="item in communityInfo?.userHeadUrlList" class="people-img" v-lazy="item" index="2" alt="">
                                </div>
                                <div class="people-num-text">{{ formattedMemberCount }}{{t('homeView.message.people')}}</div>
                            </div>
                        </div>
                    </div>
                    <div class="bottom">
                        <div class="bottom-text">
                            <span>{{t('homeView.message.communityIntroduction')}}：{{ processedIntroduction ||  t('homeView.message.noSet')  }}</span>
                            <span v-if="needShowMore && !isIntroductionExpanded" class="more-btn" @click="toggleIntroduction">...{{t('homeView.message.more')}}</span>
                            <span v-if="needShowMore && isIntroductionExpanded" class="more-btn" @click="toggleIntroduction">{{t('homeView.message.close')}}</span>
                        </div>
                        <!-- <img src="@/assets/images/newBack.png" class="group-icon2"> -->
                    </div>
                </div>
                <div class="line">
                </div>
                <div class="gps">
                    <div class="gps-name">
                        {{t('homeView.message.gps')}}
                    </div>
                    <div class="gps-bottom">
                        <div class="community-admin" @click="goToCommunityAdmin">
                            <img src="@/assets/images/community-admin.png" class="gps-icon">
                            {{t('homeView.message.communityAdmin')}}
                        </div>
                        <div class="community-admin" @click="goToCommunityGroup">
                            <img src="@/assets/images/community-group.png" class="gps-icon">
                            {{t('homeView.message.communityGroup')}}
                        </div>
                        <div class="community-admin" @click="goToCommunityVip">
                            <img src="@/assets/images/people-vip.png" class="gps-icon">
                            {{t('homeView.message.communityVip')}}
                        </div>
                        <div class="community-admin" @click="goToCommunityList">
                            <img src="@/assets/images/people-list.png" class="gps-icon">
                            {{t('homeView.message.communityList')}}
                        </div>
                    </div>
                </div>
                <div class="tab-content" :class="{ sticky: isSticky }" ref="tabContent">
                    <div class="tab-left">
                        {{t('homeView.message.all')}}
                    </div>
                    <div class="time">
                        <div class="time-text" @click="showFilter = !showFilter">{{ currentSortLabel }}</div>
                        <img src="@/assets/images/down-arrow.png" class="down-arrow" :style="{ transform: showFilter ? 'rotate(180deg)' : 'none' }" />
                    </div>
                </div>
                <!-- 吸顶占位元素，防止内容跳跃 -->
                <div v-if="isSticky" class="tab-content-placeholder"></div>
                    <transition name="fade">
                        <div v-if="showFilter" class="filter-mask" @click="showFilter = false">
                            <div class="filter" v-if="showFilter">
                                <div class="fileter-menu fileter-line"></div>
                                <div 
                                v-for="option in sortOptions" 
                                :key="option.value" 
                                class="filter-menu"
                                :class="{active: sortField === option.value}"
                                @click="handleSort(option)"
                                >{{ option.label }}</div>
                                <div class="cancel" @click="showFilter = false">{{t('homeView.message.cancel')}}</div>
                            </div>
                        </div>
                    </transition>
                </div>
                <!-- 骨架屏：只在初始加载时显示 -->
                <template v-if="loading1 && isInitialLoading">
                    <div class="skeleton-card" v-for="n in 3" :key="n">
                        <div class="skeleton-header"></div>
                        <div class="skeleton-text"></div>
                        <div class="skeleton-img"></div>
                        <div class="skeleton-footer"></div>
                    </div>
                </template>
                <template v-else>
                    <div class="card-over">
                        <div class="card" v-for="(item, index) in userInfo" :key="index">
                            <div class="card-header">
                                <div class="personal-info"  @click="goDownload">
                                    <img v-lazy="item.userHeadUrl" class="avatar-img" />
                                    <div class="name-time">
                                            <div class="mark" v-if="item.authTypeInfo" :style="{ borderColor: item.authTypeInfo.color }">
                                            <img v-lazy="item.authTypeInfo.iconUrl" class="mark-img" />
                                            <div class="name" :style="{ color: item.authTypeInfo.color }">
                                                {{ item.userNick }}
                                            </div>
                                        </div>
                                        <div class="name" v-else>
                                            {{ item.userNick }}
                                        </div>
                                        <div class="card-time">ID:{{item.userName}}</div>
                                        <div class="card-time">{{ item.relativeTime}}</div>
                                    </div>
                                </div>
                                <div class="follow-info">
                                    <div class="follow-btn"  @click="goDownload">
                                        <span class="follow-text">{{ t('homeView.message.follow') }}</span>
                                    </div>
                                    <div class="card-menu-icon"  @click="goDownload">
                                        <img src="@/assets/images/card-menu.png" class="card-menu-img" />
                                    </div>
                                </div>
                            </div>
                            <div class="card-text" @click="goToDetails(item)">
                                <div class="card-text-content" v-html="processTextWithLinks(item.contentPreview)">
                                </div>
                                <span v-if="showMoreContent(item)" class="more-text" @click.stop="goToDetails(item)">
                                    ...More</span>
                                <!-- <br> -->
                                <div class="card-text-topic" v-for="(topic, idx) in item.topics" :key="idx">
                                    <div class="Newtopic">#</div>{{ topic }}
                                </div>
                            </div>
                            <div class="card-img" v-if="item.thumbnailImages && item.thumbnailImages.length"
                                @click="goToDetails(item)">
                                <!-- 单张图片 -->
                                <div v-if="item.thumbnailImages.length === 1" class="single-image">
                                    <img v-lazy="item.thumbnailImages[0]" class="card-img-icon" />
                                </div>

                                <!-- 两张图片：左右平分 -->
                                <div v-else-if="item.thumbnailImages.length === 2" class="two-images">
                                    <img v-lazy="item.thumbnailImages[0]" class="two-img-item" />
                                    <img v-lazy="item.thumbnailImages[1]" class="two-img-item" />
                                </div>

                                <!-- 三张图片：左边一张大图，右边两张小图上下排列 -->
                                <div v-else-if="item.thumbnailImages.length === 3" class="three-images">
                                    <div class="three-left">
                                        <img v-lazy="item.thumbnailImages[0]" class="three-left-img" />
                                    </div>
                                    <div class="three-right">
                                        <img v-lazy="item.thumbnailImages[1]" class="three-right-img" />
                                        <img v-lazy="item.thumbnailImages[2]" class="three-right-img" />
                                    </div>
                                </div>

                                <!-- 四张及以上图片：2x2网格，第四张显示剩余数量 -->
                                <div v-else class="four-plus-images">
                                    <div class="grid-row">
                                        <img v-lazy="item.thumbnailImages[0]" class="grid-img" />
                                        <img v-lazy="item.thumbnailImages[1]" class="grid-img" />
                                    </div>
                                    <div class="grid-row">
                                        <img v-lazy="item.thumbnailImages[2]" class="grid-img" />
                                        <div v-if="item.thumbnailImages.length > 4" class="grid-img more-images-overlay">
                                            <img v-lazy="item.thumbnailImages[3]" class="grid-img-bg" />
                                            <div class="overlay-content">
                                                <span class="more-count">+{{ item.thumbnailImages.length - 4 }}</span>
                                            </div>
                                        </div>
                                        <img v-else v-lazy="item.thumbnailImages[3]" class="grid-img" />
                                    </div>
                                </div>
                            </div>
                            <div 
                                class="card-group" 
                                v-if="item.groupHeadUrl && item.groupName && item.groupCurrenPersonNum"
                                @click="goToDetails(item)"
                            >
                                <div class="group-info">
                                    <div class="group-head">
                                        <img v-lazy="item.groupHeadUrl" class="group-avatar" />
                                        <div class="group-name">
                                            <span>{{ item.groupName && item.groupName.length > 10 ? item.groupName.slice(0,
                                                10) + '...' : item.groupName }}</span>
                                            <img src="@/assets/images/group-icon.png" class="group1" />
                                        </div>
                                    </div>
                                    <div class="group-num">
                                        <span>{{ t('homeView.message.member') }}({{ item.groupCurrenPersonNum }})</span>
                                        <img src="@/assets/images/group-icon2.png" class="group2" />
                                    </div>
                                </div>
                            </div>
                            <div class="card-menu">
                                <div class="like menu-div" @click="goToDetails(item)">
                                    <img src="@/assets/images/nolike-icon.png" class="menu-icon" />
                                    <span class="menu-text">{{ item.likeCount }}</span>
                                </div>
                                <div class="comment menu-div" @click="goToDetails(item)">
                                    <img src="@/assets/images/comment-icon.png" class="menu-icon" />
                                    <span class="menu-text">{{ item.commentCount }}</span>
                                </div>
                                <div class="forward menu-div" @click="goToDetails(item)" >
                                    <img src="@/assets/images/forward-icon.png" class="menu-icon" />
                                    <span class="menu-text">{{ item.forwardCount }}</span>
                                </div>
                                <div class="hot menu-div" @click="goToDetails(item)">
                                    <img src="@/assets/images/hot-icon.png" class="menu-icon" />
                                    <span class="menu-text">{{ item.browseCount }}</span>
                                </div>

                            </div>
                            <div class="line">
                            </div>
                        </div>
                    </div>
                    
                    <!-- 触底加载指示器 -->
                    <div v-if="isLoadingMore" class="load-more-indicator">
                        <div class="loading-spinner"></div>
                        <span class="loading-text">{{ t('homeView.message.loadingMore') || '加载更多...' }}</span>
                    </div>
                </template>
            </div>
            <!-- 如果source为空，则显示下载提示 -->
            <div class="down-tips" @click="goDownload" v-if="!appSource || appSource ==5">
                <span class="downTips-text">{{ t('homeView.message.downTips') }}</span>
            </div>
        </div>
        
        <!-- 滚动按钮 -->
        <transition name="fade">
            <div v-if="showScrollButtons" class="scroll-buttons">
                <div v-if="showTopButton" class="scroll-btn top-btn" @click="scrollToTop">
                    <img src="@/assets/images/upPage.png" class="top-btn-img">
                </div>
                <div v-if="showDownButton" class="scroll-btn down-btn" @click="scrollDown">
                    <img src="@/assets/images/nextPage.png" class="top-btn-img">
                </div>
            </div>
        </transition>
    <!-- filepath: /Users/cuiqinglong/Desktop/Simi_PC/community-h5/src/views/homeView.vue -->
    <AppDialog v-model="showDialog" :title="t('AppDialog.title')" :desc="t('AppDialog.desc')"
        :btnText="t('AppDialog.btnText')" />
    <BaseToast v-model="showToast" :message="toastMsg" />
</template>

<style scoped>
.box {
    width: 100%;
    height: 100%;
    overflow: auto;
    background-color: #F3F4F6;
}

.down-box {
    width: 50%;
    height: 100%;
    margin: 0 auto;
}

.header-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    width: 100%;
}

.header-line {
    width: 100%;
    height: 100%;
    background: #FFF;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05);
    display: flex;
    align-items: center;
    justify-content: center;
}

.header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 20px;
    margin-bottom: 20px;
    margin: 0 auto;
    background-color: #fff;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05);
}

.header-top-content {
    display: flex;
    width: 90%;
    align-items: center;
    justify-content: space-between;
    margin: 0 auto;
    padding: 10px 0px;
}

.header-down {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-top: 10px;
    margin-bottom: 10px;

}

.header-down-text {
    color: #111827;
    text-align: center;
    font-family: Inter;
    font-size: 40px;
    font-style: normal;
    font-weight: 700;
    line-height: 60px;
    /* 150% */
}
.card-over {
    width: 100%;
}
.header-down-content-box {
    color: #4B5563;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 24px;
    /* 150% */
    margin-top: 10px;
    width: 80%;
}

.logo-img {
    width: 207px;
    height: 56px;
}

.header-top-right {
    display: flex;
    padding: 10px 13px 10px 14px;
    justify-content: center;
    align-items: center;
    gap: 3.612px;
    flex-shrink: 0;
    border-radius: 9999px;
    background: rgba(79, 70, 229, 0.10);
    position: relative;
}

.download-menu-card {
    position: absolute;
    top: 110%;
    /* 稍微下移，避免遮挡按钮 */
    right: 0;
    min-width: 160px;
    background: #fff;
    border-radius: 18px;
    box-shadow: 0 4px 24px 0 rgba(0, 0, 0, 0.08);
    padding: 18px 0 10px 0;
    z-index: 999;
    display: flex;
    flex-direction: column;
    align-items: stretch;
}

.download-menu-item {
    font-family: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
    font-size: 18px;
    color: #222;
    font-weight: 600;
    padding: 12px 22px 12px 22px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    transition: background 0.2s;
}

.download-menu-item:hover {
    background: #f5f6fa;
}

.arrow {
    font-size: 20px;
    color: black;
    margin-left: 8px;
}

.msg-img {
    width: 16px;
    height: 16px;
}

.msg-text {
    color: #4F46E5;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 24px;
    /* 150% */
}

.down-arrow-img {
    width: 12px;
    height: 8px;
}

.header-center {
    color: #111827;
    text-align: center;
    font-family: Inter;
    font-size: 40px;
    font-style: normal;
    font-weight: 700;
    line-height: 60px;
    /* 150% */
    display: flex;
    flex-direction: column;
}

.header-center-text2 {
    color: #4B5563;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 24px;
    /* 150% */
}

.header-down-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    max-width: 768px;
    height: 100%;
    margin: 0 auto;
    background-color: #fff;
}



.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 90%;
    margin: 0 auto;
    margin-top: 15px;
    margin-bottom: 20px;
}

.left {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 20px;
}

.discover span,
.follow span {
    color: grey;
    /* 未选中时为灰色 */
    text-decoration: none;
    /* 未选中时无下划线 */
    transition: all 0.3s ease;
    /* 添加过渡效果使切换更平滑 */
}

.active-tab {
    color: #121212 !important;
    /* 选中时为黑色，!important 确保优先级 */
    text-decoration-line: underline !important;
    text-decoration-style: solid !important;
    text-decoration-color: #3D8AF5 !important;
    text-decoration-thickness: 5px !important;
    text-underline-offset: 2px !important;
    font-weight: 500;
    color: var(--Elements-Black, #121212);
    text-align: center;
    font-family: "Helvetica Neue";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}

.right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
}

.search-icon {
    width: 18px;
    height: 19px;
}

.msg-icon {
    width: 17px;
    height: 18px;
}

.post {
    padding: 4px 10px;
    position: relative;
    z-index: 1;
    border-radius: 19px;
    background: #fff;
    /* 内部背景色 */
    cursor: pointer;
    /* 取消原有border/border-image */
    border: none;
}

.post::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 19px;
    padding: 2px;
    /* 边框宽度 */
    background: linear-gradient(90deg, #3D8AF5, #3DF574);
    -webkit-mask:
        linear-gradient(#fff 0 0) content-box,
        linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask:
        linear-gradient(#fff 0 0) content-box,
        linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
}

.post-text {
    color: #000;
    text-align: center;
    font-family: Helvetica;
    font-size: 13px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
}

.banner {
    margin-top: 30px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 15px;
    width: 100%;
}

.bannerList {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    overflow-x: scroll;
    width: 90%;
    scrollbar-width: none;
    /* Firefox */
    -ms-overflow-style: none;
    /* IE和Edge */
}

.bannerList::-webkit-scrollbar {
    display: none;
    /* Chrome、Safari、Opera */
}

.banner-info {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-right: 15px;

}

.recommend-avatar {
    width: 64px;
    height: 64px;
    border-radius: 10px;
}

.recommend-name {
    display: flex;
    justify-content: center;
    align-items: center;
}

.name-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 13px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
    /* 162.722% */
}

.more {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    width: 10%;
    z-index: 2;
    box-shadow:
        -24px 0 48px -24px rgba(0, 0, 0, 0.08),
        -8px 0 16px -8px rgba(0, 0, 0, 0.04);
    background-color: #FFF;
    /* height: 100%; */
}

.all {
    color: #3D8AF5;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    display: block;
    height: 100%;
}

.topic {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    margin: 0 auto;
    margin-top: 15px;
}

.topic-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: 21.154px;
    /* 151.099% */
}

.sort-icon {
    width: 16px;
    height: 16px;
}

.topic-list {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 95%;
    margin: 0 auto;
    margin-top: 10px;
    overflow-x: auto;
    scroll-behavior: smooth;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    /* Firefox */
    -ms-overflow-style: none;
    /* IE and Edge */
    gap: 10px;
    padding: 5px 0;
}

.topic-list::-webkit-scrollbar {
    display: none;
    /* Chrome, Safari, Opera */
}

.topic-item {
    flex-shrink: 0;
    border-radius: 18px;
    background: #EDEDED;
    display: flex;
    white-space: nowrap;
}

.topic-item-text {
    color: #1A1A1A;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    padding: 8px 10px;
}

.all-topic {
    flex-shrink: 0;
    display: flex;
    z-index: 3;
}

.all-topic-text {
    color: #1A1A1A;
    background: #EDEDED;
    /* 默认灰色背景 */
    border-radius: 18px;
    /* 和高亮时一致 */
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    padding: 8px 10px;
    transition: background 0.2s, color 0.2s;
}

.all-topic-text.active-topic {
    background: #3D8AF5;
    color: #fff;
}

.topic-more {
    flex-shrink: 0;
    color: #3D8AF5;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 500;
    line-height: 21px;
    z-index: 3;
}

.content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    margin-top: 16px;
    width: 100%;
    max-width: 768px;
    margin: 0 auto;
}

.tab {
    width: 100%;
    background: #F1F1F1;
}

.tab-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 15px;
    width: 100%;
    margin: 0 auto;
    background: #F6F6F6;
    margin-top: 15px;
    transition: box-shadow 0.2s ease;
}

/* 吸顶效果样式 - 优化防闪屏 */
.tab-content.sticky {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    margin-top: 0;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    /* 确保吸顶时保持原有样式 */
    background: #F6F6F6;
    padding: 10px 15px;
}

/* 吸顶占位元素样式 */
.tab-content-placeholder {
    height: 50px; /* 与tab-content高度一致 */
    background: transparent;
}

.tab-left {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: #000;
    font-weight: 500;
}

.time {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 5px;
}

.time-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 21.154px;
    /* 151.099% */
    cursor: pointer;
    font-weight: 500;
}

.filter-mask {
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.05);
    z-index: 1000;
    display: flex;
    align-items: flex-end;
    justify-content: center;
}

.filter {
    width: 100vw;
    background: #fff;
    border-radius: 30px 30px 0 0;
    box-shadow: 0 -2px 16px rgba(0, 0, 0, 0.08);
    padding: 10px 0 24px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    animation: none;
    max-width: 768px;
    margin: 0 auto;
}

.down-arrow {
    width: 11px;
    height: 6px;
}

.Featured-text,
.announcement-text {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: 21.154px;
    /* 151.099% */
    cursor: pointer;
}

.active-content-tab {
    color: #3D8AF5 !important;
}

.down-tips {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 29px;
    background: #3D8AF5;
    padding: 12px 20px;
    z-index: 11;
    width: fit-content;
    margin: 0 auto;
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    cursor: pointer;
}

.downTips-text {
    color: #FFF;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 21px;
    white-space: nowrap;
}

.card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 100%;
    margin: 0 auto;
}

.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
    margin-top: 10px;
}

.personal-info {
    display: flex;
    align-items: center;
    gap: 5px;
}

.name-time {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 2px;
}
 .mark{
     display: flex;
     align-items: center;
     border: 1px solid #3D8AF5;
     border-radius: 30px;
     padding: 2px 4px;
     width: fit-content;
 }
.mark-img{
    width:  18px;
    height: 18px;
    margin-right: 4px;
}
.avatar-img {
    width: 50px;
    height: 50px;
    border-radius: 10px;
}

.name {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 700;
}

.card-time {
    color: #6E6E6E;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
}

.follow-info {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 5px;
}

.follow-btn {
    display: flex;
    border-radius: 19px;
    border: 1px solid #3D8AF5;
    background: #3D8AF5;
    padding: 5px 10px;
    justify-content: center;
    align-items: center;
}

.follow-text {
    color: #FFF;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 500;
}

.card-menu-icon {
    margin-top: 4px;
}

.card-menu-img {
    width: 24px;
    height: 24px;
}

.card-text {
    /* display: flex; */
    justify-content: flex-start;
    align-items: flex-start;
    flex-wrap: wrap;
    width: 95%;
    margin-top: 10px;
}

.card-text-content {
    color: #1A1A1A;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
    /* 137.5% */
    word-break: break-word;
    /* 或者 break-all，不含空格的字符串也可断行 */
    overflow-wrap: anywhere;
    /* 更激进的断行，现代浏览器支持更好 */
    box-sizing: border-box;
    /* 避免未来加内边距时的视觉超宽 */
    max-width: 100%;
    /* 进一步限制 */
}

.card-text-topic {
    color: #3D8AF5;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    margin-top: 5px;

    border-radius: 47px;
    border: 1px solid rgba(61, 138, 245, 0.30);
    width: fit-content;
    padding: 6px;
    display: flex;
    align-items: center;
}
.Newtopic{
    color: #fff;
    background-color: #3D8AF5;
    border-radius: 50%;
    width: fit-content;
    padding: 2px 6px;
    font-size: 14px;
    margin-right: 2px;
}
.card-img {
    display: flex;
    margin-top: 20px;
    width: 95%;
    max-height: 400px;
    min-height: 200px;
    cursor: pointer;
}

/* 单张图片样式 */
.single-image {
    width: 100%;
}

.card-img-icon {
    width: 100%;
    object-fit: cover;
    border-radius: 8px;
    height: 100%;
}

/* 两张图片样式：左右平分 */
.two-images {
    display: flex;
    gap: 2px;
    width: 100%;
    height: 200px;
}

.two-img-item {
    width: 50%;
    object-fit: cover;
    height: 100%;
}

.two-img-item:first-child {
    border-radius: 8px 0 0 8px;
}

.two-img-item:last-child {
    border-radius: 0 8px 8px 0;
}

/* 三张图片样式：左边大图，右边两张小图 */
.three-images {
    display: flex;
    gap: 2px;
    width: 100%;
}

.three-left {
    width: 50%;
    height: 100%;
}

.three-left-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 8px 0 0 8px;
}

.three-right {
    width: 50%;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.three-right-img:first-child {
    width: 100%;
    height: calc(50% - 1px);
    object-fit: cover;
    border-radius: 0 8px 0 0;
}

.three-right-img:last-child {
    width: 100%;
    height: calc(50% - 1px);
    object-fit: cover;
    border-radius: 0 0 8px 0;
}

/* 四张及以上图片样式：2x2网格 */
.four-plus-images {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
}

.grid-row {
    display: flex;
    gap: 2px;
    height: calc(50% - 1px);
}

.grid-img {
    width: 50%;
    height: 100%;
    object-fit: cover;
}

/* 四宫格每个位置的圆角 */
.grid-row:first-child .grid-img:first-child {
    border-radius: 8px 0 0 0;
    /* 左上角 */
}

.grid-row:first-child .grid-img:last-child {
    border-radius: 0 8px 0 0;
    /* 右上角 */
}

.grid-row:last-child .grid-img:first-child {
    border-radius: 0 0 0 8px;
    /* 左下角 */
}

.grid-row:last-child .grid-img:last-child {
    border-radius: 0 0 8px 0;
    /* 右下角 */
}

.more-images-overlay {
    position: relative;
    overflow: hidden;
}

.grid-img-bg {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.overlay-content {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 0 0 8px 0;
}

.more-count {
    color: #fff;
    font-size: 24px;
    font-weight: bold;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}

.card-menu {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 95%;
    padding: 10px 0px;
}

.menu-icon {
    width: 24px;
    height: 24px;
}

.line {
    width: 100%;
    height: 10px;
    background-color: #F1F1F1;
    
}

.image-container {
    position: relative;
    width: 100%;
    height: 551px;
    overflow: hidden;
    touch-action: pan-y pinch-zoom;
    cursor: grab;
}

.image-container:active {
    cursor: grabbing;
}

/* .card-img-icon {
    width: 100%;
    height: auto;
    max-height: 551px;
    object-fit: contain;
    transition: transform 0.3s ease;
    user-select: none;
    -webkit-user-drag: none;
    border-radius: 8px;
} */

.image-indicators {
    position: absolute;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 10;
    background: rgba(0, 0, 0, 0.3);
    padding: 4px 8px;
    border-radius: 12px;
}

.image-indicators span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.5);
    transition: all 0.3s ease;
}

.image-indicators span.active {
    background: white;
    transform: scale(1.2);
}

.card-group {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    background-color: #F1F1F1;
    width: 95%;
    margin-top: 8px;
    border-radius: 8px;
}

.group-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: #F1F1F1;
    margin-left: 10px;
    width: 95%;
    padding: 5px 0px;
}

.group-head {
    display: flex;
    align-items: center;
    justify-content: flex-start;
}

.group-name {
    display: flex;
    align-items: center;
}

.group-avatar {
    width: 37px;
    height: 37px;
    border-radius: 10px;
}

.group-name {
    margin-left: 10px;
}

.group-num {
    display: flex;
    align-items: center;
    margin-right: 10px;
    gap: 10px;
}

.group1 {
    width: 20px;
    height: 20px;
    margin-left: 10px;
}

.group2 {
    width: 7px;
    height: 14px;
}

.menu-div {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    cursor: pointer;
    transition: opacity 0.3s ease;
}

.menu-div.loading {
    opacity: 0.6;
    pointer-events: none;
}

.menu-text {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Inter;
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}

.more-text {
    color: #3D8AF5;
    cursor: pointer;
    margin-left: 2px;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: Helvetica;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 1.2;
    /* 137.5% */
}

.text-link {
    color: #3D8AF5;
    text-decoration: underline;
    cursor: pointer;
    word-break: break-all;
    font-size: inherit;
    font-family: inherit;
}


.filter {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1000;
    background-color: #FFF;
    border-radius: 20px 20px 0 0;
    box-shadow: 0 -2px 16px rgba(0, 0, 0, 0.08);
    padding: 10px 0 30px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    animation: none;
    gap: 25px;
}

/* 进入和离开动画 */
.slide-up-enter-active,
.slide-up-leave-active {
    transition: transform 0.3s cubic-bezier(.25, .8, .25, 1), opacity 0.3s;
}

.slide-up-enter-from,
.slide-up-leave-to {
    transform: translateY(100%);
    opacity: 0;
}

.slide-up-enter-to,
.slide-up-leave-from {
    transform: translateY(0);
    opacity: 1;
}

.fileter-line {
    background-color: #6E6E6E;
    width: 9%;
    height: 4px;
    border-radius: 10px;

}

.cancel {
    display: flex;
    background-color: #EDEDED;
    border-radius: 20px;
    width: 85%;
    align-items: center;
    justify-content: center;
    padding: 10px 0px;
    cursor: pointer;
}

.filter-menu.active {
    color: #3D8AF5;
    font-weight: bold;
}

.topic-item-text.active-topic {
    background: #3D8AF5;
    color: #fff;
    border-radius: 18px;
}

.community-header {
   width: 100%;
   display: flex;
   flex-direction: column;
   align-items: center;
   justify-content: center;
}
.top{
    width: 100%;
    /* height: 300px; */
}
.newTop {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.center {
    width: 95%;
    margin: 0 auto;
    display: flex;
    align-items: end;
    margin-top: -28px;
}

.newHeader {
    border-radius: 16px;
    border: 0 solid #FFF;
    width: 80px;
    height: 80px;
}

.community-info {
    margin-left: 10px;
}

.community-name {
    color: #000;
    font-family: "PingFang SC";
    font-size: 24px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}

.people-info {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 300;
    line-height: normal;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
}
.people-num{
    display: flex;
    align-items: center;
}
.people-img{
    width: 20px;
    border-radius: 50px;
    border: 2px solid #FFF;
    margin-right: -6px;
    height: 20px;
}
.people-num-text{
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 300;
    line-height: normal;
}
.bottom {
    width: 95%;
    margin: 0 auto;
    margin-top: 10px;

    display: flex;
    align-items: center;
    justify-content: space-between;
}
.bottom-text{
    color: #555;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 1.2;
}

.more-btn {
    color: #3D8AF5;
    cursor: pointer;
    font-weight: 500;
    margin-left: 2px;
}

.more-btn:hover {
    color: #2563eb;
}
.group-icon2{
    width: 14px;
    height: 14px;
}
.line {
    width: 100%;
    height: 5px;
    background: #F6F6F6;
    margin-top: 10px;
    margin-bottom: 10px;
}

.gps {
    display: flex;
    width: 95%;
    flex-direction: column;
}

.gps-name {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    margin-top: 10px;
}

.gps-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 10px;
}

.gps-icon {
    width: 60%;
}

.community-admin {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 15%;

    color: #000;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    white-space: nowrap;
}

.card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 95%;
    margin-top: 10px;
}

.new-sort {
    width: 20px;
    height: 20px;
}

.skeleton-avatar {
    width: 64px;
    height: 64px;
    border-radius: 10px;
    background: #eee;
    margin-right: 15px;
    animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-topic {
    width: 60px;
    height: 32px;
    border-radius: 18px;
    background: #eee;
    margin-right: 10px;
    display: inline-block;
    animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-card {
    width: 95%;
    margin: 20px auto 0 auto;
    background: #fff;
    border-radius: 10px;
    padding: 16px;
    box-sizing: border-box;
    animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-header {
    width: 120px;
    height: 20px;
    background: #eee;
    border-radius: 10px;
    margin-bottom: 12px;
}

.skeleton-text {
    width: 100%;
    height: 16px;
    background: #eee;
    border-radius: 8px;
    margin-bottom: 12px;
}

.skeleton-img {
    width: 100%;
    height: 180px;
    background: #eee;
    border-radius: 10px;
    margin-bottom: 12px;
}

.skeleton-footer {
    width: 60%;
    height: 16px;
    background: #eee;
    border-radius: 8px;
}

@keyframes skeleton-loading {
    0% {
        background-color: #eee;
    }

    50% {
        background-color: #f5f5f5;
    }

    100% {
        background-color: #eee;
    }
}

.card-swiper {
    width: 100%;
    /* height: 551px; */
}

/* Swiper 分页小圆点样式 */
:deep(.swiper-pagination-bullet) {
    background: #3D8AF5;
    opacity: 0.5;
}

:deep(.swiper-pagination-bullet-active) {
    background: #3D8AF5;
    opacity: 1;
}

/* 滚动按钮样式 */
.scroll-buttons {
    position: fixed;
    right: 20px;
    bottom: 50px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    z-index: 999;
}

.scroll-btn {
    width: 40px;
    height: 40px;
    background: #fff;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: #3D8AF5;
    box-shadow: 0px 4px 12.3px rgba(0, 0, 0, 0.25);
    transition: all 0.3s ease;
}

.scroll-btn:active {
    transform: scale(0.95);
}

.top-btn-img {
    width: 24px;
    height: 24px;
}

.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
}

/* 触底加载指示器样式 */
.load-more-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    gap: 10px;
    background: #fff;
    margin: 10px 0;
    border-radius: 8px;
}

.loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #f3f3f3;
    border-top: 2px solid #3D8AF5;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

.loading-text {
    color: #666;
    font-size: 14px;
    font-family: "PingFang SC";
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
</style>
