<template>
    <el-dialog :model-value="modelValue" :title="getI18nPath('rename')" width="400px" @update:model-value="handleClose">
        <el-input 
            v-model="newName" 
            :placeholder="getI18nPath('enterNewName')" 
            @keyup.enter="handleConfirm" 
        />
        <template #footer>
            <el-button @click="handleClose">
                {{ getI18nPath('cancel') }}
            </el-button>
            <el-button type="primary" @click="handleConfirm">
                {{ getI18nPath('confirm') }}
            </el-button>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import useI18nPath from '@/hook/useI18n'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    defaultName: {
        type: String,
        default: ''
    }
})

// Emits
const emit = defineEmits(['update:modelValue', 'confirm'])

// 响应式数据
const newName = ref('')

// 监听对话框打开，设置默认名称
watch(() => props.modelValue, (newVal) => {
    if (newVal) {
        newName.value = props.defaultName
    }
})

// 处理关闭
const handleClose = () => {
    emit('update:modelValue', false)
}

// 处理确认
const handleConfirm = () => {
    emit('confirm', newName.value)
}
</script>
