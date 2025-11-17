<template>
    <div class="auth-user-name" v-if="userNick">
        <!-- 群组类型：名称 + 图标（文本颜色不变） -->
        <div v-if="authType === 'group'" class="group-auth">
            <span 
                class="name" 
                :class="{ 'name--small': size === 'small' }"
                v-if="useHtml"
                v-html="displayName"
            ></span>
            <span 
                class="name" 
                :class="{ 'name--small': size === 'small' }"
                v-else
            >
                {{ displayName }}
            </span>
            <img v-if="matchedAuth" v-lazy="matchedAuth.iconUrl" class="group-icon" :class="{ 'group-icon--small': size === 'small' }" />
        </div>
        <!-- 社区类型：名称 + 图标（文本颜色跟随认证） -->
        <div v-else-if="authType === 'community'" class="group-auth">
            <span 
                class="name" 
                :class="{ 'name--small': size === 'small' }"
                :style="matchedAuth ? { color: matchedAuth.color } : {}"
                v-if="useHtml"
                v-html="displayName"
            ></span>
            <span 
                class="name" 
                :class="{ 'name--small': size === 'small' }"
                :style="matchedAuth ? { color: matchedAuth.color } : {}"
                v-else
            >
                {{ displayName }}
            </span>
            <img v-if="matchedAuth" v-lazy="matchedAuth.iconUrl" class="group-icon" :class="{ 'group-icon--small': size === 'small' }" />
        </div>
        <!-- 用户类型：边框 + 图标 + 名称 -->
        <div v-else>
            <div class="mark" v-if="matchedAuth" :class="{ 'mark--small': size === 'small' }" :style="{ borderColor: matchedAuth.color }">
                <img v-lazy="matchedAuth.iconUrl" class="mark-img" :class="{ 'mark-img--small': size === 'small' }" />
                <div 
                    class="name" 
                    :class="{ 'name--small': size === 'small' }" 
                    :style="{ color: matchedAuth.color }"
                    v-if="useHtml"
                    v-html="displayName"
                ></div>
                <div 
                    class="name" 
                    :class="{ 'name--small': size === 'small' }" 
                    :style="{ color: matchedAuth.color }"
                    v-else
                >
                    {{ displayName }}
                </div>
            </div>
            <div 
                class="name" 
                :class="{ 'name--small': size === 'small' }" 
                v-else-if="useHtml"
                v-html="displayName"
            ></div>
            <div class="name" :class="{ 'name--small': size === 'small' }" v-else>
                {{ displayName }}
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed, defineProps } from 'vue'
import { useAuth, getAuthByUserId, getAuthById } from '@/composables/useAuth'

const props = defineProps({
    userNick: {
        type: String,
        default: ''
    },
    userId: {
        type: [String, Number],
        default: null
    },
    size: {
        type: String,
        default: 'default', // 'default' | 'small'
        validator: (value) => ['default', 'small'].includes(value)
    },
    authType: {
        type: String,
        default: 'user', // 'user' | 'group' | 'community'
        validator: (value) => ['user', 'group', 'community'].includes(value)
    },
    highlightedNick: {
        type: String,
        default: ''
    }
})

// 获取认证信息
const { authList, groupAuthList, communityAuthList } = useAuth()

// 根据userId匹配认证信息
const matchedAuth = computed(() => {
    if (!props.userId) {
        return null
    }
    
    // 根据 authType 选择不同的匹配逻辑
    if (props.authType === 'group') {
        return getAuthById(authList.value, groupAuthList.value, communityAuthList.value, props.userId, 'group')
    } else if (props.authType === 'community') {
        return getAuthById(authList.value, groupAuthList.value, communityAuthList.value, props.userId, 'community')
    } else {
        return getAuthByUserId(authList.value, props.userId)
    }
})

// 显示的用户名（优先使用高亮版本）
const displayName = computed(() => {
    return props.highlightedNick || props.userNick
})

// 是否使用HTML渲染
const useHtml = computed(() => {
    return !!props.highlightedNick
})
</script>

<style scoped>
.auth-user-name {
    display: inline-block;
    width: 100%;
    min-width: 0;
}

/* 默认尺寸 - 适用于用户资料页 */
.mark {
    display: flex;
    align-items: center;
    border: 1px solid;
    border-radius: 30px;
    padding: 2px 8px;
    width: fit-content;
}

.mark-img {
    width: 18px;
    height: 18px;
    margin-right: 4px;
    object-fit: contain;
}

.name {
    color: #1A1A1A;
    font-family: "Helvetica Neue";
    font-size: 18px;
    font-style: normal;
    font-weight: 700;
    white-space: nowrap;
}

/* 小尺寸 - 适用于帖子卡片 */
.mark--small {
    padding: 2px 4px;
}

.mark-img--small {
    width: 18px;
    height: 18px;
}

.name--small {
    color: #000;
    font-feature-settings: 'liga' off, 'clig' off;
    font-family: "Helvetica Neue";
    font-size: 14px;
    font-style: normal;
    font-weight: 700;
    white-space: nowrap;
}

/* 群组认证样式 */
.group-auth {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    min-width: 0; /* 允许 flex 子项收缩 */
}

.group-auth .name {
    /* flex: 1; */
    min-width: 0; /* 允许文本收缩 */
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.group-icon {
    width: 18px;
    height: 18px;
    object-fit: contain;
    flex-shrink: 0; /* 图标不收缩，始终显示 */
}

.group-icon--small {
    width: 16px;
    height: 16px;
}
</style>

<style>
/* 全局高亮样式 - 不使用scoped，确保在AuthUserName组件中生效 */
.search-highlight {
    color: #3d8af5 !important;
    font-weight: 500 !important;
}
</style>
