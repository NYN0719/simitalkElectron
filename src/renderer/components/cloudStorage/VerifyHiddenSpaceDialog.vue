<template>
    <el-dialog
        v-model="visible"
        :title="getI18nPath('inputAccessPassword')"
        width="480px"
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        @close="handleClose"
    >
        <div class="verify-content">
            <el-form
                ref="formRef"
                :model="form"
                :rules="rules"
                label-width="0px"
                @submit.prevent
            >
                <el-form-item prop="password">
                    <el-input
                        v-model="form.password"
                        type="password"
                        :placeholder="getI18nPath('pleaseInputPassword')"
                        show-password
                        maxlength="20"
                        @keyup.enter="handleSubmit"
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
                    {{ getI18nPath('confirm') }}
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

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.verifyHiddenSpace')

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

// 表单
const formRef = ref(null)
const form = ref({
    password: ''
})

// 提交状态
const submitting = ref(false)

// 标记是否是验证成功后关闭
const closingBySuccess = ref(false)

// 验证规则
const rules = {
    password: [
        { required: true, message: getI18nPath('pleaseInputPassword'), trigger: 'blur' }
    ]
}

// 提交验证
const handleSubmit = async () => {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
        const params = {
            password: md5(form.value.password)
        }

        const result = await useAsyncData('verifyHiddenSpacePassword', params)
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('verifySuccess'))
            closingBySuccess.value = true
            visible.value = false
            emit('success')
        } else {
            createMessage(result?.resultDesc || getI18nPath('verifyError'))
        }
    } catch (error) {
        console.error('验证密码失败:', error)
        createMessage(getI18nPath('verifyError'))
    } finally {
        submitting.value = false
    }
}

// 关闭对话框
const handleClose = () => {
    // 如果是验证成功后关闭，不触发 cancel 事件
    if (closingBySuccess.value) {
        closingBySuccess.value = false
        return
    }
    visible.value = false
    emit('cancel')
}

// 重置表单
const resetForm = () => {
    form.value = {
        password: ''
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
.verify-content {
    padding: 20px 0;
}

.dialog-footer {
    display: flex;
    justify-content: center;
    gap: 12px;
}

:deep(.el-input__inner) {
    height: 40px;
}
</style>
