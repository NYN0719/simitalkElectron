<template>
    <el-dialog
        v-model="visible"
        :title="currentStep === 1 ? getI18nPath('inputPassword') : getI18nPath('questionVerification')"
        width="480px"
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        @close="handleClose"
    >
        <!-- 第一步：输入密码 -->
        <div v-if="currentStep === 1" class="step-content">
            <div class="step-desc">{{ getI18nPath('passwordDesc') }}</div>
            
            <el-form
                ref="passwordFormRef"
                :model="passwordForm"
                :rules="passwordRules"
                label-width="90px"
            >
                <el-form-item :label="getI18nPath('inputPassword')" prop="password">
                    <el-input
                        v-model="passwordForm.password"
                        type="password"
                        :placeholder="getI18nPath('pleaseInputPassword')"
                        show-password
                        maxlength="20"
                    />
                </el-form-item>
                
                <el-form-item :label="getI18nPath('confirmPassword')" prop="confirmPassword">
                    <el-input
                        v-model="passwordForm.confirmPassword"
                        type="password"
                        :placeholder="getI18nPath('pleaseConfirmPassword')"
                        show-password
                        maxlength="20"
                    />
                </el-form-item>
            </el-form>
        </div>

        <!-- 第二步：问答验证 -->
        <div v-if="currentStep === 2" class="step-content">
            <div class="step-desc">{{ getI18nPath('questionDesc') }}</div>
            
            <el-form
                ref="questionFormRef"
                :model="questionForm"
                :rules="questionRules"
                label-width="90px"
            >
                <el-form-item :label="getI18nPath('question')" prop="question">
                    <el-input
                        v-model="questionForm.question"
                        :placeholder="getI18nPath('pleaseInputQuestion')"
                        maxlength="50"
                    />
                </el-form-item>
                
                <el-form-item :label="getI18nPath('answer')" prop="answer">
                    <el-input
                        v-model="questionForm.answer"
                        :placeholder="getI18nPath('pleaseInputAnswer')"
                        maxlength="50"
                    />
                </el-form-item>
            </el-form>
        </div>

        <template #footer>
            <div class="dialog-footer">
                <el-button v-if="currentStep === 1" @click="handleClose">
                    {{ getI18nPath('cancel') }}
                </el-button>
                <el-button v-if="currentStep === 1" type="primary" @click="handleNextStep">
                    {{ getI18nPath('nextStep') }}
                </el-button>
                
                <el-button v-if="currentStep === 2" @click="handleClose">
                    {{ getI18nPath('cancel') }}
                </el-button>
                <el-button v-if="currentStep === 2" type="primary" :loading="submitting" @click="handleSubmit">
                    {{ getI18nPath('create') }}
                </el-button>
            </div>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { md5 } from 'js-md5'
import useI18nPath from '@/hook/useI18n'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.setupHiddenSpace')

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue', 'success', 'cancel'])

const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

// 当前步骤
const currentStep = ref(1)

// 第一步：密码表单
const passwordFormRef = ref(null)
const passwordForm = ref({
    password: '',
    confirmPassword: ''
})

// 第二步：问答表单
const questionFormRef = ref(null)
const questionForm = ref({
    question: '',
    answer: ''
})

// 提交状态
const submitting = ref(false)

// 标记是否是创建成功后关闭
const closingBySuccess = ref(false)

// 密码验证规则
const validateConfirmPassword = (rule, value, callback) => {
    if (value === '') {
        callback(new Error(getI18nPath('pleaseConfirmPassword')))
    } else if (value !== passwordForm.value.password) {
        callback(new Error(getI18nPath('passwordNotMatch')))
    } else {
        callback()
    }
}

const passwordRules = {
    password: [
        { required: true, message: getI18nPath('pleaseInputPassword'), trigger: 'blur' },
        { min: 6, max: 20, message: getI18nPath('passwordLength'), trigger: 'blur' }
    ],
    confirmPassword: [
        { required: true, validator: validateConfirmPassword, trigger: 'blur' }
    ]
}

// 问答验证规则
const questionRules = {
    question: [
        { required: true, message: getI18nPath('pleaseInputQuestion'), trigger: 'blur' }
    ],
    answer: [
        { required: true, message: getI18nPath('pleaseInputAnswer'), trigger: 'blur' }
    ]
}

// 下一步
const handleNextStep = async () => {
    const valid = await passwordFormRef.value?.validate().catch(() => false)
    if (valid) {
        currentStep.value = 2
    }
}

// 上一步
const handlePrevStep = () => {
    currentStep.value = 1
}

// 提交
const handleSubmit = async () => {
    const valid = await questionFormRef.value?.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
        const params = {
            password: md5(passwordForm.value.password),
            question: questionForm.value.question,
            answer: md5(questionForm.value.answer)
        }

        const result = await useAsyncData('createHiddenSpace', params)
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('createSuccess'))
            closingBySuccess.value = true
            visible.value = false
            emit('success')
        } else {
            createMessage(result?.resultDesc || getI18nPath('createError'))
        }
    } catch (error) {
        console.error('创建隐藏空间失败:', error)
        createMessage(getI18nPath('createError'))
    } finally {
        submitting.value = false
    }
}

// 关闭对话框
const handleClose = () => {
    // 如果是创建成功后关闭，不触发 cancel 事件
    if (closingBySuccess.value) {
        closingBySuccess.value = false
        return
    }
    visible.value = false
    emit('cancel')
}

// 重置表单
const resetForm = () => {
    currentStep.value = 1
    passwordForm.value = {
        password: '',
        confirmPassword: ''
    }
    questionForm.value = {
        question: '',
        answer: ''
    }
    passwordFormRef.value?.clearValidate()
    questionFormRef.value?.clearValidate()
}

// 监听对话框关闭
watch(visible, (val) => {
    if (!val) {
        resetForm()
    }
})
</script>

<style lang="less" scoped>
.step-content {

    .step-desc {
        margin-bottom: 24px;
        font-size: 14px;
        color: #666;
        line-height: 1.6;
    }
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
