<template>
    <el-drawer
        v-model="visible"
        :title="getI18nPath('downloadList')"
        direction="rtl"
        size="400px"
        :close-on-click-modal="true"
    >
        <div class="download-container">
            <!-- 空状态 -->
            <div v-if="downloadList.length === 0" class="empty-state">
                <el-icon class="empty-icon"><Download /></el-icon>
                <div class="empty-text">{{ getI18nPath('noDownloads') }}</div>
            </div>

            <!-- 下载列表 -->
            <div v-else class="download-list">
                <div
                    v-for="item in downloadList"
                    :key="item.downloadId"
                    class="download-item"
                    :class="{ 'download-error': item.status === 'error' }"
                >
                    <!-- 文件图标 -->
                    <div class="file-icon">
                        <img :src="getFileTypeImagesByUrl(item.fileUrl)" :alt="item.fileName" />
                    </div>

                    <!-- 文件信息 -->
                    <div class="file-info">
                        <div class="file-name" :title="item.fileName">
                            {{ item.fileName }}
                        </div>
                        <div class="file-meta">
                            <span class="file-size">{{ formatFileSize(item.fileSize) }}</span>
                            <!-- <span v-if="item.status === 'downloading'" class="file-speed">
                                {{ formatSpeed(item.speed) }}
                            </span> -->
                        </div>
                        
                        <!-- 进度条 -->
                        <el-progress
                            v-if="item.status !== 'completed'"
                            :percentage="item.progress"
                            :status="getProgressStatus(item.status)"
                            :show-text="false"
                        />
                        
                        <!-- 状态文本 -->
                        <div class="status-text">
                            <span v-if="item.status === 'waiting'">{{ getI18nPath('waiting') }}</span>
                            <span v-else-if="item.status === 'downloading'">
                                {{ getI18nPath('downloading') }} {{ item.progress }}%
                            </span>
                            <span v-else-if="item.status === 'paused'">{{ getI18nPath('paused') }}</span>
                            <span v-else-if="item.status === 'completed'" class="success-text">
                                {{ getI18nPath('completed') }}
                            </span>
                            <span v-else-if="item.status === 'error'" class="error-text">
                                {{ getI18nPath('downloadFailed') }}
                            </span>
                        </div>
                    </div>

                    <!-- 操作按钮 -->
                    <div class="file-actions">
                        <!-- 正在下载 - 显示暂停 -->
                        <el-button
                            v-if="item.status === 'downloading'"
                            link
                            type="warning"
                            :icon="VideoPause"
                            @click="handlePause(item)"
                        />
                        
                        <!-- 已暂停或失败 - 显示继续 -->
                        <el-button
                            v-else-if="item.status === 'paused' || item.status === 'error'"
                            link
                            type="primary"
                            :icon="VideoPlay"
                            @click="handleResume(item)"
                        />
                        
                        <!-- 已完成 - 显示打开文件夹 -->
                        <el-button
                            v-else-if="item.status === 'completed'"
                            link
                            type="success"
                            :icon="FolderOpened"
                            @click="handleOpenFolder(item)"
                        />

                        <!-- 删除按钮 -->
                        <el-button
                            link
                            type="danger"
                            :icon="Delete"
                            @click="handleDelete(item)"
                        />
                    </div>
                </div>
            </div>
        </div>

        <!-- 底部操作 -->
        <template #footer>
            <div class="drawer-footer">
                <el-button @click="handleClearCompleted" :disabled="!hasCompleted">
                    {{ getI18nPath('clearCompleted') }}
                </el-button>
                <el-button type="danger" @click="handleClearAll" :disabled="downloadList.length === 0">
                    {{ getI18nPath('clearAll') }}
                </el-button>
            </div>
        </template>
    </el-drawer>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { Download, Document, VideoPause, VideoPlay, Delete, FolderOpened } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import useI18nPath from '@/hook/useI18n'
import { createMessage } from '@/common/plugins/globalMessage'
import { setUserState, getUserState } from '@/store/userStore'
import { getFileTypeImagesByUrl } from '@/common/utils/file'

const { ipcRenderer } = window.electron
const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.download')

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

const downloadList = ref([])

// 是否有已完成的下载
const hasCompleted = computed(() => {
    return downloadList.value.some(item => item.status === 'completed')
})

// 加载下载列表
const loadDownloadList = async () => {
    const list = await getUserState('cloudStorageDownloads')
    if (list && Array.isArray(list)) {
        downloadList.value = list
    }
}

// 保存下载列表
const saveDownloadList = () => {
    setUserState('cloudStorageDownloads', JSON.parse(JSON.stringify(downloadList.value)))
}

// 添加下载任务
const addDownload = (fileInfo) => {
    const downloadId = `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const download = {
        downloadId: downloadId,
        fileName: fileInfo.fileName,
        fileSize: fileInfo.fileSize,
        fileUrl: fileInfo.fileUrl,
        fileId: fileInfo.id,
        status: 'waiting', // waiting, downloading, paused, completed, error
        progress: 0,
        speed: 0,
        downloadPath: '',
        createdAt: Date.now()
    }
    
    downloadList.value.unshift(download)
    saveDownloadList()
    
    // 立即开始下载
    startDownload(download)
    
    return downloadId
}

// 开始下载
const startDownload = async (item) => {
    item.status = 'downloading'
    item.progress = 0
    saveDownloadList()

    try {
        // 调用主进程下载文件
        const result = await ipcRenderer.invoke('download-cloud-storage-file', {
            downloadId: item.downloadId,
            fileId: item.fileId,
            fileUrl: item.fileUrl,
            fileName: item.fileName,
            fileSize: item.fileSize,
            chunkSize: 5 * 1024 * 1024
        })

        if (result.success) {
            item.status = 'completed'
            item.progress = 100
            item.downloadPath = result.filePath
            createMessage(getI18nPath('downloadComplete', { name: item.fileName }))
        } else {
            item.status = 'error'
            createMessage(getI18nPath('downloadError'))
        }
    } catch (error) {
        console.error('下载失败:', error)
        item.status = 'error'
        createMessage(getI18nPath('downloadError'))
    } finally {
        saveDownloadList()
    }
}

// 暂停下载
const handlePause = async (item) => {
    // 先立即更新 UI 状态，提供即时反馈
    const previousStatus = item.status
    item.status = 'paused'
    saveDownloadList()
    
    try {
        const result = await ipcRenderer.invoke('cloud-storage-pause-download', item.downloadId)
        if (!result.success) {
            // 如果失败，恢复之前的状态
            item.status = previousStatus
            saveDownloadList()
            createMessage(getI18nPath('pauseFailed'))
        }
    } catch (error) {
        console.error('暂停下载失败:', error)
        // 恢复之前的状态
        item.status = previousStatus
        saveDownloadList()
        createMessage(getI18nPath('pauseFailed'))
    }
}

// 继续下载
const handleResume = async (item) => {
    // 先立即更新 UI 状态，提供即时反馈
    const previousStatus = item.status
    item.status = 'downloading'
    saveDownloadList()
    
    try {
        const result = await ipcRenderer.invoke('cloud-storage-resume-download', item.downloadId)
        if (!result.success) {
            // 如果失败，恢复之前的状态
            item.status = previousStatus
            saveDownloadList()
            createMessage(getI18nPath('resumeFailed'))
        }
    } catch (error) {
        console.error('继续下载失败:', error)
        // 恢复之前的状态
        item.status = previousStatus
        saveDownloadList()
        createMessage(getI18nPath('resumeFailed'))
    }
}

// 删除下载
const handleDelete = async (item) => {
    try {
        await ElMessageBox.confirm(
            getI18nPath('deleteConfirm', { name: item.fileName }),
            getI18nPath('warning'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning'
            }
        )

        // 如果正在下载，先取消
        if (item.status === 'downloading') {
            await ipcRenderer.invoke('cloud-storage-cancel-download', item.downloadId)
        }

        const index = downloadList.value.findIndex(d => d.downloadId === item.downloadId)
        if (index > -1) {
            downloadList.value.splice(index, 1)
            saveDownloadList()
        }
    } catch (error) {
        if (error === 'cancel') return
        console.error('删除失败:', error)
    }
}

// 打开文件夹
const handleOpenFolder = async (item) => {
    if (item.downloadPath) {
        await ipcRenderer.invoke('show-item-in-folder', item.downloadPath)
    }
}

// 清除已完成
const handleClearCompleted = () => {
    downloadList.value = downloadList.value.filter(item => item.status !== 'completed')
    saveDownloadList()
}

// 清除全部
const handleClearAll = async () => {
    try {
        await ElMessageBox.confirm(
            getI18nPath('clearAllConfirm'),
            getI18nPath('warning'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning'
            }
        )

        // 取消所有正在下载的任务
        const downloadingItems = downloadList.value.filter(item => item.status === 'downloading')
        for (const item of downloadingItems) {
            await ipcRenderer.invoke('cancel-download', item.id)
        }

        downloadList.value = []
        saveDownloadList()
    } catch (error) {
        if (error === 'cancel') return
        console.error('清除失败:', error)
    }
}

// 监听下载进度更新
const handleDownloadProgress = (event, data) => {
    const item = downloadList.value.find(d => d.downloadId === data.downloadId)
    if (item) {
        item.progress = Math.floor(data.progress || 0)
        item.speed = data.speed || 0
        if (item.status !== 'downloading') {
            item.status = 'downloading'
        }
        // 实时保存进度
        saveDownloadList()
    }
}

// 监听下载完成
const handleDownloadComplete = (event, data) => {
    const item = downloadList.value.find(d => d.downloadId === data.downloadId)
    if (item) {
        item.status = 'completed'
        item.progress = 100
        item.downloadPath = data.filePath
        saveDownloadList()
        createMessage(getI18nPath('downloadComplete', { name: item.fileName }))
    }
}

// 监听下载错误
const handleDownloadError = (event, data) => {
    const item = downloadList.value.find(d => d.downloadId === data.downloadId)
    if (item) {
        item.status = 'error'
        saveDownloadList()
        createMessage(getI18nPath('downloadError'))
    }
}

// 格式化文件大小
const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i]
}

// 格式化速度
const formatSpeed = (bytesPerSecond) => {
    if (!bytesPerSecond || bytesPerSecond === 0) return '0 B/s'
    return formatFileSize(bytesPerSecond) + '/s'
}

// 获取进度条状态
const getProgressStatus = (status) => {
    if (status === 'error') return 'exception'
    if (status === 'completed') return 'success'
    return ''
}

// 暴露方法给父组件
defineExpose({
    addDownload
})

onMounted(() => {
    loadDownloadList()
    // 监听下载进度
    ipcRenderer.on('cloud-storage-download-progress', handleDownloadProgress)
    // 监听下载完成
    ipcRenderer.on('cloud-storage-download-complete', handleDownloadComplete)
    // 监听下载错误
    ipcRenderer.on('cloud-storage-download-error', handleDownloadError)
})

onBeforeUnmount(() => {
    ipcRenderer.removeListener('cloud-storage-download-progress', handleDownloadProgress)
    ipcRenderer.removeListener('cloud-storage-download-complete', handleDownloadComplete)
    ipcRenderer.removeListener('cloud-storage-download-error', handleDownloadError)
})

// 监听列表变化
watch(downloadList, () => {
    saveDownloadList()
}, { deep: true })
</script>

<style lang="less" scoped>
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.download-container {
    height: 100%;
    display: flex;
    flex-direction: column;

    .empty-state {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: #909399;

        .empty-icon {
            font-size: 64px;
            margin-bottom: 16px;
        }

        .empty-text {
            font-size: 14px;
        }
    }

    .download-list {
        flex: 1;
        overflow-y: auto;

        .download-item {
            display: flex;
            align-items: flex-start;
            padding: 16px;
            border-bottom: 1px solid #f0f0f0;
            transition: background-color 0.2s;

            &:hover {
                background-color: #f5f7fa;
            }

            &.download-error {
                background-color: #fef0f0;
            }

            .file-icon {
                flex-shrink: 0;
                margin-right: 12px;
                width: 32px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;

                img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                }
            }

            .file-info {
                flex: 1;
                min-width: 0;

                .file-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: #303133;
                    margin-bottom: 4px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .file-meta {
                    font-size: 12px;
                    color: #909399;
                    margin-bottom: 8px;
                    display: flex;
                    gap: 12px;
                }

                .status-text {
                    font-size: 12px;
                    color: #606266;
                    margin-top: 4px;

                    .success-text {
                        color: #67c23a;
                    }

                    .error-text {
                        color: #f56c6c;
                    }
                }
            }

            .file-actions {
                flex-shrink: 0;
                display: flex;
                gap: 4px;
                margin-left: 8px;

                :deep(.el-button) {
                    font-size: 16px;
                    padding: 2px;
                    
                    &.is-link {
                        padding: 2px;
                    }
                }
            }
        }
    }
}

.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}

:deep(.el-progress__text) {
    display: none;
}
</style>
