<template>
    <div class="header-actions">
        <el-button v-if="spaceType !== 3" type="primary" :icon="Plus" @click="handleUpload">
            {{ getI18nPath('upload') }}
        </el-button>
        <el-button v-if="spaceType !== 3" :icon="FolderAdd" @click="handleCreateFolder">
            {{ getI18nPath('createFolder') }}
        </el-button>
        <el-button v-if="spaceType === 2" :disabled="!hasSelectedFiles" @click="handleRemoveFromHidden">
            {{ getI18nPath('removeFromHidden') }}
        </el-button>
        
        <el-input
            :model-value="searchKeyword"
            :placeholder="getI18nPath('search')"
            :prefix-icon="Search"
            clearable
            class="search-input"
            @keyup.enter="handleSearch"
            @clear="handleSearchClear"
            @update:model-value="handleSearchInput"
        />

        <!-- 隐藏空间设置按钮 -->
        <el-dropdown style="margin-left: auto;" v-if="spaceType === 2" trigger="click" placement="bottom-end" @command="handleSettingCommand">
            <el-button :icon="Setting" circle />
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="updatePassword">
                        {{ getI18nPath('updatePassword') }}
                    </el-dropdown-item>
                    <el-dropdown-item command="updateQuestion">
                        {{ getI18nPath('updateQuestion') }}
                    </el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown>
        
    </div>
</template>

<script setup>
import { Plus, FolderAdd, Search, Setting, Download } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
defineProps({
    spaceType: {
        type: Number,
        required: true
    },
    searchKeyword: {
        type: String,
        default: ''
    },
    hasSelectedFiles: {
        type: Boolean,
        default: false
    }
})

// Emits
const emit = defineEmits(['upload', 'create-folder', 'search', 'search-clear', 'update:searchKeyword', 'update-password', 'update-question', 'remove-from-hidden'])

// 处理上传按钮点击
const handleUpload = () => {
    emit('upload')
}

// 处理创建文件夹按钮点击
const handleCreateFolder = () => {
    emit('create-folder')
}

// 处理搜索
const handleSearch = () => {
    emit('search')
}

// 处理搜索清除
const handleSearchClear = () => {
    emit('search-clear')
}

// 处理搜索输入
const handleSearchInput = (value) => {
    emit('update:searchKeyword', value)
}

// 处理设置命令
const handleSettingCommand = (command) => {
    if (command === 'updatePassword') {
        emit('update-password')
    } else if (command === 'updateQuestion') {
        emit('update-question')
    }
}

// 处理移除隐藏空间
const handleRemoveFromHidden = () => {
    emit('remove-from-hidden')
}
</script>

<style lang="less" scoped>
.header-actions {
    padding-left: 32px;
    padding-right: 32px;
    padding-bottom: 14px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;

    .search-input {
        flex: 1;
        flex-shrink: 0;
        min-width: 150px;
        max-width: 240px;
        margin-left: 12px;
    }

    // 响应式布局：当宽度不够时，搜索框独占一行
    @media (max-width: 980px) {
        .search-input {
            margin-left: 0!important;
        }
    }
}
</style>
