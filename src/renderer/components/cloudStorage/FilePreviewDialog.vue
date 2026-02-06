<template>
    <el-dialog
        v-model="visible"
        :title="file?.name || ''"
        width="80%"
        :close-on-click-modal="false"
        custom-class="file-preview-dialog"
        @close="handleClose"
    >
        <div class="preview-container">
            <!-- 加载状态 -->
            <div v-if="loading" class="loading-wrapper">
                <el-icon class="is-loading">
                    <Loading />
                </el-icon>
                <div class="loading-text">{{ getI18nPath('loading') }}</div>
            </div>

            <!-- 错误提示 -->
            <div v-else-if="error" class="error-wrapper">
                <el-icon class="error-icon">
                    <WarningFilled />
                </el-icon>
                <div class="error-text">{{ error }}</div>
            </div>

            <!-- 图片预览 -->
            <div v-else-if="previewType === 'image'" class="image-preview">
                <img :src="signedFileUrl" :alt="file.name" @error="handleImageError" />
            </div>

            <!-- 视频预览 -->
            <div v-else-if="previewType === 'video'" class="video-preview">
                <video 
                    ref="videoRef"
                    :src="signedFileUrl" 
                    controls 
                    controlslist="nodownload"
                    @error="handleVideoError"
                >
                    {{ getI18nPath('videoNotSupported') }}
                </video>
            </div>

            <!-- 音频预览 -->
            <div v-else-if="previewType === 'audio'" class="audio-preview">
                <audio 
                    :src="signedFileUrl" 
                    controls 
                    controlslist="nodownload"
                    @error="handleAudioError"
                >
                    {{ getI18nPath('audioNotSupported') }}
                </audio>
            </div>

            <!-- PDF预览 -->
            <div v-else-if="previewType === 'pdf'" class="pdf-preview">
                <iframe 
                    :src="signedFileUrl" 
                    frameborder="0"
                    @error="handlePdfError"
                ></iframe>
            </div>

            <!-- 文本预览 -->
            <div v-else-if="previewType === 'text'" class="text-preview">
                <pre>{{ textContent }}</pre>
            </div>

            <!-- Office文档预览（使用微软在线预览） -->
            <div v-else-if="previewType === 'office'" class="office-preview">
                <iframe 
                    :src="officePreviewUrl" 
                    frameborder="0"
                    @error="handleOfficeError"
                ></iframe>
            </div>

            <!-- 不支持的格式 -->
            <div v-else class="unsupported-wrapper">
                <el-icon class="unsupported-icon">
                    <Document />
                </el-icon>
                <div class="unsupported-text">{{ getI18nPath('previewNotSupported') }}</div>
            </div>
        </div>

        <template #footer>
            <div class="dialog-footer">
                <el-button @click="handleClose">{{ getI18nPath('close') }}</el-button>
            </div>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Loading, WarningFilled, Document } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'

const { ipcRenderer } = window.electron
const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.filePreview')

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    file: {
        type: Object,
        default: null
    }
})

const emit = defineEmits(['update:modelValue'])

const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

const loading = ref(false)
const error = ref('')
const textContent = ref('')
const videoRef = ref(null)
const signedFileUrl = ref('')

// 文件类型映射
const FILE_TYPES = {
    image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'],
    video: ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv'],
    audio: ['mp3', 'wav', 'ogg', 'aac', 'm4a'],
    pdf: ['pdf'],
    text: ['txt', 'md', 'json', 'xml', 'js', 'css', 'html', 'log', 'csv'],
    office: ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx']
}

// 获取文件扩展名
const getFileExtension = (filename) => {
    if (!filename) return ''
    const parts = filename.split('.')
    return parts.length > 1 ? parts.pop().toLowerCase() : ''
}

// 判断预览类型
const previewType = computed(() => {
    if (!props.file) return 'unsupported'
    
    const ext = getFileExtension(props.file.name)
    
    for (const [type, extensions] of Object.entries(FILE_TYPES)) {
        if (extensions.includes(ext)) {
            return type
        }
    }
    
    return 'unsupported'
})

// 获取带签名的文件 URL（通过主进程请求并转为 Blob URL）
const getSignedUrl = async () => {
    if (!props.file?.id || !props.file?.fileUrl) {
        signedFileUrl.value = props.file?.fileUrl || ''
        return
    }
    
    loading.value = true
    
    try {
        // 获取签名信息
        const result = await useAsyncData('getCloudStorageHeadSign', {
            fileId: props.file.id
        })
        
        if (result && result.resultCode === 200 && result.content) {
            const { headers: signHeaders, url } = result.content
            
            // 使用返回的 url 或原始 url
            const fileUrl = url || props.file.fileUrl
            
            // 通过主进程请求文件
            const fileResult = await ipcRenderer.invoke('fetch-file-with-signature', {
                url: fileUrl,
                headers: signHeaders
            })
            
            if (fileResult.success) {
                // 将 base64 数据转换为 Blob
                const binaryString = atob(fileResult.data)
                const bytes = new Uint8Array(binaryString.length)
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i)
                }
                const blob = new Blob([bytes], { type: fileResult.contentType })
                
                // 创建 Blob URL
                signedFileUrl.value = URL.createObjectURL(blob)
            } else {
                throw new Error(fileResult.error || 'Failed to load file')
            }
        } else {
            // 如果获取签名失败，尝试直接使用原 URL
            signedFileUrl.value = props.file?.fileUrl || ''
        }
    } catch (error) {
        console.error('获取文件签名失败:', error)
        error.value = error.message || '获取文件失败'
        // 降级：直接使用原 URL
        signedFileUrl.value = props.file?.fileUrl || ''
    } finally {
        loading.value = false
    }
}

// Office文档在线预览URL（使用微软服务）
const officePreviewUrl = computed(() => {
    if (previewType.value !== 'office' || !signedFileUrl.value) return ''
    // 使用微软Office Online Viewer
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(signedFileUrl.value)}`
})

// 加载文本内容
const loadTextContent = async () => {
    if (!props.file?.fileUrl) return
    
    loading.value = true
    error.value = ''
    
    try {
        let fileUrl = props.file.fileUrl
        let signHeaders = []
        
        // 获取签名
        if (props.file?.id) {
            const result = await useAsyncData('getCloudStorageHeadSign', {
                fileId: props.file.id
            })
            if (result && result.resultCode === 200 && result.content) {
                signHeaders = result.content.headers || []
                // 使用返回的 url
                if (result.content.url) {
                    fileUrl = result.content.url
                }
            }
        }
        
        // 通过主进程请求文件
        const fileResult = await ipcRenderer.invoke('fetch-file-with-signature', {
            url: fileUrl,
            headers: signHeaders
        })
        
        if (fileResult.success) {
            // 将 base64 数据转换为文本
            const binaryString = atob(fileResult.data)
            textContent.value = binaryString
        } else {
            throw new Error(fileResult.error || 'Failed to load file')
        }
    } catch (err) {
        console.error('加载文本失败:', err)
        error.value = err.message || getI18nPath('loadFailed')
    } finally {
        loading.value = false
    }
}

// 错误处理
const handleImageError = () => {
    error.value = getI18nPath('imageLoadFailed')
}

const handleVideoError = () => {
    error.value = getI18nPath('videoLoadFailed')
}

const handleAudioError = () => {
    error.value = getI18nPath('audioLoadFailed')
}

const handlePdfError = () => {
    error.value = getI18nPath('pdfLoadFailed')
}

const handleOfficeError = () => {
    error.value = getI18nPath('officeLoadFailed')
}

// 关闭对话框
const handleClose = () => {
    visible.value = false
    // 停止视频播放
    if (videoRef.value) {
        videoRef.value.pause()
    }
}

// 重置状态
const resetState = () => {
    loading.value = false
    error.value = ''
    textContent.value = ''
    
    // 释放之前的 Blob URL
    if (signedFileUrl.value && signedFileUrl.value.startsWith('blob:')) {
        URL.revokeObjectURL(signedFileUrl.value)
    }
    signedFileUrl.value = ''
}

// 监听文件变化
watch(() => props.file, async (newFile) => {
    if (!newFile) return
    
    resetState()
    
    // 如果是文本文件，直接加载内容（内部会处理签名）
    if (previewType.value === 'text') {
        await loadTextContent()
    } else if (['image', 'video', 'audio', 'pdf'].includes(previewType.value)) {
        // 其他需要 Blob URL 的类型，先获取签名 URL
        await getSignedUrl()
    }
}, { immediate: true })

// 监听对话框关闭
watch(visible, (val) => {
    if (!val) {
        resetState()
    }
})
</script>

<style lang="less" scoped>
.preview-container {
    min-height: 400px;
    max-height: 70vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #f5f5f5;
    border-radius: 4px;
    overflow: hidden;

    .loading-wrapper,
    .error-wrapper,
    .unsupported-wrapper {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px;
        text-align: center;

        .is-loading {
            font-size: 48px;
            color: #409eff;
            margin-bottom: 16px;
        }

        .error-icon,
        .unsupported-icon {
            font-size: 64px;
            color: #909399;
            margin-bottom: 16px;
        }

        .error-icon {
            color: #f56c6c;
        }

        .loading-text,
        .error-text,
        .unsupported-text {
            font-size: 16px;
            color: #606266;
            margin-bottom: 24px;
        }
    }

    .image-preview {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;

        img {
            max-width: 100%;
            max-height: 70vh;
            object-fit: contain;
        }
    }

    .video-preview {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #000;

        video {
            max-width: 100%;
            max-height: 70vh;
            outline: none;
        }
    }

    .audio-preview {
        width: 100%;
        padding: 40px;
        display: flex;
        justify-content: center;

        audio {
            width: 100%;
            max-width: 600px;
            outline: none;
        }
    }

    .pdf-preview,
    .office-preview {
        width: 100%;
        height: 70vh;

        iframe {
            width: 100%;
            height: 100%;
            border: none;
        }
    }

    .text-preview {
        width: 100%;
        height: 70vh;
        overflow: auto;
        background-color: #fff;
        padding: 20px;

        pre {
            margin: 0;
            font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
            font-size: 14px;
            line-height: 1.6;
            color: #333;
            white-space: pre-wrap;
            word-wrap: break-word;
        }
    }
}

.dialog-footer {
    display: flex;
    justify-content: center;
    gap: 12px;
}

:deep(.file-preview-dialog) {
    .el-dialog__body {
        padding: 0;
    }
}
</style>
