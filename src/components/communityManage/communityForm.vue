<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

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
const formModel = reactive({
  avatar: '',
  name: '',
  description: '',
  siteLogo: '',
  website: '',
  status: 'draft'
})

const statusOptions = [
  { label: '草稿', value: 'draft' },
  { label: '已发布', value: 'published' }
]

const rules = {
  avatar: [{ required: true, message: '请上传社区头像', trigger: 'blur' }],
  name: [
    { required: true, message: '请输入社区名称', trigger: 'blur' },
    { min: 1, max: 20, message: '不超过20个字符', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入社区简介', trigger: 'blur' },
    { min: 1, max: 500, message: '不超过500个字符', trigger: 'blur' }
  ],
  siteLogo: [{ required: true, message: '请上传官网图标', trigger: 'blur' }],
  website: [
    { required: true, message: '请输入官网地址', trigger: 'blur' },
    { max: 20, message: '不超过20个字符', trigger: 'blur' }
  ],
  status: [{ required: true, message: '请选择状态管理', trigger: 'change' }]
}

const nameCount = computed(() => formModel.name?.length || 0)
const descCount = computed(() => formModel.description?.length || 0)
const websiteCount = computed(() => formModel.website?.length || 0)

const resetForm = () => {
  Object.assign(formModel, {
    avatar: '',
    name: '',
    description: '',
    siteLogo: '',
    website: '',
    status: 'draft'
  })
}

watch(
  () => props.initialData,
  (next) => {
    if (next && Object.keys(next).length) {
      Object.assign(formModel, { ...formModel, ...next })
    } else {
      resetForm()
    }
  },
  { immediate: true, deep: true }
)

const getBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => resolve(reader.result)
    reader.onerror = (error) => reject(error)
  })

const handleUpload = async (uploadFile, key) => {
  if (!uploadFile || !uploadFile.raw) return
  try {
    const base64 = await getBase64(uploadFile.raw)
    formModel[key] = base64
  } catch (err) {
    console.error(err)
    ElMessage.error('图片上传失败，请重试')
  }
}

const handleAvatarChange = (file) => handleUpload(file, 'avatar')
const handleLogoChange = (file) => handleUpload(file, 'siteLogo')

const handleSubmit = () => {
  if (!formRef.value) return
  formRef.value.validate((valid) => {
    if (valid) {
      emit('submit', { ...formModel })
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
    <h2 class="community-form__title">{{ mode === 'create' ? '创建社区' : '编辑社区' }}</h2>
    <el-form
      ref="formRef"
      :model="formModel"
      :rules="rules"
      label-position="top"
      class="community-form__body"
    >
      <el-form-item label="上传社区头像" prop="avatar" required>
        <el-upload
          class="upload-block"
          :show-file-list="false"
          :auto-upload="false"
          accept="image/*"
          @change="handleAvatarChange"
        >
          <div class="upload-block__content">
            <img v-if="formModel.avatar" :src="formModel.avatar" alt="avatar" />
            <Plus v-else class="upload-plus" />
          </div>
        </el-upload>
      </el-form-item>

      <el-form-item label="社区名称" prop="name" required>
        <el-input
          v-model="formModel.name"
          maxlength="20"
          show-word-limit
          placeholder="请输入社区名称"
        />
        <span class="counter">{{ nameCount }}/20</span>
      </el-form-item>

      <el-form-item label="社区简介" prop="description" required>
        <el-input
          v-model="formModel.description"
          type="textarea"
          maxlength="500"
          :rows="5"
          show-word-limit
          placeholder="请填写社区简介"
        />
        <span class="counter">{{ descCount }}/500</span>
      </el-form-item>

      <el-form-item label="官网图标" prop="siteLogo" required>
        <el-upload
          class="upload-block"
          :show-file-list="false"
          :auto-upload="false"
          accept="image/*"
          @change="handleLogoChange"
        >
          <div class="upload-block__content">
            <img v-if="formModel.siteLogo" :src="formModel.siteLogo" alt="logo" />
            <Plus v-else class="upload-plus" />
          </div>
        </el-upload>
      </el-form-item>

      <el-form-item label="官网地址" prop="website" required>
        <el-input
          v-model="formModel.website"
          maxlength="20"
          show-word-limit
          placeholder="请输入官网地址"
        />
        <span class="counter">{{ websiteCount }}/20</span>
      </el-form-item>

      <el-form-item label="状态管理" prop="status" required>
        <el-select v-model="formModel.status" placeholder="请选择状态">
          <el-option
            v-for="option in statusOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </el-form-item>
    </el-form>

    <div class="community-form__actions">
      <el-button type="primary" @click="handleSubmit">
        {{ mode === 'create' ? '创建社区' : '保存修改' }}
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.community-form {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.community-form__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f2f7;
}

.community-form__body {
  margin-top: 24px;
}

.upload-block {
  width: 100px;
  height: 100px;
}

.upload-block__content {
  width: 100px;
  height: 100px;
  border: 1px dashed #d9dbe8;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fcfcff;
  overflow: hidden;
}

.upload-block__content img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-plus {
  width: 50%;
  color: #c5c8d7;
}

.counter {
  display: block;
  text-align: right;
  font-size: 12px;
  color: #b3b7c5;
  margin-top: 4px;
}

.community-form__actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
}


</style>

