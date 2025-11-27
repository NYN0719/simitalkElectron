<script setup>
import { computed, reactive, ref, watch, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, InfoFilled, Close } from '@element-plus/icons-vue'
import { useAsyncData } from '@/api'

const props = defineProps({
  mode: {
    type: String,
    default: 'create' // create | edit
  },
  initialData: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['submit', 'cancel'])

const formRef = ref(null)
const createDefaultFormState = () => ({
  id: null,
  headUrl: '',
  name: '',
  introduction: '',
  description: '',
  officialWebsiteIcon: '',
  officialWebsiteUrl: '',
  officialWebsiteSwitch: 0,
  communityStatus: 1
})

const formModel = reactive(createDefaultFormState())
const isSubmitting = ref(false)
const showRulesDialog = ref(false)
const statusOptions = [
  { label: '草稿', value: 0 },
  { label: '上线', value: 1 }
]

const isCreateMode = computed(() => props.mode === 'create')
const DRAFT_STORAGE_KEY = 'communitiyDraft'

const toPlainObject = (value) => JSON.parse(JSON.stringify(value || {}))

const normalizeDraftData = (draft) => {
  if (!draft) return null
  if (typeof draft === 'string') {
    const trimmed = draft.trim()
    if (!trimmed) return null
    try {
      const parsed = JSON.parse(trimmed)
      return typeof parsed === 'object' && parsed ? parsed : null
    } catch (error) {
      console.error('解析社区草稿失败:', error)
      return null
    }
  }
  if (typeof draft === 'object') {
    return draft
  }
  return null
}

const getDraftFromStore = async () => {
  if (typeof window === 'undefined' || typeof window.api?.getUserStore !== 'function') return null
  try {
    const draft = await window.api.getUserStore(DRAFT_STORAGE_KEY)
    return normalizeDraftData(draft)
  } catch (error) {
    console.error('读取社区草稿失败:', error)
    return null
  }
}

const saveDraftToStore = async (data) => {
  if (typeof window === 'undefined' || typeof window.api?.setUserStore !== 'function') {
    throw new Error('草稿存储功能不可用')
  }
  const plain = toPlainObject(data)
  await window.api.setUserStore(DRAFT_STORAGE_KEY, plain)
}

const clearDraftStore = async () => {
  if (typeof window === 'undefined' || typeof window.api?.setUserStore !== 'function') return
  await window.api.setUserStore(DRAFT_STORAGE_KEY, null)
}

const loadDraftIfNeeded = async () => {
  if (!isCreateMode.value) return null
  const draft = await getDraftFromStore()
  if (draft && Object.keys(draft).length) {
    Object.assign(formModel, createDefaultFormState(), draft)
    return draft
  }
  return null
}

const validateWebsiteUrl = (rule, value, callback) => {
  const trimmedValue = (value || '').trim()
  if (!trimmedValue) {
    if (formModel.officialWebsiteSwitch === 1) {
      callback(new Error('请输入官网地址'))
    } else {
      callback()
    }
    return
  }
  const urlPattern = /^(https?:\/\/)[\w.-]+(?:\.[\w\.-]+)+(?:[^\s]*)$/i
  if (!urlPattern.test(trimmedValue)) {
    callback(new Error('请输入有效的网址，例如 https://example.com'))
  } else {
    callback()
  }
}

const validateWebsiteIcon = (rule, value, callback) => {
  if (formModel.officialWebsiteSwitch === 1 && !value) {
    callback(new Error('请上传官网图标'))
  } else {
    callback()
  }
}

const rules = {
  headUrl: [{ required: true, message: '请上传社区头像', trigger: 'change' }],
  name: [
    { required: true, message: '请输入社区名称', trigger: 'blur' },
    { min: 1, max: 20, message: '不超过20个字符', trigger: 'blur' }
  ],
  officialWebsiteIcon: [{ validator: validateWebsiteIcon, trigger: 'change' }],
  officialWebsiteUrl: [{ validator: validateWebsiteUrl, trigger: ['blur', 'change'] }],
  introduction: [
    { required: true, message: '请输入社区简介', trigger: 'blur' },
    { min: 1, max: 500, message: '不超过500个字符', trigger: 'blur' }
  ],
  communityStatus: [{ required: true, message: '请选择社区状态', trigger: 'change' }]
}

const resetForm = () => {
  Object.assign(formModel, createDefaultFormState())
}

watch(
  () => props.initialData,
  async (next) => {
    if (next && Object.keys(next).length) {
      Object.assign(formModel, createDefaultFormState(), next)
    } else {
      resetForm()
      await loadDraftIfNeeded()
    }
  },
  { immediate: true, deep: true }
)

watch(
  () => formModel.officialWebsiteSwitch,
  () => {
    nextTick(() => {
      formRef.value?.validateField?.(['officialWebsiteIcon', 'officialWebsiteUrl'])
    })
  }
)

onMounted(() => {
  if (isCreateMode.value && (!props.initialData || !Object.keys(props.initialData).length)) {
    loadDraftIfNeeded()
  }
})

const handleUpload = async (uploadFile, key) => {
  if (!uploadFile || !uploadFile.raw) return
  const rawFile = uploadFile.raw
  let tempUrl = ''
  try {
    const filePath = rawFile.path || URL.createObjectURL(rawFile)
    tempUrl = filePath
    const result = await window.api.uploadImage({
      filePath,
      fileName: rawFile.name
    })
    if (result?.uploadUrl) {
      formModel[key] = result.uploadUrl
      formRef.value?.clearValidate?.(key)
    } else {
      throw new Error('上传结果缺少链接')
    }
  } catch (err) {
    console.error(err)
    ElMessage.error('图片上传失败，请重试')
  } finally {
    if (!rawFile.path && tempUrl) {
      URL.revokeObjectURL(tempUrl)
    }
  }
}

const handleAvatarChange = (file) => handleUpload(file, 'headUrl')
const handleLogoChange = (file) => handleUpload(file, 'officialWebsiteIcon')

const handleRemoveImage = (key) => {
  formModel[key] = ''
  nextTick(() => {
    formRef.value?.validateField?.(key)
  })
}

const handleSubmit = () => {
  if (!formRef.value || isSubmitting.value) return
  formRef.value.validate(async (valid) => {
    if (!valid) return
    const payload = {
      id: formModel.id,
      name: formModel.name,
      headUrl: formModel.headUrl,
      introduction: formModel.introduction,
      description: formModel.description,
      officialWebsiteSwitch: formModel.officialWebsiteSwitch,
      officialWebsiteIcon: formModel.officialWebsiteIcon,
      officialWebsiteUrl: formModel.officialWebsiteUrl,
      communityStatus: formModel.communityStatus
    }
    const plainPayload = toPlainObject(payload)

    if (
      isCreateMode.value &&
      !formModel.id &&
      Number(formModel.communityStatus) === 0
    ) {
      try {
        isSubmitting.value = true
        await saveDraftToStore(plainPayload)
        ElMessage.success('草稿已保存')
      } catch (error) {
        console.error(error)
        ElMessage.error(error?.message || '草稿保存失败，请重试')
      } finally {
        isSubmitting.value = false
      }
      return
    }

    try {
      isSubmitting.value = true
      const apiName = formModel.id ? 'updateCommunity' : 'createCommunity'
      const { data } = await useAsyncData(apiName, payload)
      if (data?.resultCode === '200') {
        ElMessage.success(formModel.id ? '保存成功' : '社区创建成功')
        emit('submit', { ...payload, id: data.content?.data?.id || formModel.id })
        if (!formModel.id) {
          resetForm()
        }
        if (Number(formModel.communityStatus) === 1 && isCreateMode.value) {
          await clearDraftStore()
        }
      } else {
        throw new Error(data?.resultMsg || '创建社区失败')
      }
    } catch (error) {
      console.error(error)
      ElMessage.error(error?.message || '创建社区失败，请重试')
    } finally {
      isSubmitting.value = false
    }
  })
}

const handleCancel = () => {
  resetForm()
  emit('cancel')
}
</script>

<template>
  <div class="community-form">
    <div class="community-form__title-row">
      <div class="community-form__title-wrap">
        <h2 class="community-form__title">{{ mode === 'create' ? '创建社区' : '编辑社区' }}</h2>
        <el-icon class="title-info-icon"  @click="showRulesDialog = true">
            <InfoFilled />
        </el-icon>
      </div>
    </div>
    <div class="community-form__container">
      <el-form
        ref="formRef"
        :model="formModel"
        :rules="rules"
        label-position="top"
        class="community-form__body"
      >
        <el-form-item label="上传社区头像" prop="headUrl" required>
          <el-upload
            class="upload-block"
            :show-file-list="false"
            :auto-upload="false"
            accept="image/*"
            @change="handleAvatarChange"
          >
            <div class="upload-block__content" :class="{ 'has-image': formModel.headUrl }">
              <template v-if="formModel.headUrl">
                <el-image
                  :src="formModel.headUrl"
                  :preview-src-list="[formModel.headUrl]"
                  fit="cover"
                  @click.stop
                />
              </template>
              <Plus v-else class="upload-plus" />
            </div>
            <span v-if="formModel.headUrl" class="upload-remove" @click.stop="handleRemoveImage('headUrl')">
              <el-icon><Close /></el-icon>
            </span>
          </el-upload>
        </el-form-item>

      <el-form-item label="社区名称" prop="name" required>
        <el-input v-model="formModel.name" maxlength="20" show-word-limit placeholder="请输入社区名称" />
      </el-form-item>

        <el-form-item label="社区简介" prop="introduction" required>
          <el-input
            v-model="formModel.introduction"
            type="textarea"
            maxlength="500"
            :rows="5"
            show-word-limit
            placeholder="请填写社区简介"
          />
        </el-form-item>

        <el-form-item label="官网图标" prop="officialWebsiteIcon">
          <el-upload
            class="upload-block"
            :show-file-list="false"
            :auto-upload="false"
            accept="image/*"
            @change="handleLogoChange"
          >
            <div class="upload-block__content" :class="{ 'has-image': formModel.officialWebsiteIcon }">
              <template v-if="formModel.officialWebsiteIcon">
                <el-image
                  :src="formModel.officialWebsiteIcon"
                  :preview-src-list="[formModel.officialWebsiteIcon]"
                  fit="cover"
                  @click.stop
                />
              </template>
              <Plus v-else class="upload-plus" />
            </div>
            <span v-if="formModel.officialWebsiteIcon" class="upload-remove" @click.stop="handleRemoveImage('officialWebsiteIcon')">
              <el-icon><Close /></el-icon>
            </span>
          </el-upload>
        </el-form-item>

        <el-form-item label="官网地址" prop="officialWebsiteUrl">
          <el-input
            v-model="formModel.officialWebsiteUrl"
            maxlength="100"
            placeholder="可选，请输入官网地址"
          />
        </el-form-item>

        <el-form-item label="官网开关" prop="officialWebsiteSwitch">
          <el-switch
            v-model="formModel.officialWebsiteSwitch"
            :active-value="1"
            :inactive-value="0"
            active-text="显示"
            inactive-text="隐藏"
          />
        </el-form-item>

        <el-form-item prop="communityStatus" required>
          <template #label>
            <span class="form-label-with-tip">
              社区状态
              <el-tooltip
                effect="dark"
                content="状态管理功能让您可以在发布时选择内容为仅自己可见的草稿或对外公开的正式版本"
                placement="right"
              >
                <el-icon class="info-icon">
                  <InfoFilled />
                </el-icon>
              </el-tooltip>
            </span>
          </template>
          <el-select v-model="formModel.communityStatus" placeholder="请选择社区状态" 
           :disabled="mode === 'edit'"
          >
            <el-option
              v-for="option in statusOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="项目说明" prop="description">
          <el-input
            v-model="formModel.description"
            type="textarea"
            maxlength="100"
            :rows="4"
            show-word-limit
            placeholder="选填（提供官网或项目说明）"
          />
        </el-form-item>
      </el-form>

      <div class="community-form__actions">
        <el-button @click="handleCancel" >取消</el-button>
        <el-button type="primary" :loading="isSubmitting" :disabled="isSubmitting" @click="handleSubmit">
          {{ mode === 'create' ? '创建社区' : '保存修改' }}
        </el-button>
      </div>
    </div>
    <el-dialog
      v-model="showRulesDialog"
      width="320px"
      :show-close="false"
      class="rules-dialog"
    >
      <div class="rules-dialog__content">
        <h3>创建社区</h3>
        <p>这里可以帮助您快速创建想要创建的社区，您可以自主运营及管理您的社区。</p>
        <el-button type="primary" class="rules-dialog__button" @click="showRulesDialog = false">
          我知道了
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="less">
.community-form {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  margin: 0 auto;
  .community-form__container {
    width:60%;
  }
}

.community-form__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f2f7;
}

.community-form__title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.community-form__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.title-info-icon {
  font-size: 20px;
  color: #8a8fa3;
  cursor: pointer;
  transition: color 0.2s;
}

.title-info-icon:hover {
  color: #1e80ff;
}

.community-form__body {
  margin-top: 24px;
}

.community-form :deep(.el-form-item__label) {
  color: #000;
}

.upload-block {
  width: 100px;
  height: 100px;
  position: relative;
}

.upload-block__content {
  width: 100px;
  height: 100px;
  border: 1px dashed #d9dbe8;
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.06);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fcfcff;
  overflow: hidden;
  position: relative;
}

.upload-block__content img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-block__content :deep(.el-image) {
  width: 100px;
  height: 100px;
}

.upload-block__content.has-image {
  border-color: #d9dbe8;
}

.upload-remove {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid #b1b1b1;
  background: rgba(92, 92, 92, 0.8);
  color: #fff;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(83, 83, 83, 0.15);
  transition: background 0.2s, transform 0.2s;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}

.upload-remove:hover {
  background: rgba(0, 0, 0, 0.879);
  transform: scale(1.05);
}

.upload-plus {
  width: 50%;
  color: #c5c8d7;
}

.name-warning {
  margin-top: 8px;
  padding: 6px 12px;
  background: #1b1d29;
  color: #fff;
  border-radius: 999px;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
}

.community-form__actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
}

.community-form__actions .el-button {
  min-width: 100px;
}

.form-label-with-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
  color: #1b1d29;
}

.info-icon {
  font-size: 16px;
  color: #9095a7;
  cursor: pointer;
  transition: color 0.2s;
}

.info-icon:hover {
  color: #1e80ff;
}

.rules-dialog :deep(.el-dialog__body) {
  padding: 24px;
}

.rules-dialog__content {
  text-align: center;
}

.rules-dialog__content h3 {
  margin: 0 0 8px;
  font-size: 20px;
  color: #1b1d29;
}

.rules-dialog__content p {
  margin: 0 0 20px;
  color: #4e5366;
  line-height: 1.6;
}

.rules-dialog__button {
  width: 160px;
}


</style>

