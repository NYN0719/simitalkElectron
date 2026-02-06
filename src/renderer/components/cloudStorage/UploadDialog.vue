<template>
    <el-dialog v-model="visible" :title="getI18nPath('uploadFiles')" width="600px" @closed="handleClosed" :close-on-click-modal="false">
        <el-upload 
            drag 
            :auto-upload="false" 
            :on-change="handleFileChange" 
            :file-list="fileList"
            :show-file-list="false"
            :limit="1"
        >
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">
                {{ getI18nPath('dragOrClick') }}
            </div>
        </el-upload>

        <!-- 文件信息 -->
        <div v-if="currentFile" class="file-info-box">
            <div class="file-info">
                <span class="file-name">{{ currentFile.name }}</span>
                <span class="file-size">{{ formatFileSize(currentFile.size) }}</span>
            </div>
            <div class="file-actions">
                <el-progress 
                    v-if="uploadProgress !== null" 
                    :percentage="uploadProgress" 
                    :status="uploadStatus"
                />
                <el-button 
                    v-if="uploadProgress === null" 
                    link 
                    type="danger" 
                    @click="removeFile"
                >
                    {{ getI18nPath('remove') }}
                </el-button>
            </div>
        </div>

        <template #footer>
            <el-button @click="handleCancel">
                {{ getI18nPath('cancel') }}
            </el-button>
            <el-button type="primary" @click="handleConfirm" :loading="uploading">
                {{ uploading ? getI18nPath('uploading') : getI18nPath('confirm') }}
            </el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { UploadFilled } from '@element-plus/icons-vue'
import { createMessage } from '@/common/plugins/globalMessage'
import useI18nPath from '@/hook/useI18n'
import { useAsyncData } from '@/api'

const { ipcRenderer } = window.electron
const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    spaceType: {
        type: Number,
        default: 1
    },
    currentFolderId: {
        type: [String, Number],
        default: null
    },
    groupId: {
        type: [String, Number],
        default: null // 群空间需要传入 groupId
    }
})

// Emits
const emit = defineEmits(['update:modelValue', 'confirm'])

// 响应式数据
const fileList = ref([])
const currentFile = ref(null)
const uploading = ref(false)
const uploadProgress = ref(null)
const uploadStatus = ref('')

// 计算属性
const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

// 格式化文件大小
const formatFileSize = (bytes) => {
    if (!bytes) return '0B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return (bytes / Math.pow(k, i)).toFixed(1) + sizes[i]
}

// 处理文件选择
const handleFileChange = (file, files) => {
    // 检查是否为文件夹（通过检查 raw.type 为空且 size 为 0 或者检查 raw.path）
    if (file.raw) {
        // 如果是文件夹，raw.type 通常为空字符串，且可能没有有效的文件内容
        const isFolder = file.raw.isDirectory || (file.raw.type === '' && file.raw.size === 0) 
        
        if (isFolder) {
            createMessage(getI18nPath('folderUploadNotSupported'))
            return
        }
    }
    
    // 只保留最新选择的文件
    fileList.value = files.slice(-1)
    currentFile.value = file
}

// 移除文件
const removeFile = () => {
    fileList.value = []
    currentFile.value = null
    uploadProgress.value = null
    uploadStatus.value = ''
}

// 处理取消
const handleCancel = () => {
    if (uploading.value) {
        createMessage(getI18nPath('uploadingCannotClose'))
        return
    }
    visible.value = false
}

// 处理确认上传
const handleConfirm = async () => {
    if (!currentFile.value) {
        createMessage(getI18nPath('selectFiles'))
        return
    }

    uploading.value = true
    uploadProgress.value = 0
    uploadStatus.value = ''

    try {
        await uploadSingleFile(currentFile.value)
        createMessage(getI18nPath('uploadSuccess'))
        // 触发刷新列表
        emit('confirm')
        visible.value = false
    } catch (error) {
        console.error('上传失败:', error)
        createMessage(getI18nPath('uploadError'))
        uploadStatus.value = 'exception'
    } finally {
        uploading.value = false
    }
}

// 上传单个文件
const uploadSingleFile = async (file) => {
    const uploadId = `${file.uid}_${Date.now()}`
    
    try {
        // 调用主进程上传文件
        const result = await ipcRenderer.invoke('upload-cloud-storage-file', {
            uploadId,
            filePath: file.raw.path,
            fileName: file.name,
            chunkSize: 5 * 1024 * 1024
        })

        if (result.success) {
            uploadStatus.value = 'success'
            uploadProgress.value = 100

            // 调用保存文件信息接口
            await saveFileInfo(file, result.uploadUrl)
        } else {
            uploadStatus.value = 'exception'
            throw new Error(result.error || '上传失败')
        }
    } catch (error) {
        uploadStatus.value = 'exception'
        throw error
    }
}

// 保存文件信息到数据库
const saveFileInfo = async (file, fileUrl) => {
    try {
        const params = {
            spaceType: props.spaceType,
            fileName: file.name,
            fileSize: file.size,
            nodeType: 1, // 1表示文件
            fileUrl: fileUrl
        }

        // 如果在子文件夹中，添加 parentId
        if (props.currentFolderId) {
            params.parentId = props.currentFolderId
        }
        if(props.spaceType ===4 && props.groupId){
            params.groupId = props.groupId
        }

        const result = await useAsyncData('saveFileInfo', params)
        
        if (result && result.resultCode === '200') {
            console.log(`文件 ${file.name} 信息保存成功`)
        } else {
            console.error(`文件 ${file.name} 信息保存失败:`, result?.resultDesc)
        }
    } catch (error) {
        console.error(`保存文件 ${file.name} 信息失败:`, error)
    }
}

// 监听上传进度
const handleUploadProgress = (event, data) => {
    if (currentFile.value && data.uploadId.startsWith(currentFile.value.uid)) {
        uploadProgress.value = data.progress
    }
}

// 监听上传完成
const handleUploadComplete = (event, data) => {
    console.log('上传完成:', data)
}

// 监听上传错误
const handleUploadError = (event, data) => {
    console.error('上传错误:', data)
}

// 注册IPC监听器
ipcRenderer.on('cloud-storage-upload-progress', handleUploadProgress)
ipcRenderer.on('cloud-storage-upload-complete', handleUploadComplete)
ipcRenderer.on('cloud-storage-upload-error', handleUploadError)

// 对话框关闭后清空文件列表
const handleClosed = () => {
    if (uploading.value) {
        createMessage(getI18nPath('uploadingCannotClose'))
        return
    }
    fileList.value = []
    currentFile.value = null
    uploadProgress.value = null
    uploadStatus.value = ''
}

// 组件卸载时移除监听器
onBeforeUnmount(() => {
    ipcRenderer.removeListener('cloud-storage-upload-progress', handleUploadProgress)
    ipcRenderer.removeListener('cloud-storage-upload-complete', handleUploadComplete)
    ipcRenderer.removeListener('cloud-storage-upload-error', handleUploadError)
})
</script>

<style lang="less" scoped>
:deep(.el-upload-dragger) {
    padding: 40px;
}

.file-info-box {
    margin-top: 20px;
    padding: 16px;
    border: 1px solid #EBEEF5;
    border-radius: 4px;
    background-color: #F5F7FA;

    .file-info {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 12px;

        .file-name {
            font-size: 14px;
            color: #333;
            font-weight: 500;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .file-size {
            font-size: 12px;
            color: #999;
        }
    }

    .file-actions {
        display: flex;
        align-items: center;
        gap: 10px;

        .el-progress {
            flex: 1;
        }
    }
}
</style>