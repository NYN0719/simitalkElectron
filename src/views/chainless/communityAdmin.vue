<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { getUserInfo, getMyCommunity, getCommunityListNew } from '@/api/home'
import { BASE_OSS_URL } from '@/config'
import { isMobile } from '@/utils/isMobile'
import { getUrlParam } from '@/utils/getUrlParam'


const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// 用户信息相关状态
const userInfo = ref(null)
const loading = ref(false)
// 动态列表数据（这里应该是单独的动态数据，不是userInfo）
const dynamicList = ref([])
// 我的社区数据
const myCommunityList = ref([])

// 分页相关状态
const pageNum = ref(1)
const pageSize = ref(10)
const hasMore = ref(true)
const isLoadingMore = ref(false)
const lastLoadTime = ref(0) // 记录上次加载时间，防止重复请求
const requestId = ref(0) // 请求ID，用于跟踪请求

// 筛选相关状态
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

// 计算当前排序标签
const currentSortLabel = computed(() => {
    const found = sortOptions.find(opt => opt.value === sortField.value)
    return found ? found.label : ''
})

// 计算社区数量
const communityCount = computed(() => {
  return myCommunityList.value.length
})

// 处理弹窗显示
const handleShowDialog = () => {
    // 显示弹窗逻辑
}

// Toast 相关状态
const toastVisible = ref(false)
const toastMessage = ref('')

// 处理Toast显示
const handleShowToast = (message) => {
  toastMessage.value = message
  toastVisible.value = true
  setTimeout(() => {
    toastVisible.value = false
  }, 2000)
}

// 跳转到详情页
const goToDetails = (item) => {
    // 传递帖子id
    router.push({ name: 'articledetail', params: { id: item.articleId } })
}

// 判断是否显示更多内容
const showMoreContent = (item) => {
  return item.contentPreview && item.content && item.contentPreview.length < item.content.length
}

// 处理排序
const handleSort = (option) => {
    sortField.value = option.value
    showFilter.value = false
    
    // 重置分页状态
    pageNum.value = 1
    hasMore.value = true
    dynamicList.value = []
    
    console.log('排序切换，重置分页到第一页')
    
    // 滚动到顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
    
    // 重新获取数据
    if (userInfo.value?.userId) {
        fetchCommunityList(userInfo.value.userId, false)
    }
}

// 复制到剪贴板功能
const copyToClipboard = async (text, type) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      // 降级方案
      const textArea = document.createElement('textarea')
      textArea.value = text
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()
      try {
        document.execCommand('copy')
      } catch (err) {
        console.error('复制失败:', err)
      }
      document.body.removeChild(textArea)
    }
    handleShowToast(`${type}复制成功`)
  } catch (err) {
    console.error('复制失败:', err)
    handleShowToast('复制失败')
  }
}

// 处理Facebook点击
const handleFacebookClick = () => {
  if (userInfo.value?.facebook) {
    copyToClipboard(userInfo.value.facebook, 'Facebook')
  } else {
    handleShowToast('暂无Facebook信息')
  }
}

// 处理Twitter点击
const handleTwitterClick = () => {
  if (userInfo.value?.twitter) {
    copyToClipboard(userInfo.value.twitter, 'Twitter')
  } else {
    handleShowToast('暂无Twitter信息')
  }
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

// 触底加载函数
const handleScroll = () => {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const windowHeight = window.innerHeight
  const documentHeight = document.documentElement.scrollHeight
  
  // 处理滚动按钮显示/隐藏
  handleScrollButtonsVisibility()
  
  // 距离底部100px时触发加载
  if (scrollTop + windowHeight >= documentHeight - 100) {
    // 防止快速连续触发
    if (Date.now() - lastLoadTime.value < 500) { // 0.5秒内只允许触发一次
      return
    }
    
    if (hasMore.value && !isLoadingMore.value && userInfo.value?.userId) {
      lastLoadTime.value = Date.now()
      
      // pageNum 自动加1
      pageNum.value++
      
      // 立即开始加载，不需要延迟
      fetchCommunityList(userInfo.value.userId, true) // 用于加载更多数据
    }
  }
}

// 监听滚动显示/隐藏按钮
const handleScrollButtonsVisibility = () => {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  const windowHeight = window.innerHeight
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

// 返回上一页
const goBack = () => {
    router.go(-1)
}

// 调用获取用户信息接口
const fetchUserInfo = async () => {
  try {
    loading.value = true
    // 从 URL 获取 communityId，如果没有则使用默认值 1
    const communityId = getUrlParam('communityId') || route.query.communityId || 1
    const response = await getUserInfo(communityId)
    if (response.data && response.data.resultCode === '200' && response.data.content) {
      const data = response.data.content
      userInfo.value = {
        byLikeCount: data.byLikeCount || 0,
        attentionCount: data.attentionCount || 0,
        fansCount: data.fansCount || 0,
        userName: data.userName || '',
        userHeadUrl: data.userHeadUrl ? data.userHeadUrl.replace(data.userHeadUrl.split('/n')[0], BASE_OSS_URL) : data.userHeadUrl,
        userNick: data.userNick || '',
        userSign: data.userSign || '',
        facebook: data.facebook || '',
        twitter: data.twitter || '',
        blogsCount: data.blogsCount || 0,
        userId: data.userId || '',
        // 存储 authTypeInfo 信息
        authTypeInfo: data.authTypeInfo ? {
          authType: data.authTypeInfo.authType,
          color: data.authTypeInfo.color,
          iconUrl: data.authTypeInfo.iconUrl ? data.authTypeInfo.iconUrl.replace(data.authTypeInfo.iconUrl.split('/n')[0], BASE_OSS_URL) : data.authTypeInfo.iconUrl
        } : null
      }
      
      // 获取用户信息成功后，调用社区列表接口
      if (userInfo.value.userId) {
        await fetchCommunityList(userInfo.value.userId, false)
      }
    }
  } catch (error) {
    console.error('获取用户信息失败:', error)
  } finally {
    loading.value = false
  }
}

// 调用获取我的社区接口
const fetchMyCommunity = async () => {
  try {
    // 从 URL 获取 communityId，如果没有则使用默认值 1
    const communityId = getUrlParam('communityId') || route.query.communityId || 1
    const response = await getMyCommunity(communityId)
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      // 存储社区列表，提取 name 和 headUrl
      myCommunityList.value = response.data.content.data.list.map(item => ({
        id: item.id,
        name: item.name,
        headUrl: item.headUrl ? item.headUrl.replace(item.headUrl.split('/n')[0], BASE_OSS_URL) : item.headUrl,
        introduction: item.introduction,
        currentNum: item.currentNum,
        communityType: item.communityType,
        description: item.description
      }))
    
    }
  } catch (error) {
    console.error('获取我的社区信息失败:', error)
  }
}

// 调用获取社区列表接口，使用userId作为authorId
const fetchCommunityList = async (userId, isLoadMore = false) => {
  // 防止重复请求
  if (isLoadingMore.value) {
    console.log('正在加载中，跳过重复请求')
    return
  }
  
  // 设置加载状态
  isLoadingMore.value = true
  
  // 生成请求ID
  const currentRequestId = ++requestId.value
  
  
  try {
    // 从 URL 获取 communityId，如果没有则使用默认值 1
    const communityId = getUrlParam('communityId') || route.query.communityId || 1
    
    const params = {
      size: pageSize.value,   
      page: pageNum.value,
      authorId: userId,  // 使用userId作为authorId
      sortField: sortField.value,  // 添加排序字段
      communityId: communityId  // 使用动态的 communityId
    }
    const response = await getCommunityListNew(params)
    
    // 检查请求是否仍然有效（防止过期请求覆盖新数据）
    if (currentRequestId !== requestId.value) {
      console.log('请求已过期，跳过处理', { currentRequestId, latestRequestId: requestId.value })
      return
    }
    
    if (response.data && response.data.resultCode === '200' && response.data.content?.data?.list) {
      const newList = response.data.content.data.list.map(item => ({
        articleId: item.articleId,
        userHeadUrl: item.userHeadUrl ? item.userHeadUrl.replace(item.userHeadUrl.split('/n')[0], BASE_OSS_URL) : item.userHeadUrl,
        userNick: item.userNick,
        userName: item.userName,
        content: item.content,
        contentPreview: item.contentPreview,
        topics: item.topics || [],
        thumbnailImages: item.thumbnailImages ? item.thumbnailImages.map(img => img ? img.replace(img.split('/n')[0], BASE_OSS_URL) : img) : [],
        likeCount: item.likeCount || 0,
        commentCount: item.commentCount || 0,
        forwardCount: item.forwardCount || 0,
        browseCount: item.browseCount || 0,
        createTime: item.createTime,
        relativeTime: item.relativeTime,
        groupHeadUrl: item.groupHeadUrl ? item.groupHeadUrl.replace(item.groupHeadUrl.split('/n')[0], BASE_OSS_URL) : item.groupHeadUrl,
        groupName: item.groupName,
        groupCurrenPersonNum: item.groupCurrenPersonNum,
        // 存储 authTypeInfo 信息
        authTypeInfo: item.authTypeInfo ? {
          authType: item.authTypeInfo.authType,
          color: item.authTypeInfo.color,
          iconUrl: item.authTypeInfo.iconUrl ? item.authTypeInfo.iconUrl.replace(item.authTypeInfo.iconUrl.split('/n')[0], BASE_OSS_URL) : item.authTypeInfo.iconUrl
        } : null
      }))
      
      // 根据是否为加载更多来决定数据合并方式
      if (isLoadMore) {
        dynamicList.value = [...dynamicList.value, ...newList]
      } else {
        dynamicList.value = newList
      }
      
      // 判断是否还有更多数据
      // 如果返回的数据量小于请求的数量，说明没有更多数据了
      hasMore.value = newList.length >= pageSize.value
      
    }
  } catch (error) {
    console.error('获取用户动态列表失败:', error)
  } finally {
    isLoadingMore.value = false
  }
}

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

// 创建节流后的滚动处理函数
const throttledHandleScroll = throttle(handleScroll, 16)

// 页面挂载时调用接口
onMounted(() => {
  fetchUserInfo()
  fetchMyCommunity()
  // 添加滚动监听
  window.addEventListener('scroll', throttledHandleScroll)
  // 初始化滚动按钮状态
  handleScrollButtonsVisibility()
  
})

// 页面卸载时移除监听器
onUnmounted(() => {
  window.removeEventListener('scroll', throttledHandleScroll)
})

// 监听路由参数变化，当 communityId 改变时重新获取数据
watch(() => route.query.communityId, async (newCommunityId, oldCommunityId) => {
  if (newCommunityId && newCommunityId !== oldCommunityId) {
    console.log('社区ID变化，重新加载社区主数据:', newCommunityId)
    // 重置分页
    pageNum.value = 1
    dynamicList.value = []
    // 重新获取用户信息和社区列表
    await fetchUserInfo()
    await fetchMyCommunity()
  }
})


const goDownload = (item) => {
    if (item?.articleId) {
        window.open('https://simitalk.top/appdownload?communityId=' + item?.articleId, '_blank');
    } else {
        window.open('https://simitalk.top/appdownload', '_blank');
    }
    // if (isMobile()) {
    //     router.push('/appdownload')
    // } else {
    //     window.open('http://simitalk.top/appdownload/ios', '_blank');
    // }
}
</script>

<template>
    <div class="box">
        <div class="content">
            <div class="back" @click="goBack">
                <img src="@/assets/images/back.png" class="back-img">
                <div class="back-title">{{t('communityAdmin.title')}}</div>
            </div>
            <div class="people-info">
                <div class="header">
                    <img v-lazy="userInfo?.userHeadUrl" class="avatar">
                </div>
                <div class="name-comunity">
                    <div class="name-cid">
                        <div class="mark" v-if="userInfo?.authTypeInfo" :style="{ borderColor: userInfo.authTypeInfo.color }">
                            <img v-lazy="userInfo.authTypeInfo.iconUrl" class="mark-img" />
                            <div class="cid-name" :style="{ color: userInfo.authTypeInfo.color }">
                                {{ userInfo?.userNick}}
                            </div>
                        </div>
                        <div class="cid-name" v-else>
                            {{ userInfo?.userNick}}
                        </div>
                        <div class="cid">
                            ID:{{ userInfo?.userName }}
                        </div>
                    </div>
                    <div class="community-info">
                        <div class="info"  @click="goDownload()">
                            <div class="number">
                                {{ userInfo?.blogsCount }}
                            </div>
                            <div class="number-text">
                                {{t('communityAdmin.Dynamic')}}
                            </div>
                        </div>
                        <div class="info"  @click="goDownload()">
                            <div class="number">
                                {{ userInfo?.byLikeCount }}
                            </div>
                            <div class="number-text">
                                {{t('communityAdmin.Like')}}
                            </div>
                        </div>
                        <div class="info"  @click="goDownload()">
                            <div class="number">
                                {{ userInfo?.attentionCount }}
                            </div>
                            <div class="number-text">
                                {{t('communityAdmin.Follow')}}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="sign">
                {{ userInfo?.userSign }}
            </div>
            <div class="icon">
                <img 
                    v-if="userInfo?.facebook" 
                    src="@/assets/images/Facebook.png" 
                    class="social-icon" 
                    @click="handleFacebookClick"
                    :title="userInfo.facebook"
                >
                <img 
                    v-if="userInfo?.twitter" 
                    src="@/assets/images/Twitter.png" 
                    class="social-icon"
                    @click="handleTwitterClick"
                    :title="userInfo.twitter"
                >
                <!-- <img src="@/assets/images/WhatsApp.png" class="social-icon">
                <img src="@/assets/images/TelegramApp.png" class="social-icon">
                <img src="@/assets/images/YouTube.png" class="social-icon"> -->
            </div>
            <div class="my-community">
                <div class="my-community-title">
                    <div class="title">
                        {{t('communityAdmin.create')}}
                    </div>
                    <!-- <div class="see-more">
                        查看更多 
                        <img src="@/assets/images/newBack.png" class="right-img">
                    </div> -->
                </div>
                <div class="community-list">
                    <div class="community-item" @click="goDownload(community)" v-for="(community, index) in myCommunityList" :key="community.id">
                        <img v-lazy="community.headUrl" class="community-icon">
                        <div class="community-name">
                            {{ community.name }}
                        </div>
                    </div>
                </div>
            </div>
            <div class="tab-content">
                <div class="tab-left">
                    {{t('communityAdmin.Dynamic')}}
                </div>
                <div class="time">
                    <div class="time-text" @click="showFilter = !showFilter">{{ currentSortLabel }}</div>
                    <img src="@/assets/images/down-arrow.png" class="down-arrow" />
                </div>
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
            <div class="card" v-for="(item, index) in dynamicList" :key="index">
                <div class="card-header">
                    <div class="personal-info"  @click="goDownload(item)">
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
                            <div class="card-time">ID：{{ item.userName }}</div>
                            <div class="card-time">{{ item.relativeTime }}</div>
                        </div>
                    </div>
                    <div class="follow-info" @click="goDownload(item)">
                        <div class="follow-btn" @click="handleShowDialog">
                            <span class="follow-text">{{ t('homeView.message.follow') }}</span>
                        </div>
                        <div class="card-menu-icon" @click="handleShowDialog">
                            <img src="@/assets/images/card-menu.png" class="card-menu-img" />
                        </div>
                    </div>
                </div>
                <div class="card-mark">
                    <div class="mark-time">
                       <img src="@/assets/images/communityMark.png" class="communityMark" />
                       <div class="card-time">{{t('communityAdmin.chainlessCommunity')}}</div>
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
                        <img :src="item.thumbnailImages[0]" class="card-img-icon" />
                    </div>

                    <!-- 两张图片：左右平分 -->
                    <div v-else-if="item.thumbnailImages.length === 2" class="two-images">
                        <img :src="item.thumbnailImages[0]" class="two-img-item" />
                        <img :src="item.thumbnailImages[1]" class="two-img-item" />
                    </div>

                    <!-- 三张图片：左边一张大图，右边两张小图上下排列 -->
                    <div v-else-if="item.thumbnailImages.length === 3" class="three-images">
                        <div class="three-left">
                            <img :src="item.thumbnailImages[0]" class="three-left-img" />
                        </div>
                        <div class="three-right">
                            <img :src="item.thumbnailImages[1]" class="three-right-img" />
                            <img :src="item.thumbnailImages[2]" class="three-right-img" />
                        </div>
                    </div>

                    <!-- 四张及以上图片：2x2网格，第四张显示剩余数量 -->
                    <div v-else class="four-plus-images">
                        <div class="grid-row">
                            <img :src="item.thumbnailImages[0]" class="grid-img" />
                            <img :src="item.thumbnailImages[1]" class="grid-img" />
                        </div>
                        <div class="grid-row">
                            <img :src="item.thumbnailImages[2]" class="grid-img" />
                            <div v-if="item.thumbnailImages.length > 4" class="grid-img more-images-overlay">
                                <img :src="item.thumbnailImages[3]" class="grid-img-bg" />
                                <div class="overlay-content">
                                    <span class="more-count">+{{ item.thumbnailImages.length - 4 }}</span>
                                </div>
                            </div>
                            <img v-else :src="item.thumbnailImages[3]" class="grid-img" />
                        </div>
                    </div>
                </div>
                <div class="card-group" v-if="item.groupHeadUrl && item.groupName && item.groupCurrenPersonNum"
                    @click="handleShowToast(t('homeView.message.downAppTips'))">
                    <div class="group-info">
                        <div class="group-head">
                            <img :src="item.groupHeadUrl" class="group-avatar" />
                            <div class="group-name">
                                <span>{{ item.groupName && item.groupName.length > 10 ? item.groupName.slice(0, 10) +
                                    '...' : item.groupName }}</span>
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
                    <div class="forward menu-div" @click="handleShowDialog">
                        <img src="@/assets/images/forward-icon.png" class="menu-icon" />
                        <span class="menu-text">{{ item.forwardCount }}</span>
                    </div>
                    <div class="hot menu-div" @click="goToDetails(item)">
                        <img src="@/assets/images/hot-icon.png" class="menu-icon" />
                        <span class="menu-text">{{ item.browseCount }}</span>
                    </div>
                </div>
                <div class="line"></div>
            </div>
            
            <!-- 触底加载指示器 -->
            <div v-if="isLoadingMore" class="load-more-indicator">
                <div class="loading-spinner"></div>
                <span class="loading-text">{{ t('communityAdmin.loadingMore') }}</span>
            </div>
            <div v-else-if="!hasMore && dynamicList.length > 0" class="no-more-data">
                {{ t('communityAdmin.nodata') }}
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
        
        <!-- Toast 消息 -->
        <transition name="fade">
            <div v-if="toastVisible" class="toast-mask">
                <div class="toast-content">
                    {{ toastMessage }}
                </div>
            </div>
        </transition>
    </div>
</template>

<style scoped>
.box {
    width: 100%;
    height: 100%;
    overflow: auto;
    background: #F6F6F6;
}

.content {
    max-width: 768px;
    background: #FFF;
    margin: 0 auto;
}

.back {
    cursor: pointer;
    width: 95%;
    margin: 0 auto;
    height: 44px;
    /* padding-top: 44px; */
    display: flex;
    align-items: center;
}

.back-img {
    width: 14px;
    height: 14px;
    margin-right: 5px;
}
.back-title{    
    color: #000;
    font-family: "PingFang SC";
    font-size: 18px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    letter-spacing: 0.96px;
}
.header {
    width: 100px;
    height: 100px;
    margin-right: 20px;
}
.cid{
    color: #999;
    font-family: Roboto;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
}
.avatar {
    width: 100%;
    height: 100%;
    border-radius: 10px;
}

.people-info {
    display: flex;
    align-items: center;
    width: 95%;
    margin: 0 auto;
    padding-top: 15px;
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
    width: 18px;
    height: 18px;
    margin-right: 4px;
}

/* 卡片中的认证标识样式调整 */
.name-time .mark {
    padding: 1px 3px;
    border-radius: 20px;
}

.name-time .mark-img {
    width: 14px;
    height: 14px;
    margin-right: 3px;
}

.cid-name{
    color: #000;
    font-family: Roboto;
    font-size: 18px;
    font-style: normal;
    font-weight: 700;
    line-height: normal;
}
.sign {
    width: 95%;
    margin: 0 auto;
    margin-top: 20px;
}

.community-info {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 10px;
    gap: 40px;
}
.info{
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}
.number{
    color: #000;
    text-align: center;
    font-family: Roboto;
    font-size: 18px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
}
.number-text{
    color: #000;
font-family: Roboto;
font-size: 14px;
font-style: normal;
font-weight: 400;
line-height: normal;
}
.icon {
    width: 95%;
    display: flex;
    gap: 10px;
    margin: 0 auto;
    margin-top: 15px;
}

.social-icon {
    width: 24px;
    cursor: pointer;
    transition: transform 0.2s ease;
}

.social-icon:hover {
    transform: scale(1.1);
}

.my-community {
    width: 95%;
    margin: 0 auto;
    margin-top: 15px;
}

.my-community-title {

    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
}
.title{
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
}
.see-more{
    color: #838993;
font-family: "PingFang SC";
font-size: 16px;
font-style: normal;
font-weight: 400;
line-height: normal;
}
.right-img{
    width: 12px;
    height: 12px;
}
.community-list {
    width: 100%;
    margin: 0 auto;
    margin-top: 10px;
    margin-bottom: 10px;
    display: flex;
    justify-content: space-between;
    flex-wrap: nowrap;
    gap: 8px;
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    -ms-overflow-style: none;
}

.community-list::-webkit-scrollbar {
    display: none;
}

.community-item {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    flex: 0 0 auto;
    min-width: 80px;
    max-width: 80px;
    white-space: nowrap;
}

.community-icon {
    width: 60px;
    height: 100%;
    border-radius: 10px;
}

.community-name {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    margin-top: 5px;
    white-space: nowrap;

    text-overflow: ellipsis;
    width: 100%;
}

.tab-content {
    display: flex;
    width: 100%;
    margin: 0 auto;
    align-items: center;
    justify-content: space-between;
    padding: 10px;
    background: #F1F1F1;
}

.tab-left {
    color: #000;
    text-align: center;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: 21.154px;
}

.time {
    display: flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
}

.time-text {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
    line-height: 21.154px;
}

.down-arrow {
    width: 11px;
    height: 6px;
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
    gap: 25px;
}

.fileter-line {
    background-color: #6E6E6E;
    width: 9%;
    height: 4px;
    border-radius: 10px;
}

.filter-menu {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    padding: 15px 0;
    cursor: pointer;
    width: 85%;
    text-align: center;
}

.filter-menu.active {
    color: #3D8AF5;
    font-weight: bold;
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

/* Toast 样式 */
.toast-mask {
    position: fixed;
    left: 0;
    right: 0;
    top: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.01);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
}

.toast-content {
    background: rgba(0, 0, 0, 0.8);
    color: #fff;
    border-radius: 12px;
    padding: 18px 32px;
    font-size: 16px;
    font-family: "PingFang SC";
    font-weight: 500;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

/* 触底加载指示器样式 */
.load-more-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 20px;
    color: #666;
    font-size: 14px;
}

.loading-spinner {
    width: 16px;
    height: 16px;
    border: 2px solid #f3f3f3;
    border-top: 2px solid #007bff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

.no-more-data {
    text-align: center;
    padding: 20px;
    color: #999;
    font-size: 14px;
}

.fade-enter-active,
.fade-leave-active {
    transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
    opacity: 0;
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

/* Card 相关样式 - 与 homeView.vue 保持一致 */
.card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 95%;
    margin: 0 auto;
}

.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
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
.card-mark{
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 8px;
}
.mark-time{
    display: flex;
    align-items: center;
    margin-right: 2px;
}
.communityMark{
    width: 12px;
    height: 12px;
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
    width: 100%;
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

.more-text {
    color: #3D8AF5;
    cursor: pointer;
}

.text-link {
    color: #3D8AF5;
    text-decoration: underline;
    cursor: pointer;
    word-break: break-all;
    font-size: inherit;
    font-family: inherit;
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

.Newtopic {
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
    width: 100%;
    max-height: 400px;
    min-height: 400px;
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
}

.two-img-item {
    width: 50%;
    object-fit: cover;
}

.two-img-item:first-child {
    border-radius: 8px 0 0 8px;
}

.two-img-item:last-child {
    border-radius: 0 8px 8px 0;
}

/* 三张图片样式：左边一张大图，右边两张小图上下排列 */
.three-images {
    display: flex;
    gap: 2px;
    width: 100%;
    height: 400px;
}

.three-left {
    width: 50%;
}

.three-left-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 8px 0 0 8px;
}

.three-right {
    width: 50%;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.three-right-img {
    height: 50%;
    width: 100%;
    object-fit: cover;
}

.three-right-img:first-child {
    border-radius: 0 8px 0 0;
}

.three-right-img:last-child {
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
    height: 50%;
}

.grid-img {
    width: 50%;
    object-fit: cover;
}

.grid-row:first-child .grid-img:first-child {
    border-radius: 8px 0 0 0;
}

.grid-row:first-child .grid-img:last-child {
    border-radius: 0 8px 0 0;
}

.grid-row:last-child .grid-img:first-child {
    border-radius: 0 0 0 8px;
}

.grid-row:last-child .grid-img:last-child {
    border-radius: 0 0 8px 0;
}

.more-images-overlay {
    position: relative;
    width: 50%;
}

.grid-img-bg {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 0 0 8px 0;
}

.overlay-content {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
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

.card-group {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    background-color: #F1F1F1;
    width: 100%;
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
}

.group1, .group2 {
    width: 16px;
    height: 16px;
}

.card-menu {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    padding: 10px 0px;
}

.menu-div {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    padding: 5px;
}

.menu-icon {
    width: 24px;
    height: 24px;
}

.menu-text {
    font-size: 14px;
    color: #000;
    font-weight: 500;
}

.line {
    width: 105%;
    height: 10px;
    background-color: #F1F1F1;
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
</style>