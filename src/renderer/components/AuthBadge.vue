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

<script>
import userAuthUtil from '../common/utils/userAuth'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath()
export default {
  name: 'AuthBadge',
  mounted() {
    // 确保认证数据已经初始化
    if (!userAuthUtil.isReady()) {
      userAuthUtil.init()
    }
  },
  props: {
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
    // 在昵称后、图标前显示的额外文本（如群人数）
    },
    afterText: {
      type: String,
      default: null
    },
    // 是否显示认证文本（如"官方认证"）
    showAuthText: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    isUser() {
      return this.type === 'user'
    },
    isGroup() {
      return this.type === 'group'
    },
    authInfo() {
      if (this.isUser && this.userId) {
        return userAuthUtil.getUserAuthInfo(this.userId)
      }
      if (this.isGroup && this.groupId) {
        return userAuthUtil.getGroupAuthInfo(this.groupId)
      }
      return null
    },
    containerClass() {
      // 只有有认证信息的用户才应用 user-auth 类（显示边框）
      if (this.isUser && this.authInfo) {
        return 'user-auth'
      }
      if (this.isGroup && this.authInfo) {
        return 'group-auth'
      }
      return ''
    },
    containerStyle() {
      // 用户认证时，边框颜色应用到容器上
      if (this.isUser && this.authInfo) {
        const style = {
          borderColor: this.authInfo.color || '#F5993D'
        }
        // 如果传入了自定义边框圆角，则覆盖默认值
        if (this.borderRadius !== null) {
          style.borderRadius = typeof this.borderRadius === 'number' ? `${this.borderRadius}px` : this.borderRadius
        }
        // 如果传入了自定义padding，则覆盖默认值
        if (this.customPadding !== null) {
          style.padding = this.customPadding
        }
        return style
      }
      return {}
    },
    userBadgeStyle() {
      if (!this.authInfo || !this.isUser) return {}
      
      const style = {}
      
      // 如果传入了自定义icon大小，则覆盖默认值
      if (this.iconSize !== null) {
        const size = typeof this.iconSize === 'number' ? `${this.iconSize}px` : this.iconSize
        style.width = size
        style.height = size
      }
      
      return style
    },
    groupBadgeStyle() {
      if (!this.authInfo || !this.isGroup) return {}
      
      return {}
    },
    nicknameStyle() {
      // 只有用户类型且有认证信息时，才使用认证颜色作为字体颜色
      // 群组类型保持默认颜色
      if (this.isUser && this.authInfo && this.authInfo.color) {
        return {
          color: this.authInfo.color
        }
      }
      return {}
    },
    highlightedNickname() {
      if (!this.searchKeyword?.trim()) {
        return this.nickname
      }
      
      const searchTerms = this.searchKeyword
        .trim()
        .split(/\s+/)
        .filter((term) => term.length > 0)
      
      if (searchTerms.length === 0) {
        return this.nickname
      }
      
      let highlightedText = this.nickname.toString()
      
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
    }
  }
}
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