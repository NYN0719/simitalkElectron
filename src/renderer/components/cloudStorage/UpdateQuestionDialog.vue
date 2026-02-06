<template>
    <el-dialog
        v-model="visible"
        :title="getI18nPath('title')"
        width="580px"
        :close-on-click-modal="false"
        @close="handleClose"
    >
        <div class="update-content" v-loading="loading">
            <el-form
                ref="formRef"
                :model="form"
                :rules="rules"
                label-width="100px"
            >
                <el-form-item :label="getI18nPath('oldQuestion')" prop="oldQuestion">
                    <el-input
                        v-model="form.oldQuestion"
                        :placeholder="getI18nPath('loadingQuestion')"
                        disabled
                    />
                </el-form-item>

                <el-form-item :label="getI18nPath('oldAnswer')" prop="oldAnswer">
                    <el-input
                        v-model="form.oldAnswer"
                        :placeholder="getI18nPath('pleaseInputOldAnswer')"
                        maxlength="50"
                    />
                </el-form-item>
                
                <el-form-item :label="getI18nPath('newQuestion')" prop="newQuestion">
                    <el-input
                        v-model="form.newQuestion"
                        :placeholder="getI18nPath('pleaseInputNewQuestion')"
                        maxlength="50"
                    />
                </el-form-item>
                
                <el-form-item :label="getI18nPath('newAnswer')" prop="newAnswer">
                    <el-input
                        v-model="form.newAnswer"
                        :placeholder="getI18nPath('pleaseInputNewAnswer')"
                        maxlength="50"
                    />
                </el-form-item>
            </el-form>
        </div>

        <template #footer>
            <div class="dialog-footer">
                <el-button @click="handleClose">
                    {{ getI18nPath('cancel') }}
                </el-button>
                <el-button type="primary" :loading="submitting" @click="handleSubmit">
                    {{ getI18nPath('save') }}
                </el-button>
            </div>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import useI18nPath from '@/hook/useI18n'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'
import { md5 } from 'js-md5'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.updateQuestion')

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue', 'success'])

const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

// 表单
const formRef = ref(null)
const form = ref({
    oldQuestion: '',
    oldAnswer: '',
    newQuestion: '',
    newAnswer: ''
})

// 加载和提交状态
const loading = ref(false)
const submitting = ref(false)

// 验证规则
const rules = {
    oldAnswer: [
        { required: true, message: getI18nPath('pleaseInputOldAnswer'), trigger: 'blur' }
    ],
    newQuestion: [
        { required: true, message: getI18nPath('pleaseInputNewQuestion'), trigger: 'blur' }
    ],
    newAnswer: [
        { required: true, message: getI18nPath('pleaseInputNewAnswer'), trigger: 'blur' }
    ]
}

// 加载当前问题
const loadQuestion = async () => {
    loading.value = true
    try {
        const result = await useAsyncData('queryHiddenSpaceQuestion', {})
        
        if (result && result.resultCode === '200' && result.content?.question) {
            form.value.oldQuestion = result.content.question
        } else {
            createMessage(getI18nPath('loadQuestionError'))
        }
    } catch (error) {
        console.error('加载问题失败:', error)
        createMessage(getI18nPath('loadQuestionError'))
    } finally {
        loading.value = false
    }
}

// 提交
const handleSubmit = async () => {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
        const params = {
            newQuestion: form.value.newQuestion,
            oldAnswer: md5(form.value.oldAnswer),    
            newAnswer: md5(form.value.newAnswer)
        }

        const result = await useAsyncData('updateHiddenSpaceQuestion', params)
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('updateSuccess'))
            visible.value = false
            emit('success')
        } else {
            createMessage(result?.resultDesc || getI18nPath('updateError'))
        }
    } catch (error) {
        console.error('修改问答失败:', error)
        createMessage(getI18nPath('updateError'))
    } finally {
        submitting.value = false
    }
}

// 关闭对话框
const handleClose = () => {
    visible.value = false
}

// 重置表单
const resetForm = () => {
    form.value = {
        oldQuestion: '',
        oldAnswer: '',
        newQuestion: '',
        newAnswer: ''
    }
    formRef.value?.clearValidate()
}

// 监听对话框打开
watch(visible, (val) => {
    if (val) {
        resetForm()
        loadQuestion()
    }
})
</script>

<style lang="less" scoped>
.update-content {
    padding: 20px 0;
    min-height: 200px;
}

.dialog-footer {
    display: flex;
    justify-content: center;
    gap: 12px;
}

:deep(.el-form-item__label) {
    font-weight: 500;
}

:deep(.el-input__inner) {
    height: 40px;
}
</style>
