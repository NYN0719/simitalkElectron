<template>
    <el-dialog v-model="visible" :title="getI18nPath('uploadFiles')" width="500px" @closed="handleClosed">
        <el-upload drag multiple :auto-upload="false" :on-change="handleFileChange" :file-list="fileList">
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">
                {{ getI18nPath('dragOrClick') }}
            </div>
        </el-upload>
        <template #footer>
            <el-button @click="handleCancel">
                {{ getI18nPath('cancel') }}
            </el-button>
            <el-button type="primary" @click="handleConfirm">
                {{ getI18nPath('confirm') }}
            </el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { UploadFilled } from '@element-plus/icons-vue'
import { createMessage } from '@/common/plugins/globalMessage'
import useI18nPath from '@/hook/useI18n'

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
        type: String,
        default: null
    }
})

// Emits
const emit = defineEmits(['update:modelValue', 'confirm'])

// 响应式数据
const fileList = ref([])

// 计算属性
const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

// 处理文件选择
const handleFileChange = (file, files) => {
    fileList.value = files
}

// 处理取消
const handleCancel = () => {
    visible.value = false
}

// 处理确认
const handleConfirm = async () => {
    if (fileList.value.length === 0) {
        createMessage(getI18nPath('selectFiles'))
        return
    }

    try {
        // TODO: 实现文件上传逻辑
        emit('confirm', {
            files: fileList.value,
            spaceType: props.spaceType,
            parentId: props.currentFolderId
        })
        
        createMessage(getI18nPath('uploadSuccess'))
        visible.value = false
    } catch (error) {
        console.error('上传失败:', error)
        createMessage(getI18nPath('uploadError'))
    }
}

// 对话框关闭后清空文件列表
const handleClosed = () => {
    fileList.value = []
}
</script>

<style lang="less" scoped>
:deep(.el-upload-dragger) {
    padding: 40px;
}
</style>
