<script setup>
import { computed, ref, watch } from 'vue'
import { useAsyncData } from '@/api'
import { ArrowDown } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  },
  canEdit: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['edit', 'refresh'])

const statusOptions = {
  0: '草稿',
  1: '上线'
}

const communityData = ref({})

const statusLabel = computed(() => {
  const status = communityData.value?.communityStatus
  return statusOptions[status] || '草稿'
})

const websiteSwitchLabel = computed(() =>
  communityData.value?.officialWebsiteSwitch === 1 ? '已开启' : '已关闭'
)

const handleEdit = () => {
  emit('edit', { ...communityData.value })
}

const handleUnbind = async () => {
  if (!props.communityId) {
    ElMessage.error('缺少社区信息，无法解绑')
    return
  }

  try {
    await ElMessageBox.confirm('确定要解绑该社区吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const { data } = await useAsyncData('deleteCommunity', { id: props.communityId })

    if (data.resultCode === '200') {
      ElMessage.success('已成功解绑社区')
      emit('refresh')
      communityData.value = {}
    } else {
      throw new Error(data.resultMessage || data.resultMsg || '解绑失败')
    }
  } catch (error) {
    if (error === 'cancel' || error === 'close') {
      return
    }
    ElMessage.error(error?.message || '操作失败，请稍后重试')
  }
}

const handleManageCommand = (command) => {
  if (command === 'edit') {
    handleEdit()
  } else if (command === 'unbind') {
    handleUnbind()
  }
}

const getCommunityInfo = async () => {
  if (!props.communityId) return
  const { data } = await useAsyncData('getCommunityById', {
    id: props.communityId
  })
  if (data.resultCode === '200') {
    communityData.value = data.content.data || {}
  }
}
watch(() => props.communityId, (value) => {
  if (value) {
    getCommunityInfo()
  }
},
{
  immediate: true
})


</script>

<template>
  <div class="community-intro">
    <div class="community-intro__header">
      <h2 class="community-intro__title">社区介绍</h2>
      <el-dropdown
        v-if="canEdit"
        trigger="click"
        class="community-intro__manage"
        @command="handleManageCommand"
      >
        <span class="manage-trigger">
          管理
          <el-icon class="manage-trigger__icon"><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="edit">编辑</el-dropdown-item>
            <el-dropdown-item command="unbind">解绑</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
    <div class="community-intro__body">
      <div class="intro-item">
        <label class="intro-item__label">社区头像</label>
        <div class="intro-item__content intro-item__content--image">
          <div class="image-display">
            <common-img 
              v-if="communityData.headUrl"
              :img-url="communityData.headUrl" 
              :need-preview="true"
            />
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">社区名称</label>
        <div class="intro-item__content">
          <div class="text-display">{{ communityData.name || '未设置' }}</div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">社区简介</label>
        <div class="intro-item__content">
          <div class="text-display text-display--multiline">
            {{ communityData.introduction || '未设置' }}
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">官网图标</label>
        <div class="intro-item__content intro-item__content--image">
          <div class="image-display">
            <common-img
              v-if="communityData.officialWebsiteIcon"
              :img-url="communityData.officialWebsiteIcon"
              :need-preview="true"
            />
            <div v-else class="image-placeholder">暂无图标</div>
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">官网地址</label>
        <div class="intro-item__content">
          <div class="text-display">
            <a
              v-if="communityData.officialWebsiteUrl"
              :href="communityData.officialWebsiteUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="link-display"
            >
              {{ communityData.officialWebsiteUrl }}
            </a>
            <span v-else>未设置</span>
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">官网展示</label>
        <div class="intro-item__content">
          <div class="status-pill" :class="`status-pill--${communityData.officialWebsiteSwitch}`">
            {{ websiteSwitchLabel }}
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">社区状态</label>
        <div class="intro-item__content">
          <div class="text-display">
            <span class="status-badge" :class="`status-badge--${communityData.communityStatus}`">
              {{ statusLabel }}
            </span>
          </div>
        </div>
      </div>

       <div class="intro-item">
        <label class="intro-item__label">项目说明</label>
        <div class="intro-item__content">
          <div class="text-display text-display--multiline">
            {{ communityData.description || '未设置' }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.community-intro {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.community-intro__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f2f7;
}

.community-intro__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
}

.community-intro__manage {
  .manage-trigger {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 500;
    color: #1e80ff;
    cursor: pointer;
    background: rgba(30, 128, 255, 0.1);
    transition: background 0.2s ease, color 0.2s ease;
  }

  .manage-trigger__icon {
    font-size: 12px;
  }

  .manage-trigger:hover {
    background: rgba(30, 128, 255, 0.18);
    color: #0f5ad1;
  }
}

.community-intro__body {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.intro-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.intro-item__label {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding-left: 14px;
  font-size: 15px;
  font-weight: 600;
  color: #1b1d29;
}

.intro-item__label::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 18px;
  border-radius: 999px;
  background: linear-gradient(180deg, #1e80ff 0%, #5ba3ff 100%);
}

.intro-item__content {
  margin-top: 8px;
  padding: 12px;
  background: #f7f9ff;
  border: 1px solid #dfe6ff;
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.intro-item__content--image {
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

.image-display {
  width: 100px;
  height: 100px;
  border: 1px solid #e1e4ef;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fcfcff;
  overflow: hidden;
  .el-image{
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.image-display img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-placeholder {
  font-size: 12px;
  color: #b3b7c5;
  text-align: center;
}

.text-display {
  font-size: 14px;
  color: #1b1d29;
  line-height: 1.5;
  padding: 8px 0;
}

.text-display--multiline {
  white-space: pre-wrap;
  word-break: break-word;
}

.link-display {
  color: #409eff;
  text-decoration: none;
  transition: color 0.2s;
}

.link-display:hover {
  color: #66b1ff;
  text-decoration: underline;
}

.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge--0 {
  background: #f0f2f7;
  color: #8a8fa3;
}

.status-badge--1 {
  background: #e7f5e7;
  color: #52c41a;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  background: #f0f2f7;
  color: #4e5366;
}

.status-pill--1 {
  background: #e8f4ff;
  color: #1e80ff;
}
</style>

