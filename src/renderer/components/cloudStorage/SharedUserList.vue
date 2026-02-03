<template>
    <div class="shared-user-list-wrapper">
        <div class="shared-user-list" :class="{ collapsed }">
            <div class="user-list-header">
                <h3 v-show="!collapsed" class="header-title">{{ getI18nPath('userList') }}</h3>
            </div>
            
            <div v-show="!collapsed"  class="user-list-content" v-loading="loading">
                <div 
                    v-for="user in userList" 
                    :key="user.id"
                    :class="['user-item', { active: selectedUserId === user.id }]"
                    @click="handleUserClick(user)"
                >
                    <CommonAvatarImage 
                        :headPhoto="user.avatar" 
                        :name="user.nickname"
                        :size="40"
                        class="user-avatar"
                    />
                    <div class="user-info">
                        <div class="user-name">{{ user.nickname }}</div>
                        <div class="user-meta">{{ formatDate(user.createTime) }}</div>
                    </div>
                </div>

                <!-- 空状态 -->
                <div v-if="userList.length === 0 && !loading" class="empty-state">
                    <el-empty :description="getI18nPath('noUsers')" :image-size="80" />
                </div>
            </div>
        </div>
        
        <!-- 展开收缩按钮 -->
        <div class="collapse-toggle" @click="toggleCollapse">
            <el-icon :size="14">
                <ArrowLeft v-if="!collapsed" />
                <ArrowRight v-else />
            </el-icon>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ArrowLeft, ArrowRight, Right } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import { useAsyncData } from '@/api'
import { createMessage } from '@/common/plugins/globalMessage'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
    visible: {
        type: Boolean,
        default: false
    }
})

// Emits
const emit = defineEmits(['user-select'])

// 响应式数据
const collapsed = ref(false)
const loading = ref(false)
const userList = ref([])
const selectedUserId = ref(null)

// 切换折叠状态
const toggleCollapse = () => {
    collapsed.value = !collapsed.value
}

// 加载用户列表
const loadUserList = async () => {
    loading.value = true
    try {
        const result = await useAsyncData('querySharedUserPage', {
            pageNum: 1,
            pageSize: 1000
        })

        if (result && result.resultCode === '200' && result.content?.page?.list) {
            userList.value = result.content.page.list.map(item => ({
                id: item.userId || item.id,
                nickname: item.nickname || item.userName,
                avatar: item.headPhoto || item.avatar,
                createTime: item.createTime
            }))
        } else {
            userList.value = []
        }
    } catch (error) {
        console.error('加载用户列表失败:', error)
        createMessage(getI18nPath('loadError'))
        userList.value = []
    } finally {
        loading.value = false
    }
}

// 处理用户点击
const handleUserClick = (user) => {
    selectedUserId.value = user.id
    emit('user-select', user)
}

// 格式化日期
const formatDate = (timestamp) => {
    if (!timestamp) return '-'
    const date = new Date(timestamp)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

// 监听 visible 变化
watch(() => props.visible, (val) => {
    if (val) {
        loadUserList()
    } else {
        // 隐藏时清空选中
        selectedUserId.value = null
    }
}, { immediate: true })


</script>

<style lang="less" scoped>
.shared-user-list-wrapper {
    position: relative;
    height: 100%;
    display: flex;
}

.shared-user-list {
    height: 100%;
    display: flex;
    flex-direction: column;
    transition: width 0.3s ease;
    width: 280px;
    border-right: 1px solid #e0e0e0;
    border-top: 1px solid #e0e0e0;
    &.collapsed {
        width: 0;
        border-right: 0;
    }

    .user-list-header {
        display: flex;
        align-items: center;
        border-bottom: 1px solid #e0e0e0;

        .header-title {
            margin: 0;
            font-size: 16px;
            font-weight: 600;
            color: #333;
            white-space: nowrap;
            padding: 10px;
        }
    }

    .user-list-content {
        flex: 1;
        overflow-y: auto;
        padding: 8px;

        .user-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            border-radius: 8px;
            cursor: pointer;
            transition: background-color 0.2s;

            &:hover {
                background-color: #f5f5f5;
            }

            &.active {
                background-color: #e6f7ff;
            }

            .user-avatar {
                flex-shrink: 0;
            }

            .user-info {
                flex: 1;
                min-width: 0;

                .user-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: #333;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                    margin-bottom: 4px;
                }

                .user-meta {
                    font-size: 12px;
                    color: #999;
                }
            }
        }

        .empty-state {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 300px;
        }
    }
}
 .collapse-toggle {
        position: absolute;
        right: -11px;
        top: 50%;
        transform: translateY(-50%);
        width: 10px;
        height: 80px;
        background-color: #fff;
        border: 1px solid #e0e0e0;
        border-left: none;
        border-radius: 0 8px 8px 0;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s;
        z-index: 10;

        &:hover {
            background-color: #f5f5f5;
            width: 10px;
        }

        :deep(.el-icon) {
            color: #666;
        }
    }
</style>
