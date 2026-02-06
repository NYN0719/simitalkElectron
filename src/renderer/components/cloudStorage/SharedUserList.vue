<template>
    <div class="shared-user-list-wrapper">
        <div class="shared-user-list" :class="{ collapsed }">
            <div class="user-list-header">
                <h3 v-show="!collapsed" class="header-title">{{ getI18nPath('userList') }}</h3>
            </div>
            
            <!-- 搜索框 -->
            <div v-show="!collapsed" class="search-box">
                <el-input
                    v-model="searchKeyword"
                    :placeholder="getI18nPath('searchUser')"
                    clearable
                >
                    <template #prefix>
                        <el-icon><Search /></el-icon>
                    </template>
                </el-input>
            </div>
            
            <div v-show="!collapsed"  class="user-list-content" v-loading="loading">
                <div 
                    v-for="user in filteredUserList" 
                    :key="user.userId"
                    :class="['user-item', { active: selectedUserId === user.userId }]"
                    @click="handleUserClick(user)"
                >

                    <CommonAvatarImage 
                        :url="user.userHeadUrl" 
                        :name="user.userNick"
                        class="user-avatar"
                    />
                    <div class="user-info">
                        <div class="user-name">{{ user.userNick }}</div>
                    </div>
                </div>

                <!-- 空状态 -->
                <div v-if="filteredUserList.length === 0 && !loading" class="empty-state">
                    <el-empty :description="searchKeyword ? getI18nPath('noSearchResults') : getI18nPath('noUsers')" :image-size="80" />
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
import { ref, onMounted, watch, computed } from 'vue'
import { ArrowLeft, ArrowRight, Right, Search } from '@element-plus/icons-vue'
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
const searchKeyword = ref('')

// 过滤后的用户列表
const filteredUserList = computed(() => {
    if (!searchKeyword.value) {
        return userList.value
    }
    const keyword = searchKeyword.value.toLowerCase()
    return userList.value.filter(user => 
        user.userNick?.toLowerCase().includes(keyword)
    )
})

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
            userList.value = result.content.page.list
            
            // 如果有用户，默认选中第一个
            if (userList.value.length > 0) {
                const firstUser = userList.value[0]
                selectedUserId.value = firstUser.userId
                emit('user-select', firstUser)
            }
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
    selectedUserId.value = user.userId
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
    height: calc(100% - 32px);
    display: flex;
    flex-direction: column;
    transition: width 0.3s ease;
    width: 250px;
    border: 1px solid #e0e0e0;
    margin-left: 32px;
    margin-bottom: 32px;
    border-radius: 8px;
    background: #fafafa;
    &.collapsed {
        width: 0;
        border-right: 0;
        border: 0;
        margin-left: 0;
    }

    .user-list-header {
        display: flex;
        align-items: center;
        border-bottom: 1px solid #e0e0e0;
        background: #e9e9e9;
        border-radius: 6px 6px 0 0;
        .header-title {
            margin: 0;
            font-size: 14px;
            font-weight: 500;
            color: #333;
            white-space: nowrap;
            padding:8px 12px;
        }
    }

    .search-box {
        padding: 8px 12px;
        border-bottom: 1px solid #e0e0e0;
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
                background-color: #e8e8e8;
            }

            .user-avatar {
                flex-shrink: 0;
                width: 40px;
                height: 40px;
                border-radius: 8px;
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
        background-color: #eee;
        border: 1.4px solid #D5D5D5;
        border-left: none;
        border-radius: 0 18px 18px 0;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s;
        z-index: 10;

        &:hover {
            background-color: #dadada;
            width: 10px;
        }

        :deep(.el-icon) {
            color: #666;
        }
    }
</style>
