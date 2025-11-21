<script setup>
import { computed, ref, watch } from 'vue'
import { useAsyncData } from '@/api'
const props = defineProps({
  communityId: {
    type: [String, Number],
    default: null
  }
})

const statusOptions = {
  0: '草稿',
  1: '已发布'
}

const statusLabel = computed(() => {
  return statusOptions[communityData.value?.status] || '草稿'
})

const communityData = ref({})
const getCommunityInfo = async () => {
  const { data } = await useAsyncData('getCommunityById', {
    id: props.communityId
  })
  if(data.resultCode == '200'){
    communityData.value = data.content.data
  }
}
watch(() => props.communityId, (value) => {
  if(value){
    getCommunityInfo()
  }
},{
  immediate: true
})


</script>

<template>
  <div class="community-intro">
    <h2 class="community-intro__title">社区介绍</h2>
    <div class="community-intro__body">
      <div class="intro-item">
        <label class="intro-item__label">社区头像</label>
        <div class="intro-item__content">
          <div class="image-display">
            <img v-if="communityData.headUrl" :src="communityData.headUrl" alt="avatar" />
            <div v-else class="image-placeholder">暂无头像</div>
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
            {{ communityData.description || '未设置' }}
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">官网图标</label>
        <div class="intro-item__content">
          <div class="image-display">
            <img v-if="communityData.officialWebsiteIcon" :src="communityData.officialWebsiteIcon" alt="logo" />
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
              {{ communityData.website }}
            </a>
            <span v-else>未设置</span>
          </div>
        </div>
      </div>

      <div class="intro-item">
        <label class="intro-item__label">状态管理</label>
        <div class="intro-item__content">
          <div class="text-display">
            <span class="status-badge" :class="`status-badge--${communityData.officialWebsiteSwitch}`">
              {{ statusLabel }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.community-intro {
  width: 100%;
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
}

.community-intro__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1b1d29;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f2f7;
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
  font-size: 14px;
  font-weight: 500;
  color: #1b1d29;
}

.intro-item__content {
  margin-top: 4px;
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

.status-badge--draft {
  background: #f0f2f7;
  color: #8a8fa3;
}

.status-badge--published {
  background: #e7f5e7;
  color: #52c41a;
}
</style>

