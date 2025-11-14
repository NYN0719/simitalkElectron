<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

const router = useRouter()
const { t } = useI18n()

// 表单数据
const content = ref('')
const textareaRef = ref(null)
const selectedImages = ref([])
const draggedIndex = ref(null)
const selectedCommunity = ref(null)
const selectedGroup = ref(null)
const selectedTopics = ref([])
const visibleRange = ref('public')
const allowComment = ref(true)

// 话题列表（示例数据）
const topicList = ref([
  { id: 1, name: '创建话题', isCreate: true },
  { id: 2, name: '麻辣烫' },
  { id: 3, name: '麻辣烫' },
  { id: 4, name: '麻辣烫' },
  { id: 5, name: '麻辣烫' },
  { id: 6, name: '麻辣烫' }
])

// 返回
const goBack = () => {
  router.go(-1)
}

// 发布
const handlePublish = () => {
  console.log('发布内容', {
    content: content.value,
    images: selectedImages.value,
    community: selectedCommunity.value,
    group: selectedGroup.value,
    topics: selectedTopics.value,
    visibleRange: visibleRange.value,
    allowComment: allowComment.value
  })
}

// 添加图片
const handleAddImage = () => {
  // 模拟添加图片（实际应该打开文件选择器）
  const demoImage = 'https://via.placeholder.com/150'
  if (selectedImages.value.length < 9) {
    selectedImages.value.push(demoImage)
  }
}

// 删除图片
const removeImage = (index) => {
  selectedImages.value.splice(index, 1)
}

// 拖拽开始（PC端）
const handleDragStart = (index) => {
  draggedIndex.value = index
}

// 拖拽进入（PC端）
const handleDragEnter = (index) => {
  if (draggedIndex.value === null || draggedIndex.value === index) return
  
  const draggedItem = selectedImages.value[draggedIndex.value]
  selectedImages.value.splice(draggedIndex.value, 1)
  selectedImages.value.splice(index, 0, draggedItem)
  draggedIndex.value = index
}

// 拖拽结束（PC端）
const handleDragEnd = () => {
  draggedIndex.value = null
}

// 触摸开始（移动端）
const touchStartX = ref(0)
const touchStartY = ref(0)
const touchStartIndex = ref(null)

const handleTouchStart = (index, event) => {
  touchStartIndex.value = index
  draggedIndex.value = index
  touchStartX.value = event.touches[0].clientX
  touchStartY.value = event.touches[0].clientY
}

// 触摸移动（移动端）
const handleTouchMove = (event) => {
  if (touchStartIndex.value === null) return
  
  event.preventDefault()
  const touch = event.touches[0]
  const element = document.elementFromPoint(touch.clientX, touch.clientY)
  
  if (element && element.closest('.image-preview-item')) {
    const items = Array.from(document.querySelectorAll('.image-preview-item'))
    const targetIndex = items.indexOf(element.closest('.image-preview-item'))
    
    if (targetIndex !== -1 && targetIndex !== draggedIndex.value) {
      const draggedItem = selectedImages.value[draggedIndex.value]
      selectedImages.value.splice(draggedIndex.value, 1)
      selectedImages.value.splice(targetIndex, 0, draggedItem)
      draggedIndex.value = targetIndex
    }
  }
}

// 触摸结束（移动端）
const handleTouchEnd = () => {
  touchStartIndex.value = null
  draggedIndex.value = null
}

// 添加群组
const handleAddGroup = () => {
  console.log('添加群组')
}

// 选择社区
const handleSelectCommunity = () => {
  console.log('选择社区')
}

// 选择话题
const handleSelectTopic = (topic) => {
  if (topic.isCreate) {
    console.log('创建话题')
    return
  }
  
  const index = selectedTopics.value.indexOf(topic.id)
  if (index > -1) {
    selectedTopics.value.splice(index, 1)
  } else {
    selectedTopics.value.push(topic.id)
  }
}

// 查看更多话题
const handleMoreTopics = () => {
  console.log('查看更多话题')
}

// 设置可见范围
const handleVisibleRange = () => {
  console.log('设置可见范围')
}

// 自适应高度
const autoResize = () => {
  const textarea = textareaRef.value
  if (textarea) {
    textarea.style.height = 'auto'
    textarea.style.height = textarea.scrollHeight + 'px'
  }
}

onMounted(() => {
  autoResize()
})
</script>

<template>
  <div class="release-page">
    <!-- 顶部导航 -->
    <div class="header">
      <img src="@/assets/images/back.png" class="back-icon" @click="goBack" />
      <div class="title">发布内容</div>
      <button class="publish-btn" @click="handlePublish">发布</button>
    </div>

    <!-- 内容区域 -->
    <div class="content-area">
      <!-- 输入框 -->
      <textarea
        v-model="content"
        class="content-input"
        placeholder="写下您想跟大家说的话..."
        @input="autoResize"
        ref="textareaRef"
      ></textarea>

      <!-- 图片预览区域 -->
      <div v-if="selectedImages.length > 0" class="image-preview-area">
        <div
          v-for="(image, index) in selectedImages"
          :key="index"
          class="image-preview-item"
          :class="{ 'dragging': draggedIndex === index }"
          draggable="true"
          @dragstart="handleDragStart(index)"
          @dragenter="handleDragEnter(index)"
          @dragend="handleDragEnd"
          @dragover.prevent
          @touchstart="handleTouchStart(index, $event)"
          @touchmove="handleTouchMove"
          @touchend="handleTouchEnd"
        >
          <img :src="image" class="preview-img" />
          <div class="delete-icon" @click.stop="removeImage(index)">×</div>
        </div>
        <!-- 添加更多图片按钮 -->
        <div v-if="selectedImages.length < 6" class="add-more-image" @click="handleAddImage">
          <span class="add-icon">+</span>
        </div>
      </div>

      <!-- 功能按钮 -->
      <div class="action-buttons">
        <button class="action-btn" @click="handleAddImage" v-if="selectedImages.length == 0">
          <img src="@/assets/images/releaseImgIcon.png" class="btn-icon" />
          添加图片
        </button>
        <button class="action-btn" @click="handleAddGroup">
          <img src="@/assets/images/releaseGrounp.png" class="btn-icon" />
          添加群组
        </button>
      </div>

      <!-- 话题标签 -->
      <div class="topic-tag">
        <!-- <img src="@/assets/images/topic-icon.png" class="topic-icon" /> -->
        <span class="topic-text">话题</span>
      </div>

      <!-- 绑定社区 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">绑定社区</span>
          <span class="section-action" @click="handleSelectCommunity">去绑定 ></span>
        </div>
      </div>

      <!-- 选择话题 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">选择话题</span>
          <span class="section-more" @click="handleMoreTopics">更多</span>
        </div>
        <div class="topic-list">
          <div
            v-for="topic in topicList"
            :key="topic.id"
            class="topic-item"
            :class="{ 
              'topic-create': topic.isCreate,
              'topic-selected': selectedTopics.includes(topic.id)
            }"
            @click="handleSelectTopic(topic)"
          >
            <span>{{ topic.name }}</span>
          </div>
        </div>
      </div>

      <!-- 可见范围 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">可见范围</span>
          <span class="section-action" @click="handleVisibleRange">公开 ></span>
        </div>
      </div>

      <!-- 同步到广场 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">同步到广场</span>
          <el-switch v-model="allowComment" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.release-page {
    width: 100%;
    min-height: 100vh;
    background: #fff;
    display: flex;
    flex-direction: column;
    margin: 0 auto;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  position: sticky;
  top: 0;
  background: #fff;
  z-index: 10;
}

.back-icon {
  width: 24px;
  height: 24px;
  cursor: pointer;
}

.title {
  font-size: 18px;
  font-weight: 500;
  color: #1a1a1a;
}

.publish-btn {
  padding: 6px 16px;
  background: #3d8af5;
  color: #fff;
  border: none;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
}

.content-area {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.community-intro {
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  margin-bottom: 16px;
}

.content-input {
  width: 100%;
  min-height: 150px;
  height: auto;
  border: none;
  outline: none;
  font-size: 16px;
  color: #1a1a1a;
  resize: none;
  margin-bottom: 16px;
  overflow-y: hidden;
}

.content-input::placeholder {
  color: #999;
}

.action-buttons {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid #000;
  border-radius: 20px;
  background: #fff;
  font-size: 14px;
  color: #000;
  cursor: pointer;
}

.btn-icon {
  width: 18px;
  height: 18px;
}

.topic-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #f5f5f5;
  border-radius: 20px;
  width: fit-content;
  margin-bottom: 24px;
}

.topic-icon {
  width: 16px;
  height: 16px;
}

.topic-text {
  font-size: 14px;
  color: #3d8af5;
}

.section {
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-title {
  font-size: 16px;
  font-weight: 500;
  color: #1a1a1a;
}

.section-action {
  font-size: 14px;
  color: #3d8af5;
  cursor: pointer;
}

.section-more {
  font-size: 14px;
  color: #3d8af5;
  cursor: pointer;
}

.topic-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.topic-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  border-radius: 20px;
  background: #f5f5f5;
  font-size: 14px;
  color: #1a1a1a;
  cursor: pointer;
  transition: all 0.3s;
}

.topic-create {
  background: #fff;
  border: 1px solid #3d8af5;
  color: #3d8af5;
}

.topic-selected {
  background: #3d8af5;
  color: #fff;
}

.topic-add-icon {
  width: 14px;
  height: 14px;
}

/* 图片预览区域 */
.image-preview-area {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.image-preview-item {
  position: relative;
  width: calc((100% - 16px) / 3);
  max-width: 140px;
  max-height:140px ;
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid transparent;
  cursor: move;
  transition: all 0.3s;
}

.image-preview-item:hover {
  border-color: #3d8af5;
  transform: scale(1.02);
}

.image-preview-item:active {
  opacity: 0.7;
  cursor: grabbing;
}

.image-preview-item.dragging {
  opacity: 0.5;
  transform: scale(1.05);
  z-index: 10;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.delete-icon {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  line-height: 1;
}

.delete-icon:hover {
  background: rgba(0, 0, 0, 0.8);
}

.add-more-image {
  width: calc((100% - 16px) / 3);
  aspect-ratio: 1;
  border: 2px dashed #d0d0d0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
}

.add-more-image:hover {
  border-color: #3d8af5;
  background: #f5f9ff;
}

.add-icon {
  font-size: 48px;
  color: #d0d0d0;
}
</style>
