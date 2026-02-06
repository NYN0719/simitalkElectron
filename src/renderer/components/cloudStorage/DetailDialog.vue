<template>
    <el-dialog 
        :model-value="modelValue"
        @update:model-value="$emit('update:modelValue', $event)"
        :title="getI18nPath('detailTitle')"
        width="500px"
        class="detail-dialog"
    >
        <div v-if="fileItem" class="detail-content">
            <!-- 文件图标 -->
            <div class="detail-icon">
                <img :src="getFileIcon(fileItem)" :alt="fileItem.name">
            </div>
            
            <!-- 文件名 -->
            <h3 class="detail-name">{{ fileItem.name }}</h3>
            
            <!-- 详细信息列表 -->
            <div class="detail-list">
                <div class="detail-item">
                    <span class="detail-label">{{ getI18nPath('fileType') }}:</span>
                    <span class="detail-value">{{ fileItem.isFolder ? getI18nPath('typeFolder') : getI18nPath('typeFile') }}</span>
                </div>
                
                <div class="detail-item" v-if="fileItem.shareStatus">
                    <span class="detail-label">{{ getI18nPath('shareStatus') }}:</span>
                    <span class="detail-value link">{{ getI18nPath('viewShare') }}</span>
                </div>
                
                <div class="detail-item">
                    <span class="detail-label">{{ getI18nPath('fileSize') }}:</span>
                    <span class="detail-value">{{ formatFileSize(fileItem.size) }}</span>
                </div>
                
                <div class="detail-item" v-if="fileItem.isFolder && (fileItem.fileCount || fileItem.folderCount)">
                    <span class="detail-label">{{ getI18nPath('contains') }}:</span>
                    <span class="detail-value">
                        {{ fileItem.fileCount || 0 }}{{ getI18nPath('fileCount') }}，
                        {{ fileItem.folderCount || 0 }}{{ getI18nPath('folderCount') }}
                    </span>
                </div>
                
                <div class="detail-item">
                    <span class="detail-label">{{ getI18nPath('modifyTime') }}:</span>
                    <span class="detail-value">{{ formatDate(fileItem.modifyTime) }}</span>
                </div>
            </div>
        </div>
    </el-dialog>
</template>

<script setup>
import useI18nPath from '@/hook/useI18n'
import folderIcon from '@/assets/images/cloudStorage/folder.png'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    fileItem: {
        type: Object,
        default: null
    }
})

// Emits
defineEmits(['update:modelValue'])

// 获取文件图标
const getFileIcon = (item) => {
    // 统一返回 folder 图标
    return folderIcon
}

// 格式化文件大小
const formatFileSize = (bytes) => {
    if (!bytes) return '0B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return (bytes / Math.pow(k, i)).toFixed(1) + sizes[i]
}

// 格式化日期
const formatDate = (timestamp) => {
    if (!timestamp) return '-'
    const date = new Date(timestamp)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}年${month}月${day}日  ${hours}:${minutes}`
}
</script>

<style lang="less" scoped>
// 详情对话框样式
:deep(.detail-dialog) {
    .el-dialog__body {
        padding: 20px 30px;
    }
}

.detail-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    
    .detail-icon {
        width: 120px;
        height: 120px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 20px;
        
        img {
            max-width: 100px;
            max-height: 100px;
            object-fit: contain;
        }
    }
    
    .detail-name {
        font-size: 18px;
        font-weight: 600;
        color: #333;
        margin: 0 0 30px 0;
        text-align: center;
        word-break: break-all;
    }
    
    .detail-list {
        width: 100%;
        
        .detail-item {
            display: flex;
            padding: 12px 0;
            border-bottom: 1px solid #f0f0f0;
            
            &:last-child {
                border-bottom: none;
            }
            
            .detail-label {
                flex-shrink: 0;
                width: 100px;
                font-size: 14px;
                color: #666;
            }
            
            .detail-value {
                flex: 1;
                font-size: 14px;
                color: #333;
                
                &.link {
                    color: #1890ff;
                    cursor: pointer;
                    
                    &:hover {
                        text-decoration: underline;
                    }
                }
            }
        }
    }
}
</style>
