<template>
    <el-dialog
        v-model="visible"
        :title="getI18nPath('title')"
        width="580px"
        :close-on-click-modal="false"
        @close="handleClose"
    >
        <div class="update-content">
            <div class="desc">{{ getI18nPath('desc') }}</div>
            
            <el-form
                ref="formRef"
                :model="form"
                :rules="rules"
                label-width="130px"
            >
                <el-form-item :label="getI18nPath('oldPassword')" prop="oldPassword">
                    <el-input
                        v-model="form.oldPassword"
                        type="password"
                        :placeholder="getI18nPath('pleaseInputOldPassword')"
                        show-password
                        maxlength="20"
                    />
                </el-form-item>
                
                <el-form-item :label="getI18nPath('newPassword')" prop="newPassword">
                    <el-input
                        v-model="form.newPassword"
                        type="password"
                        :placeholder="getI18nPath('pleaseInputNewPassword')"
                        show-password
                        maxlength="20"
                    />
                </el-form-item>
                
                <el-form-item :label="getI18nPath('confirmNewPassword')" prop="confirmPassword">
                    <el-input
                        v-model="form.confirmPassword"
                        type="password"
                        :placeholder="getI18nPath('pleaseConfirmNewPassword')"
                        show-password
                        maxlength="20"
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
import { md5 } from 'js-md5'
import useI18nPath from '@/hook/useI18n'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.updatePassword')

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
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
})

// 提交状态
const submitting = ref(false)

// 验证确认密码
const validateConfirmPassword = (rule, value, callback) => {
    if (value === '') {
        callback(new Error(getI18nPath('pleaseConfirmNewPassword')))
    } else if (value !== form.value.newPassword) {
        callback(new Error(getI18nPath('passwordNotMatch')))
    } else {
        callback()
    }
}

// 验证规则
const rules = {
    oldPassword: [
        { required: true, message: getI18nPath('pleaseInputOldPassword'), trigger: 'blur' }
    ],
    newPassword: [
        { required: true, message: getI18nPath('pleaseInputNewPassword'), trigger: 'blur' },
        { min: 6, max: 20, message: getI18nPath('passwordLength'), trigger: 'blur' }
    ],
    confirmPassword: [
        { required: true, validator: validateConfirmPassword, trigger: 'blur' }
    ]
}

// 提交
const handleSubmit = async () => {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
        const params = {
            oldPassword: md5(form.value.oldPassword),
            newPassword: md5(form.value.newPassword)
        }

        const result = await useAsyncData('updateHiddenSpacePassword', params)
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('updateSuccess'))
            visible.value = false
            emit('success')
        } else {
            createMessage(result?.resultDesc || getI18nPath('updateError'))
        }
    } catch (error) {
        console.error('修改密码失败:', error)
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
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
    }
    formRef.value?.clearValidate()
}

// 监听对话框关闭
watch(visible, (val) => {
    if (!val) {
        resetForm()
    }
})
</script>

<style lang="less" scoped>
.update-content {
    padding: 20px 0;

    .desc {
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
