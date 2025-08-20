<script setup>
import { ref, onMounted, nextTick ,computed} from 'vue'
import { getUserShareInfo, getCommunityInfo, getCommentList, getLikeUserList } from '@/api/home'
import { Swiper, SwiperSlide } from 'swiper/vue'
import 'swiper/css'
import 'swiper/css/pagination'
import { Pagination } from 'swiper/modules'
import AppDialog from '@/components/AppDialog.vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'


const { t } = useI18n()
const router = useRouter()

// minimal timing logger (fix pageStartMs undefined)
const pageStartMs = ref(0)
function logStep(message) {
  try {
    const base = pageStartMs.value || performance.now()
    const delta = (performance.now() - base).toFixed(1)
    console.log(`[shareToUser][+${delta}ms] ${message}`)
  } catch {
    // no-op
  }
}

// OSS 加速域名替换
const OSS_WEB_URL = 'https://oss-ga.simitalk.top'
function replaceOssHost(url) {
  try {
    const u = new URL(url)
    return `${OSS_WEB_URL}${u.pathname}${u.search}${u.hash}`
  } catch (e) {
    return url
  }
}

// 获取当前日期
const currentDate = computed(() => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
})

// const originalWebSite = url.split('/n')[0]
//     const newUrl = url.replace(originalWebSite,OSS_WEB_URL)
//     OSS_WEB_URL = 'https://oss-ga.simitalk.top'


// 存储解析出的id值
const urlId = ref('')
const currentUrl = ref('')
const shareInfo = ref(null)
const loading = ref(false)
const communityDetail = ref(null) // 存储帖子详情数据
const comments = ref([]) // 评论列表
const likeUsers = ref([]) // 点赞用户列表
const activeTab = ref('comment') // 默认展示评论
const imageUrl = ref('') // 存储图片的contentUrl
const videoUrl = ref('') // 存储视频的contentUrl
const fileName = ref('') // 存储文件名
const fileSize = ref('') // 存储文件大小
const shareText = ref('') // 存储分享文本
const userNick = ref('') // 存储用户昵称
const userHeadUrl = ref('') // 存储用户头像URL
const showImagePreview = ref(false) // 图片预览开关
const previewImageUrl = ref('') // 图片预览地址
const videoRef = ref(null) // 视频引用
const videoPoster = ref('') // 视频封面
const isPlaying = ref(false) // 是否正在播放
const isLoading = ref(false) // 下载/唤起加载状态


// 页面加载时解析URL
onMounted(() => {
  pageStartMs.value = performance.now()
  logStep('mounted')
  // 预连接 OSS 加速域，降低握手延迟
  try {
    const link = document.createElement('link')
    link.rel = 'preconnect'
    link.href = OSS_WEB_URL
    link.crossOrigin = 'anonymous'
    document.head.appendChild(link)
  } catch {}
  // 添加调试信息
  console.log('页面加载完成，开始检查Safari智能横幅')
  
  // 检查meta标签
  const metaTag = document.querySelector('meta[name="apple-itunes-app"]')
  if (metaTag) {
    console.log('找到apple-itunes-app meta标签:', metaTag.outerHTML)
    console.log('meta标签内容:', metaTag.content)
  } else {
    console.log('未找到apple-itunes-app meta标签')
  }
  
  // 检查设备类型
  const device = detectDevice()
  console.log('当前设备类型:', device)
  
  parseUrlId()
  // 移除自动触发系统弹窗，改为在数据加载完成后触发
})
// 解析URL参数获取id值
function parseUrlId() {
  try {
    // 获取完整的URL
    const fullUrl = window.location.href
    currentUrl.value = fullUrl
    console.log('完整URL:', fullUrl)
    
    // 处理hash路由中的参数
    let id = null
    
    // 方法1: 尝试从hash中解析参数
    if (fullUrl.includes('#')) {
      const hashPart = fullUrl.split('#')[1]
      console.log('Hash部分:', hashPart)
      
      if (hashPart.includes('?')) {
        const params = new URLSearchParams(hashPart.split('?')[1])
        id = params.get('id')
        console.log('从hash中获取到的ID:', id)
      }
    }
    
    // 方法2: 如果hash中没有，尝试从search中获取
    if (!id) {
      const urlParams = new URLSearchParams(window.location.search)
      id = urlParams.get('id')
      console.log('从search中获取到的ID:', id)
    }
    
    // 方法3: 使用正则表达式直接匹配
    if (!id) {
      const match = fullUrl.match(/[?&]id=([^&#]*)/)
      if (match) {
        id = match[1]
        console.log('通过正则匹配到的ID:', id)
      }
    }
    
    if (id) {
      urlId.value = id
      console.log('最终获取到的ID值:', id)
      // 获取到ID后，调用getUserShareInfo函数
      fetchShareInfo(id)
    } else {
      console.log('URL中没有找到id参数')
      console.log('尝试分析URL结构...')
      console.log('location.href:', window.location.href)
      console.log('location.hash:', window.location.hash)
      console.log('location.search:', window.location.search)
      // 即使没有找到ID，也触发系统弹窗
      setTimeout(() => {
        autoLaunchApp()
      }, 1000)
    }
  } catch (error) {
    console.error('解析URL时出错:', error)
    // 即使解析出错，也触发系统弹窗
    setTimeout(() => {
      autoLaunchApp()
    }, 1000)
  }
}

// 调用getUserShareInfo函数获取分享信息
async function fetchShareInfo(shareId) {
  try {
    loading.value = true
    const response = await getUserShareInfo(shareId)
    console.log('获取到的分享信息:', response)
    console.log('完整的response数据结构:', JSON.stringify(response, null, 2))

    if (response.data?.content) {
      shareInfo.value = response.data.content
      console.log('shareInfo.value:', shareInfo.value)

      // 提取contentType和contentUrl
      const contentType = response.data?.content?.contentType
      const contentUrl = response.data?.content?.contentUrl

      console.log('内容类型:', contentType)
      console.log('内容链接:', contentUrl)
      console.log('contentUrl的类型:', typeof contentUrl)
      console.log('contentUrl是否为空:', !contentUrl)

      // 无论contentType是什么，都存储通用信息
      const contentData = response.data?.content
      if (contentData) {
        shareText.value = contentData.sareText || ''
        userNick.value = contentData.userNick || ''
        userHeadUrl.value = contentData.userHeadUrl || ''
        console.log('存储分享文本:', shareText.value)
        console.log('存储用户昵称:', userNick.value)
        console.log('存储用户头像URL:', userHeadUrl.value)
      }

      // 可以根据contentType做不同的处理
      if (contentType) {
        console.log('分享内容类型为:', contentType)

        // 当contentType为none时，跳转到downView页面
        if (contentType === 'none') {
          console.log('contentType为none，直接进入downView页面')
          router.replace({ path: '/download', query: { ct: 'none' } })
          return
        }

        // 当contentType为community时，解析contentUrl中的id并获取帖子详情
        if (contentType === 'community' && contentUrl) {
          console.log('准备调用fetchCommunityDetail，contentUrl:', contentUrl)
          await fetchCommunityDetail(contentUrl)
          
          // 提取communityId并更新meta标签
          const communityId = extractCommunityId(contentUrl)
          if (communityId) {
            updateMetaTag(communityId)
            // 数据加载完成后，触发系统弹窗
            setTimeout(() => {
              autoLaunchApp()
            }, 1000) // 延迟1秒，确保meta标签更新完成
          }
        } else if (contentType === 'community' && !contentUrl) {
          console.log('contentType为community但contentUrl为空或未定义')
          // 即使没有contentUrl，也触发系统弹窗
          setTimeout(() => {
            autoLaunchApp()
          }, 1000)
        }

        // 当contentType为image时，存储contentUrl
        if (contentType === 'image' && contentUrl) {
          const replaced = replaceOssHost(contentUrl)
          const replacedFlag = replaced !== contentUrl
          console.log(`[oss] image replace=${replacedFlag} url=${replaced}`)
          // imageFetchStartMs.value = performance.now() // This line was removed from the new_code, so it's removed here.
          // 强制使用新地址重新发起请求：先清空再赋值
          imageUrl.value = ''
          await nextTick()
          imageUrl.value = replaced
          // 轻量预取，确保请求已发起
          prefetchImage(replaced)
          // 数据加载完成后，触发系统弹窗
          setTimeout(() => {
            autoLaunchApp()
          }, 1000)
        }

        // 当contentType为video时，存储contentUrl
        if (contentType === 'video' && contentUrl) {
          const replaced = replaceOssHost(contentUrl)
          const replacedFlag = replaced !== contentUrl
          console.log(`[oss] video replace=${replacedFlag} url=${replaced}`)
          // videoFetchStartMs.value = performance.now() // This line was removed from the new_code, so it's removed here.
          // 强制使用新地址重新发起请求：先清空再赋值
          videoUrl.value = ''
          await nextTick()
          videoUrl.value = replaced
          // 轻量预取
          prefetchVideoMetadata(replaced)
          // 数据加载完成后，触发系统弹窗
          setTimeout(() => {
            autoLaunchApp()
          }, 1000)
        }

        // 当contentType为file时，提取fileName和fileSize
        if (contentType === 'file') {
          const fileData = response.data?.content
          if (fileData) {
            fileName.value = fileData.fileName || '未知文件'
            // 将字节转换为人类可读
            const originalFileSize = fileData.fileSize
            fileSize.value = convertBytesToHuman(originalFileSize)
            // 替换文件直链域名
            if (fileData.contentUrl) {
              shareInfo.value.contentUrl = replaceOssHost(fileData.contentUrl)
            }
            console.log('原始文件大小(bytes):', originalFileSize)
            console.log('转换后的文件大小:', fileSize.value)
            // 数据加载完成后，触发系统弹窗
            setTimeout(() => {
              autoLaunchApp()
            }, 1000)
          }
        }
      } else {
        // 当contentType为none时，跳转到downView页面
        console.log('contentType为none或未定义，直接进入downView页面')
        router.replace({ path: '/download', query: { ct: 'none' } })
        // 跳转前也触发系统弹窗（可按需保留/移除）
        setTimeout(() => {
          autoLaunchApp()
        }, 1000)
      }

      if (contentUrl) {
        console.log('分享内容链接为:', contentUrl)
      }
    } else {
      console.log('未获取到分享信息数据')
      console.log('response.data:', response.data)
      console.log('response.data.content:', response.data?.content)
      // 即使没有获取到分享信息，也触发系统弹窗
      setTimeout(() => {
        autoLaunchApp()
      }, 1000)
    }
  } catch (error) {
    console.error('获取分享信息失败:', error)
    // 即使出错，也触发系统弹窗
    setTimeout(() => {
      autoLaunchApp()
    }, 1000)
  } finally {
    loading.value = false
  }
}

// 解析contentUrl中的id并获取帖子详情
async function fetchCommunityDetail(contentUrl) {
  try {
    console.log('开始解析contentUrl:', contentUrl)

    // 解析contentUrl中的id
    let articleId = null

    // 尝试从URL中提取id参数
    if (contentUrl.includes('id=')) {
      console.log('URL包含id参数，开始解析...')
      const match = contentUrl.match(/[?&]id=([^&#]*)/)
      if (match) {
        articleId = match[1]
        console.log('从contentUrl中解析到的文章ID:', articleId)
      } else {
        console.log('正则匹配失败，尝试其他方法...')
      }
    }

    // 如果URL中没有id参数，尝试从路径中提取
    if (!articleId && contentUrl.includes('/details/')) {
      console.log('尝试从路径中提取ID...')
      const match = contentUrl.match(/\/details\/([^\/\?#]+)/)
      if (match) {
        articleId = match[1]
        console.log('从contentUrl路径中解析到的文章ID:', articleId)
      }
    }

    // 如果还是没找到，尝试使用URLSearchParams
    if (!articleId) {
      console.log('尝试使用URLSearchParams解析...')
      try {
        const url = new URL(contentUrl)
        articleId = url.searchParams.get('id')
        if (articleId) {
          console.log('使用URLSearchParams解析到的文章ID:', articleId)
        }
      } catch (urlError) {
        console.log('URLSearchParams解析失败:', urlError)
      }
    }

    if (articleId) {
      console.log('最终获取到的文章ID:', articleId)
      // 调用getCommunityInfo获取帖子详情
      const response = await getCommunityInfo(articleId)
      console.log('获取到的帖子详情:', response)

      if (response.data?.content?.data) {
        const item = response.data.content.data
        // 使用与detailsView.vue相同的key结构存储帖子详情
        communityDetail.value = {
          userHeadUrl: item.userHeadUrl,
          userNick: item.userNick,
          relativeTime: item.relativeTime,
          content: item.content,
          topics: item.topics,
          images: Array.isArray(item.images)
            ? item.images.map((u) => replaceOssHost(u))
            : [item.images].filter(Boolean).map((u) => replaceOssHost(u)),
          likeCount: item.likeCount,
          commentCount: item.commentCount,
          forwardCount: item.forwardCount,
          browseCount: item.browseCount,
          articleId: item.articleId,
          userName: item.userName,
        }
        console.log('帖子详情数据:', communityDetail.value)
        // 社区图片：清空再赋值强制请求，并预取
        await forceReloadCommunityImages()

        // 获取到帖子详情后，自动获取评论和点赞信息
        await getComments()
        await getLikeUsers()
      } else {
        console.log('未获取到帖子详情数据')
      }
    } else {
      console.log('无法从contentUrl中解析到文章ID')
      console.log('contentUrl内容:', contentUrl)
      console.log('尝试手动解析...')

      // 手动解析的最后尝试
      const urlParts = contentUrl.split('?')
      if (urlParts.length > 1) {
        const queryString = urlParts[1]
        console.log('查询字符串:', queryString)

        const params = queryString.split('&')
        for (const param of params) {
          const [key, value] = param.split('=')
          if (key === 'id') {
            articleId = value
            console.log('手动解析到的文章ID:', articleId)
            break
          }
        }
      }

      if (articleId) {
        console.log('手动解析成功，开始获取帖子详情...')
        const response = await getCommunityInfo(articleId)
        console.log('获取到的帖子详情:', response)

        if (response.data?.content?.data) {
          const item = response.data.content.data
          // 使用与detailsView.vue相同的key结构存储帖子详情
          communityDetail.value = {
            userHeadUrl: item.userHeadUrl,
            userNick: item.userNick,
            relativeTime: item.relativeTime,
            content: item.content,
            topics: item.topics,
            images: Array.isArray(item.images)
              ? item.images.map((u) => replaceOssHost(u))
              : [item.images].filter(Boolean).map((u) => replaceOssHost(u)),
            likeCount: item.likeCount,
            commentCount: item.commentCount,
            forwardCount: item.forwardCount,
            browseCount: item.browseCount,
            articleId: item.articleId,
            userName: item.userName,
          }
          console.log('帖子详情数据:', communityDetail.value)
          // 社区图片：清空再赋值强制请求，并预取
          await forceReloadCommunityImages()
        }
      }
    }
  } catch (error) {
    console.error('获取帖子详情失败:', error)
  }
}

// 获取评论列表
const getComments = async () => {
  if (!communityDetail.value?.articleId) return;
  try {
    const response = await getCommentList(communityDetail.value.articleId);
    const list = response.data?.content?.data?.list || [];
    comments.value = list.map((item) => ({
      userNick: item.userNick,
      userHeadUrl: item.userHeadUrl,
      content: item.content,
      likeCount: item.likeCount,
      createTime: formatTime(item.createTime),
    }));
  } catch (e) {
    console.error("获取评论失败", e);
    comments.value = [];
  }
};

// 获取点赞用户列表
const getLikeUsers = async () => {
  if (!communityDetail.value?.articleId) return;
  try {
    const response = await getLikeUserList(communityDetail.value.articleId);
    const list = response.data?.content?.data?.list || [];
    likeUsers.value = list.map((item) => ({
      userHeaderUrl: item.userHeaderUrl,
      likeTime: item.likeTime,
      userNick: item.userNick,
    }));
  } catch (e) {
    console.error("获取点赞用户失败", e);
    likeUsers.value = [];
  }
};

// 时间戳格式化函数
function formatTime(ts) {
  if (!ts) return "";
  const date = new Date(ts);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${h}:${min}`;
}

// 文件大小转换函数：bytes转MB/KB
function convertBytesToHuman(byteSize) {
  if (!byteSize || isNaN(byteSize)) return '未知大小';

  const mb = byteSize / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(2)} MB`;
  }
  const kb = byteSize / 1024;
  return `${kb.toFixed(2)} KB`;
}

// 文件下载函数
function downloadFile() {
  if (!shareInfo.value?.contentUrl || !fileName.value) {
    console.log('文件下载信息不完整')
    console.log('contentUrl:', shareInfo.value?.contentUrl)
    console.log('fileName:', fileName.value)
    return
  }

  try {
    console.log('准备下载文件，文件名:', fileName.value)
    console.log('下载地址:', shareInfo.value.contentUrl)
    handleShowToast(t('shareToUser.downTips'))

    // 使用fetch下载文件，解决跨域文件名问题
    fetch(shareInfo.value.contentUrl)
      .then(response => {
        if (!response.ok) {
          throw new Error('网络响应错误')
        }
        return response.blob()
      })
      .then(blob => {
        // 创建blob URL
        const url = window.URL.createObjectURL(blob)

        // 创建下载链接
        const link = document.createElement('a')
        link.href = url
        link.download = fileName.value // 设置下载后的文件名
        link.style.display = 'none'

        // 添加到DOM中并触发点击
        document.body.appendChild(link)
        link.click()

        // 清理DOM和blob URL
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)

        console.log('文件下载成功:', fileName.value)
      })
      .catch(error => {
        console.error('文件下载失败:', error)
        // 如果fetch失败，回退到原来的方法
        console.log('尝试使用原始下载方法...')
        const link = document.createElement('a')
        link.href = shareInfo.value.contentUrl
        link.download = fileName.value
        link.target = '_blank'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      })

  } catch (error) {
    console.error('文件下载失败:', error)
  }
}

//获取点赞信息
// 根据contentType获取分享文本
function getShareText() {
  if (!shareInfo.value) {
    return ''
  }

  const contentType = shareInfo.value.contentType
  switch (contentType) {
    case 'image':
      return '给你分享了一个图片'
    case 'file':
      return '给你分享了一个文件'
    case 'video':
      return '给你分享了一个视频'
    case 'community':
      return '给你分享了一个文章'
    default:
      return ''
  }
}

// 添加缺失的函数
function handleShowToast(message) {
  try {
    const id = 'global-simple-toast'
    let toast = document.getElementById(id)
    if (!toast) {
      toast = document.createElement('div')
      toast.id = id
      toast.style.position = 'fixed'
      toast.style.left = '50%'
      toast.style.bottom = '80px'
      toast.style.transform = 'translateX(-50%)'
      toast.style.background = 'rgba(0,0,0,0.8)'
      toast.style.color = '#fff'
      toast.style.fontSize = '14px'
      toast.style.padding = '10px 14px'
      toast.style.borderRadius = '8px'
      toast.style.zIndex = '99999'
      toast.style.maxWidth = '80vw'
      toast.style.textAlign = 'center'
      toast.style.wordBreak = 'break-word'
      document.body.appendChild(toast)
    }
    toast.textContent = message || ''
    toast.style.display = 'block'
    clearTimeout((toast).hideTimer)
    ;(toast).hideTimer = setTimeout(() => {
      toast && (toast.style.display = 'none')
    }, 2000)
  } catch (e) {
    console.log('Toast:', message)
  }
}

function openPreview(url) {
  if (!url) return
  previewImageUrl.value = url
  showImagePreview.value = true
}

function closePreview() {
  showImagePreview.value = false
  previewImageUrl.value = ''
}

// 视频事件处理
function onVideoLoadedMetadata() {
  console.log('视频元数据加载完成')
  try {
    if (videoRef.value) {
      // 移动端Safari有时需要先设置到一个很小的时间点再触发seeked
      videoRef.value.currentTime = 0.1
    }
  } catch (e) {
    console.warn('设置currentTime失败:', e)
  }
}

function onVideoCanPlay() {
  console.log('视频可以播放')
  if (!videoPoster.value) {
    // 若还没有封面，尝试捕获
    captureFirstFrame()
  }
}

function onVideoPlay() {
  isPlaying.value = true
  console.log('视频开始播放')
}

function onVideoPause() {
  isPlaying.value = false
  console.log('视频暂停')
}

function onVideoSeeked() {
  // seeked后再抓取，成功率更高
  if (!videoPoster.value) {
    captureFirstFrame()
  }
}

function captureFirstFrame() {
  if (!videoRef.value) return
  try {
    const v = videoRef.value
    const width = v.videoWidth || 0
    const height = v.videoHeight || 0
    if (!width || !height) return
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(v, 0, 0, width, height)
    const dataUrl = canvas.toDataURL('image/jpeg')
    if (dataUrl && dataUrl.startsWith('data:image')) {
      videoPoster.value = dataUrl
      console.log('生成视频封面成功')
    }
  } catch (error) {
    // 跨域或其他原因会失败，安全降级，不中断
    console.warn('生成视频封面失败(可能是CORS限制):', error)
  }
}

function playVideo() {
  if (videoRef.value) {
    videoRef.value.play()
  }
}


// 返回上一页
function goBack() {
  if (window.history.length > 1) {
    window.history.back()
  } else {
    window.location.replace(window.location.origin)
  }
}

const showDialog = ref(false)

function handleShowDialog() {
  console.log('handleShowDialog called, current showDialog:', showDialog.value)
  showDialog.value = true
  console.log('showDialog set to true:', showDialog.value)
}

// 提取communityId的函数
const extractCommunityId = (contentUrl) => {
  try {
    // 尝试从URL中提取id参数
    if (contentUrl.includes('id=')) {
      const match = contentUrl.match(/[?&]id=([^&#]*)/)
      if (match) {
        return match[1]
      }
    }
    
    // 如果URL中没有id参数，尝试从路径中提取
    if (contentUrl.includes('/details/')) {
      const match = contentUrl.match(/\/details\/([^\/\?#]+)/)
      if (match) {
        return match[1]
      }
    }
    
    // 如果还是没找到，尝试使用URLSearchParams
    try {
      const url = new URL(contentUrl)
      const id = url.searchParams.get('id')
      if (id) {
        return id
      }
    } catch (urlError) {
      console.log('URLSearchParams解析失败:', urlError)
    }
    
    // 手动解析的最后尝试
    const urlParts = contentUrl.split('?')
    if (urlParts.length > 1) {
      const queryString = urlParts[1]
      const params = queryString.split('&')
      for (const param of params) {
        const [key, value] = param.split('=')
        if (key === 'id') {
          return value
        }
      }
    }
    
    return null
  } catch (error) {
    console.error('提取communityId失败:', error)
    return null
  }
}

// 更新meta标签的函数
const updateMetaTag = (communityId) => {
  try {
    // 查找现有的apple-itunes-app meta标签
    let metaTag = document.querySelector('meta[name="apple-itunes-app"]')
    
    if (!metaTag) {
      // 如果不存在，创建一个新的
      metaTag = document.createElement('meta')
      metaTag.name = 'apple-itunes-app'
      document.head.appendChild(metaTag)
    }
    
    // 更新content属性，包含communityId参数
    metaTag.content = `app-id=6739809806, app-argument=simi://community?communityId=${communityId}`
    
    // 存储当前的communityId
    currentCommunityId.value = communityId
    
    console.log('已更新meta标签，communityId:', communityId)
  } catch (error) {
    console.error('更新meta标签失败:', error)
  }
}

// 自动唤起App（使用系统级弹窗）
const autoLaunchApp = () => {
  const device = detectDevice();
  const isMobile = device === 'ios' || device === 'android';
  
  if (isMobile) {
    // 移动端设备，直接尝试唤起App，让系统处理确认弹窗
    handleDownload();
  }
}

// 定义应用 URL Scheme（需替换为实际值）
const APP_SCHEME_ANDROID = "simi://open"
const APP_SCHEME_IOS = "simi://open"

// 存储当前的communityId
const currentCommunityId = ref('')

// 定义下载链接
const DOWNLOAD_IOS = 'https://simitalk.top/downLoad'
const DOWNLOAD_ANDROID = 'https://idpdeuxb29fz.objectstorage.ap-tokyo-1.oci.customer-oci.com/n/idpdeuxb29fz/b/bucket-im/o/package/simitalk_release.apk'

// 设备类型检测
const detectDevice = () => {
  const ua = navigator.userAgent.toLowerCase()
  if (/iphone|ipad|ipod/.test(ua)) return 'ios'
  if (/android/.test(ua)) return 'android'
  return 'other'
}

// 应用打开判断逻辑
const handleDownload = () => {
  if (isLoading.value) return;
  isLoading.value = true;

  const device = detectDevice();
  const isMobile = device === 'ios' || device === 'android';

  if (!isMobile) {
    window.location.href = DOWNLOAD_IOS;
    isLoading.value = false;
    return;
  }

  if (device === 'ios') {
    // iOS设备：使用系统级弹窗方式
    let scheme;
    if (shareInfo.value?.contentType === 'community' && currentCommunityId.value) {
      // 如果是社区文章，使用包含communityId的URL
      scheme = `simi://community?communityId=${currentCommunityId.value}`;
    } else {
      // 其他情况使用默认的URL Scheme
      scheme = APP_SCHEME_IOS;
    }
    
    // 使用系统级弹窗方式
    window.location.href = scheme;
    
    // 设置超时重置
    setTimeout(() => {
      isLoading.value = false;
    }, 2000);
    
    return;
  }

  // Android设备：使用原来的逻辑
  let scheme;
  if (shareInfo.value?.contentType === 'community' && currentCommunityId.value) {
    // 如果是社区文章，使用包含communityId的URL
    scheme = `simi://community?communityId=${currentCommunityId.value}`;
  } else {
    // 其他情况使用默认的URL Scheme
    scheme = APP_SCHEME_ANDROID;
  }
  
  let timer;

  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      isLoading.value = false;
    }
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.location.href = scheme;

  // 添加超时重置，确保isLoading状态能正确重置
  timer = setTimeout(() => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    isLoading.value = false;
    if (device === 'ios') {
      // window.location.href = DOWNLOAD_IOS;
    } else if (device === 'android') {
      // window.location.href = DOWNLOAD_ANDROID;
    }
  }, 2000);
};

// 轻量级预取（可选）
function prefetchImage(url) {
  try { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = url } catch {}
}
function prefetchVideoMetadata(url) {
  try {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.src = url
    // 触发浏览器建连即可，不插入 DOM
  } catch {}
}

// 强制使用替换后的社区图片重新发起请求并预取
async function forceReloadCommunityImages() {
  try {
    const imgs = Array.isArray(communityDetail.value?.images) ? communityDetail.value.images : []
    // 清空再赋值，强制用新域名发起请求
    communityDetail.value.images = []
    await nextTick()
    communityDetail.value.images = imgs
    imgs.forEach((u) => prefetchImage(u))
    console.log(`[oss] community images requested count=${imgs.length}`)
  } catch {}
}

</script>

<template>
    <div class="box">
        <div class="header">
            <div class="title">
              {{t('shareToUser.title')}}
            </div>
            <!-- <img src="@/assets/images/share-back.png" class="back-icon" @click="goBack"> -->
        </div>
        <div class="down-tips">
            <div class="down-top">
                <div class="app-info">
                    <img src="@/assets/images/down-tips.png" class="down-tips-icon">
                    SimiTalk
                </div>
        <div class="down-btn" @click="handleDownload">
          <!-- <template v-if="isLoading">
            正在加载...
          </template> -->
          {{t('shareToUser.download')}}
          <!-- <template v-else>
            下载
          </template> -->
                </div>
            </div>
            <div class="down-doc">
        {{ shareText || '我在用 Simitalk 聊天，等你上线一起聊～' }}
            </div>
        </div>
        <div class="line">
        </div>
        <div class="content">
      <!-- 整体骨架屏 -->
      <template v-if="loading">
        <div class="skeleton-share-info">
          <div class="skeleton-name-avatar">
            <div class="skeleton-avatar-small"></div>
            <div class="skeleton-name"></div>
          </div>
          <div class="skeleton-share-text"></div>
        </div>
        <div class="skeleton-card" v-for="n in 2" :key="n">
          <div class="skeleton-header"></div>
          <div class="skeleton-text"></div>
          <div class="skeleton-img"></div>
          <div class="skeleton-footer"></div>
        </div>
      </template>
      <template v-else>
            <div class="share-info">
                <div class="name-avatar">
                    <div class="avatar">
              <img v-lazy="userHeadUrl" class="avatar" />
                    </div>
                    <div class="name">
              {{ userNick }}
                    </div>
                </div>
                <div class="share-text">
            {{ getShareText() }}
                </div>
            </div>
        <div class="share-file" v-if="shareInfo && shareInfo.contentType === 'file'" @click="downloadFile">
                <div class="share-left">
                   
            <div class="file-name">{{ fileName }}</div>
            <div class="file-size">{{ fileSize }}</div>
                   
                </div>
                <div class="share-right">
                    <div class="file-icon">
                        <img src="@/assets/images/file-icon.png" class="file-icon" />
                    </div>
                    <div class="file-time">
                        <span>{{ currentDate }}</span>
                    </div>
          </div>
        </div>
        <div class="share-img" v-if="shareInfo && shareInfo.contentType === 'image'">
          <img :src="imageUrl" class="share-img-icon" alt="分享的图片" referrerpolicy="no-referrer" crossorigin="anonymous" @click="openPreview(imageUrl)" />
        </div>
        <transition name="fade">
          <div v-if="showImagePreview" class="preview-mask" @click.self="closePreview">
            <img :src="previewImageUrl" class="preview-img" @click.stop />
            <button class="preview-close" @click="closePreview">×</button>
          </div>
        </transition>
        <div class="share-video" v-if="shareInfo && shareInfo.contentType === 'video'">
          <div class="video-wrapper">
            <video ref="videoRef" :src="videoUrl" :poster="videoPoster" crossOrigin="anonymous" class="video-el"
              controls preload="metadata" muted playsinline webkit-playsinline @loadedmetadata="onVideoLoadedMetadata"
              @loadeddata="onVideoCanPlay" @canplay="onVideoCanPlay" @play="onVideoPlay" @pause="onVideoPause"
              @seeked="onVideoSeeked">
              您的浏览器不支持视频播放
            </video>
            <!-- 播放按钮遮罩 -->
            <!-- <div v-if="!isPlaying && videoPoster" class="video-overlay" @click="playVideo">
             <div class="play-button">
              <div class="play-icon">▶</div>
                </div>
            </div> -->
          </div>
        </div>
        <!-- 当contentType为community但communityDetail还在加载中时显示加载提示 -->
        <!-- <div v-if="shareInfo && shareInfo.contentType === 'community' && !communityDetail && loading" class="loading-tip">
        正在加载帖子详情...
      </div>  -->
        <div class="share-article" v-if="shareInfo && shareInfo.contentType === 'community' && communityDetail">
          <div class="card-header">
            <div class="personal-info" @click="handleShowToast(t('homeView.message.downAppTips'))">
              <img v-lazy="communityDetail.userHeadUrl" class="avatar-img" />
              <div class="name-time">
                <span class="name">{{ communityDetail.userNick }}</span>
                <span class="card-time">ID:{{ communityDetail.userName }}</span>
              </div>
            </div>
            <div class="follow-info" @click="handleShowDialog">
              <!-- <div class="follow-btn">
              <span class="follow-text">关注</span>
            </div> -->
              <div class="card-menu-icon">
                <img src="@/assets/images/card-menu.png" class="card-menu-img" />
            </div>
                </div>
          </div>
          <div class="card-text">
            <div class="card-text-content">{{ communityDetail.content }}</div>
            <!-- <br> -->
            <div class="card-text-topic" v-for="(topic, idx) in communityDetail.topics" :key="idx">
              #{{ topic }}
            </div>
          </div>
          <div class="card-img" v-if="communityDetail.images && communityDetail.images.length">
            <Swiper :slides-per-view="1" :loop="communityDetail.images.length > 1" :modules="[Pagination]"
              :pagination="{ clickable: true }" class="card-swiper">
              <SwiperSlide v-for="(img, imgIndex) in communityDetail.images" :key="imgIndex">
                <img :src="img" class="card-img-icon" />
              </SwiperSlide>
            </Swiper>
          </div>
          <div class="card-menu">
            <div class="like menu-div">
              <img src="../assets/images/nolike-icon.png" class="menu-icon" />
              <span class="menu-text">{{ communityDetail.likeCount }}</span>
            </div>
            <div class="comment menu-div">
              <img src="../assets/images/comment-icon.png" class="menu-icon" />
              <span class="menu-text">{{ communityDetail.commentCount }}</span>
            </div>
            <div class="forward menu-div" @click.stop="handleShowDialog">
              <img src="../assets/images/forward-icon.png" class="menu-icon" />
              <span class="menu-text">{{ communityDetail.forwardCount }}</span>
            </div>
            <div class="hot menu-div">
              <img src="../assets/images/hot-icon.png" class="menu-icon" />
              <span class="menu-text">{{ communityDetail.browseCount }}</span>
            </div>
          </div>
          <div class="line2"></div>
          <!-- 评论/点赞Tab切换 -->
          <div class="comments-likes">
            <div class="comment-Details" @click="activeTab = 'comment'">
              <span class="comment-text" :class="{ underline: activeTab === 'comment' }">
                {{t('detailsView.comment')}}
              </span>
            </div>
            <div class="like-Details" @click="activeTab = 'like'">
              <span class="like-text" :class="{ underline: activeTab === 'like' }">
                {{t('detailsView.like')}}
              </span>
            </div>
          </div>
          <!-- 评论内容 -->
          <div class="more-comments" v-if="activeTab === 'comment' && comments.length">
            <div v-for="(comment, idx) in comments" :key="idx" class="comment-item">
              <div class="people-info">
                <div class="comment-avatar">
                  <img :src="comment.userHeadUrl" class="comment-avatar-img" />
                </div>
                <div class="comment-name-time">
                  <div class="comment-name">
                    <span>{{ comment.userNick }}</span>
                  </div>
                  <div class="comment-time">
                    <span>{{ comment.createTime }}</span>
                  </div>
                </div>
              </div>
              <div class="comment-content">
                {{ comment.content }}
              </div>
              <div class="comment-like-icon">
                <img src="../assets/images/comment-like.png" class="comment-like" />
                <p class="like-num">{{ comment.likeCount }}</p>
              </div>
              <div class="comment-line"></div>
            </div>
          </div>
          <!-- 点赞内容 -->
          <div class="more-like" v-if="activeTab === 'like'">
            <div v-if="likeUsers.length === 0" style="color: #999; padding: 16px 0"></div>
            <div class="likepeople-info" v-for="(user, idx) in likeUsers" :key="idx">
              <div class="avatar">
                <img :src="user.userHeaderUrl" class="like-avatar" />
              </div>
              <div class="like-name-time">
                <div class="like-name">
                  <span>{{ user.userNick }}</span>
                </div>
                <div class="like-time">
                  <span>{{ user.likeTime }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </template>
            <div class="two-btn">
          <div class="go-app" @click="handleDownload">
                    {{t('shareToUser.goToApp')}}
            </div>
        </div>

    </div>
    <AppDialog v-model="showDialog" :title="t('AppDialog.title')" :desc="t('AppDialog.desc')"
      :btnText="t('AppDialog.btnText')" />
    </div>
</template>

<style scoped>
.box {
    width: 100%;
    height: 100vh;
    overflow: auto;
    max-width: 768px;
    margin: 0 auto;
    background: #F8F8F8;
}

.header {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #000;
    position: relative;
    padding: 14px 0px;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  width: 100%;
  height: 50px;
}

.back-icon {
    width: 22px;
    height: 22px;
    position: absolute;
    top: translateY(-50%);
    left: 10px;
}

.title {
    color: #EDEDED;
    font-family: "PingFang SC";
    font-size: 18.75px;
    font-style: normal;
    font-weight: 500;
    line-height: 34.943px;


    /* 186.364% */
}

.down-tips {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px 0px;
  background: #FFF;
  margin-top: 50px;
}

.line {
    width: 100%;
    height: 10px;
    background-color: #F8F8F8;
}

.down-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 95%;

  color: #3D8AF5;
font-family: "PingFang SC";
font-size: 16px;
font-style: normal;
font-weight: 600;
  line-height: 150%;
  /* 24px */
}

.app-info {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;

}

.down-tips-icon {
  width: 30px;
  height: 30px;
}

.down-btn {
    color: #FFF;
    font-family: "PingFang SC";
    font-size: 14px;
    font-style: normal;
    font-weight: 500;
  line-height: 150%;
  /* 21px */

    border-radius: 24px;
    background: #3D8AF5;
    padding: 5px 20px;
}

.down-doc {
  width: 95%;
    margin-top: 8px;

    color: #000;
font-family: "PingFang SC";
font-size: 14px;
font-style: normal;
font-weight: 400;
  line-height: 150%;
  /* 21px */

}

.content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}

.share-info {
  padding: 26px 0px 26px 0px;
  background-color: #fff;
  width: 100%;
  position: relative;
  border-bottom: 1px solid #D3D3D3;
}

.share-info::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 9%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 10px solid #D3D3D3;
}

.share-info::before {
  content: '';
  position: absolute;
  bottom: -9px;
  left: 9%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 9px solid transparent;
  border-right: 9px solid transparent;
  border-top: 9px solid #fff;
  z-index: 10;
}

.name-avatar {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 6px;
  width: 95%;
    margin: 0 auto;
   
}

.avatar {
    border-radius: 14px;
    height: 37px;
    width: 37px;
}

.name {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 150%;
    /* 24px */
}

.share-text {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 150%;
    /* 24px */


    display: flex;
    justify-content: flex-start;
    align-items: center;
  width: 95%;
    margin: 0 auto;
    margin-top: 10px;
}

.share-file {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    width: 90%;
    margin: 0 auto;
    padding: 15px;
    background-color: #fff;
    border-radius: 12px;
    margin-top: 25px;
}

.share-left {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: flex-start;
}

.file-name {
    color: #1A1A1A;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 17px;
    font-style: normal;
    font-weight: 400;
    line-height: 18.75px;
    /* 110.294% */
    word-wrap: break-word;
    word-break: break-all;
    overflow-wrap: break-word;
    max-width: 100%;
}

.file-size {
    color: #838993;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 13px;
    font-style: normal;
    font-weight: 400;
  line-height: 18.75px;
  /* 144.231% */
}

.share-right {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  align-items: center;
  width: 22%;
}

.file-icon {
    width: 40px;
    height: 52px;
    margin-bottom: 15px;
}

.file-time {
    color: #838993;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "SF Pro";
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
  line-height: 18.75px;
  width: 200%;
  text-align: center;
  /* 156.25% */
}

.two-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 75%;
    position: fixed;
  bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 100;
}

.go-app {
    color: #EDEDED;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
  line-height: 150%;
  /* 24px */
    border-radius: 24px;

    background: #3D8AF5;
    padding: 11px 38px;
}


.share-img {
    width: 323px;
    height: 428px;
    border-radius: 14px;
    margin-top: 34px;
    box-shadow: 0 4px 13.9px 0 rgba(0, 0, 0, 0.15);
}

.share-img-icon {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 14px;
}

.share-video {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  /* margin-bottom: 50px; */
}

.video-el {
  width: 90%;
  height: 320px;
  border-radius: 14px;
  object-fit: cover;
  margin: 34px auto 0;
}

.video-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  margin-top: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.video-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  cursor: pointer;
}

.play-button {
  width: 80px;
  height: 80px;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.play-button:hover {
  background: rgba(0, 0, 0, 0.8);
  transform: scale(1.1);
}

/* .play-icon {
  color: white;
  font-size: 32px;
  margin-left: 4px;
} */

.share-article {
  width: 100%;
  margin: 0 auto;
  margin-top: 20px;
}

/* .loading-tip {
  color: #838993;
  font-family: "PingFang SC";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 150%;
  /* 21px */
/* margin-top: 20px;
  text-align: center;
} */


/* 文章样式 */
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 95%;
  margin-top: 10px;
  margin: 0 auto;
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
  width: 37px;
  height: 37px;
  border-radius: 10px;
}

.name {
  color: #000;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "Helvetica Neue";
  font-size: 14px;
  font-style: normal;
  font-weight: 700;
}

.card-time {
  color: #6e6e6e;
  font-feature-settings: "liga" off, "clig" off;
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
  border: 1px solid #3d8af5;
  background: #3d8af5;
  padding: 3px 10px;
  justify-content: center;
  align-items: center;
}

.follow-text {
  color: #fff;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Inter;
  font-size: 15px;
  font-style: normal;
  font-weight: 500;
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
  color: #1a1a1a;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 16px;
  font-style: normal;
  font-weight: 400;
  line-height: 22px;
  /* 137.5% */
  width: 95%;
  margin: 0 auto;
  word-break: break-word;          /* 或者 break-all，不含空格的字符串也可断行 */
  overflow-wrap: anywhere;         /* 更激进的断行，现代浏览器支持更好 */
  box-sizing: border-box;          /* 避免未来加内边距时的视觉超宽 */
  max-width: 95%;                 /* 进一步限制 */
}

.card-text-topic {
  color: #3d8af5;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 15px;
  font-style: normal;
  font-weight: 400;
  margin-top: 5px;
}

.card-img {
  display: flex;

  width: 100%;
  margin: 0 auto;
  align-items: center;
  justify-content: center;
  margin-top: 20px;
}

.card-img-icon {
  width: 100%;
  /* height: auto; */
  max-height: 551px;
  object-fit: cover;
  /* border-radius: 8px; */
}

.card-menu {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 90%;
  margin: 0 auto;
  padding: 10px 0px;
}

.menu-icon {
  width: 24px;
  height: 24px;
}

.menu-div {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.menu-text {
  color: #000;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Inter;
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
}

.line2 {
  width: 100%;
  height: 5px;
  background-color: #f1f1f1;
  margin: 0 auto;
}

.image-indicators {
  position: absolute;
  bottom: 20px;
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

.image-container {
  position: relative;
  width: 100%;
  height: 551px;
  overflow: hidden;
  touch-action: pan-y pinch-zoom;
  cursor: grab;
  display: flex;
  justify-content: center;
}

.image-container:active {
  cursor: grabbing;
}

.image-indicators span.active {
  background: white;
  transform: scale(1.2);
}

.comments-likes {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 20px;
  width: 100%;
  margin: 0 auto;
  border-bottom: solid 1px rgba(0, 0, 0, 0.1);
}

.comment-Details {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16px 0px 16px 0px;
  margin-left: 15px;
}

.like-Details {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16px 0px 16px 0px;
  margin-left: 15px;
}

.more-comments {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  width: 90%;
  margin: 0 auto;
  margin-top: 10px;
  gap: 10px;
  margin-bottom: 100px;
}

.comment-item {
  width: 100%;
  margin: 0 auto;
}

.people-info {
  display: flex;
  gap: 10px;
}

.comment-avatar-img {
  border-radius: 14px;
  width: 40px;
  height: 40px;
}

.comment-name-time {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
}

.comment-name {
  color: #000;
  font-family: Roboto;
  font-size: 16px;
  font-style: normal;
  font-weight: 700;
  line-height: normal;
}

.comment-time {
  color: #999;
  font-family: Roboto;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;
}

.comment-content {
  display: flex;
  margin-left: 45px;
  margin-top: 10px;
  color: var(--Grays-Black, var(--Grays-Black, #000));
  font-family: "SF Pro Text";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.2;
  /* 138.462% */
}

.comment-like-icon {
  display: flex;
  align-items: center;
  /* justify-content: flex-start; */
  gap: 5px;
  margin-left: 45px;
  margin-top: 5px;
  justify-content: baseline;
}

.like-num {
  color: #838993;
  font-feature-settings: "liga" off, "clig" off;
  font-family: "SF Pro";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.2;
  /* 157.143% */
}

.comment-like {
  width: 13px;
  height: 12px;
}

.comment-line {
  border: 1px solid #e5e5e5;
  height: 1px;
  width: 95%;
  margin-top: 10px;
  margin-bottom: 10px;
}

.comment-text.underline,
.like-text.underline {
  border-bottom: none;
  color: #3d8af5;
  text-decoration: underline;
  text-decoration-color: #3d8af5;
  text-decoration-thickness: 4px;
  text-underline-offset: 15px;
  /* 下划线距离文字的距离 */
}

.more-like {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 5px;
  width: 90%;
  margin: 0 auto;
  margin-top: 10px;
  margin-bottom: 100px;
  gap: 15px;
  height: auto;
}

.likepeople-info {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}

.like-avatar {
  width: 40px;
  height: 40px;
  border-radius: 14px;
}

.like-name-time {
  display: flex;
  flex-direction: column;
}

.like-name {
  color: #000;
  font-family: Roboto;
  font-size: 16px;
  font-style: normal;
  font-weight: 700;
  line-height: 1.2;
}

.like-time {
  color: #999;
  font-family: Roboto;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;
}

.card-swiper {
  width: 100%;
  /* height: auto; */
}

::v-deep .swiper-pagination-bullet {
  background: #3d8af5;
  opacity: 0.5;
}

::v-deep .swiper-pagination-bullet-active {
  background: #3d8af5;
  opacity: 1;
}

.swiper-slide {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 骨架屏样式 */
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

.skeleton-share-info {
  width: 95%;
  margin-top: 20px;
  padding: 20px;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-name-avatar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.skeleton-avatar-small {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: #eee;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-name {
  width: 100px;
  height: 20px;
  background-color: #eee;
  border-radius: 4px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-share-text {
  width: 100%;
  height: 20px;
  background-color: #eee;
  border-radius: 4px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-card {
  width: 95%;
  margin-top: 20px;
  padding: 20px;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-header {
  width: 100%;
  height: 40px;
  background-color: #eee;
  border-radius: 8px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-text {
  width: 100%;
  height: 20px;
  background-color: #eee;
  border-radius: 4px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-img {
  width: 100%;
  height: 200px;
  background-color: #eee;
  border-radius: 8px;
  margin-top: 10px;
  animation: skeleton-loading 1.2s infinite linear;
}

.skeleton-footer {
  width: 100%;
  height: 40px;
  background-color: #eee;
  border-radius: 8px;
  animation: skeleton-loading 1.2s infinite linear;
}

/* 预览层样式 */
.preview-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.preview-img {
  max-width: 92vw;
  max-height: 86vh;
  object-fit: contain;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35);
}

.preview-close {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 22px;
  line-height: 36px;
  text-align: center;
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity .2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* App提示弹窗样式 */
.app-prompt-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.15);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-prompt-dialog {
  background: #fff;
  border-radius: 20px;
  width: 380px;
  max-width: 90vw;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 0 32px 0;
  overflow: hidden;
}

.app-prompt-header {
  width: 100%;
  background: #F5F8FE;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 32px 0 16px 0;
}

.app-prompt-icon {
  width: 64px;
  height: 64px;
}

.app-prompt-title {
  margin-top: 12px;
  font-size: 20px;
  font-weight: bold;
  color: #222;
  text-align: center;
}

.app-prompt-desc {
  margin: 16px 24px 0 24px;
  font-size: 15px;
  color: #666;
  text-align: center;
  line-height: 1.6;
}

.app-prompt-buttons {
  margin-top: 32px;
  display: flex;
  gap: 16px;
  width: 80%;
}

.app-prompt-btn {
  flex: 1;
  height: 44px;
  border: none;
  border-radius: 12px;
  font-size: 17px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.app-prompt-btn.cancel {
  background: #f5f5f5;
  color: #666;
}

.app-prompt-btn.cancel:active {
  background: #e5e5e5;
}

.app-prompt-btn.confirm {
  background: #256DFF;
  color: #fff;
}

.app-prompt-btn.confirm:active {
  background: #1a4fbf;
}
</style>