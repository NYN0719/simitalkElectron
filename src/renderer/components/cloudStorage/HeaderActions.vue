<template>
    <div class="header-actions">
        <el-button v-if="spaceType === 1" type="primary" :icon="Plus" @click="handleUpload">
            {{ getI18nPath('upload') }}
        </el-button>
        <el-button v-if="spaceType === 1" :icon="FolderAdd" @click="handleCreateFolder">
            {{ getI18nPath('createFolder') }}
        </el-button>
        <el-input
            :model-value="searchKeyword"
            :placeholder="getI18nPath('search')"
            :prefix-icon="Search"
            clearable
            style="width: 240px; margin-left: auto; margin-right: 32px;"
            @keyup.enter="handleSearch"
            @clear="handleSearchClear"
            @update:model-value="handleSearchInput"
        />
    </div>
</template>

<script setup>
import { Plus, FolderAdd, Search } from '@element-plus/icons-vue'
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
    }
})

// Emits
const emit = defineEmits(['upload', 'create-folder', 'search', 'search-clear', 'update:searchKeyword'])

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
</script>

<style lang="less" scoped>
.header-actions {
    padding-left: 32px;
    padding-bottom: 14px;
    display: flex;
    flex-wrap: wrap;
}
</style>
