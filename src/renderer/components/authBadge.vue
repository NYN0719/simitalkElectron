<template>
  <div class="auth-container" :class="containerClass" :style="containerStyle">
    <!-- 用户认证标志 - 在昵称前方 -->
    <img 
      v-if="isUser && authInfo" 
      class="user-auth-icon"
      :src="authInfo.iconUrl"
      :style="userBadgeStyle"
      alt="认证标志"
    />
    
    <!-- 昵称 -->
    <span class="nickname" :style="nicknameStyle" v-html="highlightedNickname"></span>
    
    <!-- 额外文本内容（如群人数） -->
    <span v-if="afterText" class="after-text">{{ afterText }}</span>
    
    <!-- 群组认证标志 - 在昵称后方 -->
    <img 
      v-if="isGroup && authInfo" 
      class="group-auth-badge"
      :src="authInfo.iconUrl"
      :style="groupBadgeStyle"
      alt="群组认证标志"
    />

    <!-- 认证标志 - 在昵称后方 -->
    <img 
      v-if="iconUrl" 
      class="group-auth-badge"
      :src="iconUrl"
      :style="groupBadgeStyle"
      alt="认证标志"
    />
    
    <!-- 群组认证文本 -->
    <span 
      v-if="isGroup && authInfo && showAuthText" 
      class="group-auth-text"
      :style="{ color: authInfo.color || '#F5993D' }"
    >
    {{ getI18nPath('officialAuth') }}
    </span>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import userAuthUtil from '../common/utils/userAuth'
import useI18nPath from "@/hook/useI18n"

const { getI18nPath } = useI18nPath(__I18N_PATH__)

// Props定义
const props = defineProps({
  // 昵称
  nickname: {
    type: String,
    required: true
  },
  // 用户ID（用户类型时使用）
  userId: {
    type: [String, Number],
    default: null
  },
  // 群组ID（群组类型时使用）
  groupId: {
    type: [String, Number],
    default: null
  },
  // 类型：'user' 或 'group'
  type: {
    type: String,
    required: true,
    validator: (value) => ['user', 'group'].includes(value)
  },
  // 边框圆角（仅对用户认证生效）
  borderRadius: {
    type: [String, Number],
    default: null
  },
  // 自定义padding（仅对用户认证生效）
  customPadding: {
    type: String,
    default: null
  },
  // 自定义icon大小（仅对用户认证生效）
  iconSize: {
    type: [String, Number],
    default: null
  },
  // 搜索关键词，用于高亮显示
  searchKeyword: {
    type: String,
    default: ''
  },
  // 在昵称后、图标前显示的额外文本（如群人数）
  afterText: {
    type: String,
    default: null
  },
  // 是否显示认证文本（如"官方认证"）
  showAuthText: {
    type: Boolean,
    default: false
  },
  iconUrl: {
    type: String,
    default: null
  }
})

// 生命周期
onMounted(() => {
  // 确保认证数据已经初始化
  if (!userAuthUtil.isReady()) {
    userAuthUtil.init()
  }
})
// 计算属性
const isUser = computed(() => props.type === 'user')

const isGroup = computed(() => props.type === 'group')

const authInfo = computed(() => {
  if (isUser.value && props.userId) {
    return userAuthUtil.getUserAuthInfo(props.userId)
  }
  if (isGroup.value && props.groupId) {
    return userAuthUtil.getGroupAuthInfo(props.groupId)
  }
  return null
})

const containerClass = computed(() => {
  // 只有有认证信息的用户才应用 user-auth 类（显示边框）
  if (isUser.value && authInfo.value) {
    return 'user-auth'
  }
  if (isGroup.value && authInfo.value) {
    return 'group-auth'
  }
  return ''
})

const containerStyle = computed(() => {
  // 用户认证时，边框颜色应用到容器上
  if (isUser.value && authInfo.value) {
    const style = {
      borderColor: authInfo.value.color || '#F5993D'
    }
    // 如果传入了自定义边框圆角，则覆盖默认值
    if (props.borderRadius !== null) {
      style.borderRadius = typeof props.borderRadius === 'number' ? `${props.borderRadius}px` : props.borderRadius
    }
    // 如果传入了自定义padding，则覆盖默认值
    if (props.customPadding !== null) {
      style.padding = props.customPadding
    }
    return style
  }
  return {}
})

const userBadgeStyle = computed(() => {
  if (!authInfo.value || !isUser.value) return {}
  
  const style = {}
  
  // 如果传入了自定义icon大小，则覆盖默认值
  if (props.iconSize !== null) {
    const size = typeof props.iconSize === 'number' ? `${props.iconSize}px` : props.iconSize
    style.width = size
    style.height = size
  }
  
  return style
})

const groupBadgeStyle = computed(() => {
  if (!authInfo.value || !isGroup.value) return {}
  
  return {}
})

const nicknameStyle = computed(() => {
  // 只有用户类型且有认证信息时，才使用认证颜色作为字体颜色
  // 群组类型保持默认颜色
  if (isUser.value && authInfo.value && authInfo.value.color) {
    return {
      color: authInfo.value.color
    }
  }
  return {}
})

const highlightedNickname = computed(() => {
  if (!props.searchKeyword?.trim()) {
    return props.nickname
  }
  
  const searchTerms = props.searchKeyword
    .trim()
    .split(/\s+/)
    .filter((term) => term.length > 0)
  
  if (searchTerms.length === 0) {
    return props.nickname
  }
  
  let highlightedText = props.nickname.toString()
  
  // 对每个搜索词进行高亮
  searchTerms.forEach((term) => {
    const regex = new RegExp(
      `(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi"
    )
    highlightedText = highlightedText.replace(
      regex,
      '<span class="highlight">$1</span>'
    )
  })
  
  return highlightedText
})
</script>

<style lang="less" scoped>
@import '../common/styles/auth-badge.less';
// 高亮样式
:deep(.highlight) {
  color: #397ff9 !important;
  font-weight: bold !important;
  transition: all 0.2s ease !important;
}
</style>