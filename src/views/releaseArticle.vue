<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getTopicListNew, publishCommunity } from '@/api/home'
import { Close, ArrowRight } from '@element-plus/icons-vue'
import { getUrlParam } from '@/utils/getUrlParam'
import toast from '@/utils/toast'

const router = useRouter()
const route = useRoute()


// 表单数据
const content = ref('')
const textareaRef = ref(null)
const selectedImages = ref([])
const draggedIndex = ref(null)
const selectedCommunity = ref(null)
const previousCommunityId = ref(null) // 记录上一次的社区ID
const selectedGroup = ref({
  articleCount:null,
  groupName:null,
  id:null,
}) // 选中的群组
const selectedTopic = ref({
  articleCount:null,
  topicName:null
}) // 选中的话题（只能选一个）
const visibleRange = ref('99') // 可见范围：all, self, friends, fans
const visibleRangeDrawer = ref(false) // 可见范围抽屉
const allowComment = ref(true)
const isPublishing = ref(false) // 发布中状态

// 可见范围选项（根据是否选择社区动态变化）
const visibleRangeOptions = computed(() => {
  if (selectedCommunity.value?.id) {
    // 选择了社区，只显示"跟随社区设置"
    return [{ value: '4', label: '跟随社区设置' }]
  }
  // 未选择社区，显示所有选项
  return [
    { value: '99', label: '全部可见' },
    { value: '0', label: '仅自己可见' },
    { value: '1', label: '仅好友可见' },
    { value: '2', label: '仅好友粉丝可见' }
  ]
})

// 获取当前可见范围的文本
const getVisibleRangeLabel = () => {
  if (selectedCommunity.value?.id) {
    return '跟随社区设置'
  }
  const option = visibleRangeOptions.value.find(opt => opt.value === visibleRange.value)
  return option ? option.label : '全部可见'
}

// 返回
const goBack = () => {
  // 返回时清除表单数据
  localStorage.removeItem('releaseFormData')
  localStorage.removeItem('topicName')
  // router.go(-1)
  router.push('/')
}

// 发布
const handlePublish = async () => {
  if(!allowComment.value){
    toast('请选择发布位置')
    return
  }
  
  if(isPublishing.value) return // 防止重复提交
  
  try {
    isPublishing.value = true
    const formData = {
      visibleScope:visibleRange.value,
      topics: selectedTopic.value.topicName ? [selectedTopic.value.topicName] : [],
      content: content.value,
      images: selectedImages.value || [], // 原图
      thumbnailImages:selectedImages.value || [], // 缩略大图图
      reduceImages:selectedImages.value || [], // 缩略图
      communityId:selectedCommunity.value?.id || null, // 社区id
      groupId:selectedGroup.value?.id || null, //推荐群聊的id
      publishBlog:allowComment.value?4:null,
    }
    const res = await publishCommunity(formData);
    if(res.data.resultCode == 200){
      toast('发布成功')
      // 发布成功后清除表单数据
      localStorage.removeItem('releaseFormData')
      router.push('/')
    }
  } catch (error) {
    console.error('发布失败:', error)
    toast('发布失败，请重试')
  } finally {
    isPublishing.value = false
  }
}

// 处理文件选择变化（el-upload 的 onChange 事件）
const handleFileChange = async (file) => {
  // 限制最多6张
  if (selectedImages.value.length >= 6) {
    console.log('最多只能上传6张图片')
    return
  }
  
  // 获取原始文件对象
  const rawFile = file.raw
  if (!rawFile) return
  
  await uploadImage(rawFile)
}

// 上传图片
const uploadImage = async (file) => {
  try {
    // 获取文件路径（优先使用 file.path，如果没有则使用临时 URL）
    const filePath = file.path || URL.createObjectURL(file)
    
    // 调用原生 API 上传文件
    const result = await window.api.uploadImage({
      filePath: filePath,      // 本地文件路径
      fileName: file.name      // 文件名
    })
    console.log('上传结果:', result)
    // 上传成功后添加到图片列表
    if (result.uploadUrl) {
      selectedImages.value.push(result.uploadUrl)
    }
    // 如果使用了临时 URL，释放它
    if (!file.path) {
      URL.revokeObjectURL(filePath)
    }
  } catch (error) {
    console.error('上传图片失败:', error)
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

// 保存表单数据到 localStorage
const saveFormData = () => {
  const formData = {
    content: content.value,
    selectedImages: selectedImages.value,
    selectedGroup: selectedGroup.value,
    selectedCommunity: selectedCommunity.value,
    selectedTopic: selectedTopic.value,
    visibleRange: visibleRange.value,
    allowComment: allowComment.value ? 4 : 0,
  }
  localStorage.setItem('releaseFormData', JSON.stringify(formData))
}

// 添加群组
const handleAddGroup = () => {
  saveFormData()
  router.push('/grounpList?from=release')
}

// 移除已选群组
const removeSelectedGroup = () => {
  selectedGroup.value = null
}

// 选择社区
const handleSelectCommunity = () => {
  saveFormData()
  // 如果当前已经有选中的社区，保存到 localStorage，这样社区列表页可以显示选中状态
  if (selectedCommunity.value) {
    localStorage.setItem('selectedCommunity', JSON.stringify(selectedCommunity.value))
  }
  router.push('/relesaseCommunityList?from=release')
}

// 获取选中社区的名称
const getSelectedCommunityName = () => {
  return selectedCommunity.value ? selectedCommunity.value.name : '去绑定'
}

// 选择话题（只能选一个）
const handleSelectTopic = (topic) => {
  selectedTopic.value.primaryId = topic.primaryId
  selectedTopic.value.topicName = topic.topicName
  // 保存到 localStorage
  localStorage.setItem('topicNameObj', JSON.stringify({
    primaryId: topic.primaryId,
    topicName: topic.topicName
  }))
}

// 清除话题
const clearTopic = () => {
  selectedTopic.value = {
    articleCount:null,
    topicName:null
  }
  // 清除 localStorage
  localStorage.removeItem('topicNameObj')
}

// 获取选中话题的名称
const getSelectedTopicName = () => {
  return selectedTopic.value.topicName || '话题'
}

// 查看更多话题
const handleMoreTopics = () => {
  saveFormData()
  router.push({
    path: '/topic',
    query: { from: 'release',communityId:selectedCommunity.value?.id }
  })
}

// 打开可见范围抽屉
const handleVisibleRange = () => {
  visibleRangeDrawer.value = true
}

// 选择可见范围
const selectVisibleRange = (value) => {
  visibleRange.value = value
  visibleRangeDrawer.value = false
}

// 取消选择
const cancelVisibleRange = () => {
  visibleRangeDrawer.value = false
}

// 自适应高度
const autoResize = () => {
  const textarea = textareaRef.value
  if (textarea) {
    textarea.style.height = 'auto'
    textarea.style.height = textarea.scrollHeight + 'px'
  }
}

// 获取话题列表
const topicList = ref([])
const fetchTopics = async () => {
  try {
    const currentCommunityId = getUrlParam('communityId') || selectedCommunity.value?.id
    
    const res = await getTopicListNew({
      page: 1,
      limit: 9999,
      communityId: currentCommunityId
    });
    let arrList = res?.data?.content?.data || [];
    topicList.value  = arrList
    .sort((a, b) => b.articleCount - a.articleCount)
    
    // 如果社区ID发生变化，清空选中的话题
    if (previousCommunityId.value !== null && previousCommunityId.value !== currentCommunityId) {
      clearTopic()
    }
    
    // 更新上一次的社区ID
    previousCommunityId.value = currentCommunityId
  } catch (e) {
    console.log(e);
    topicList.value = [];
  } finally {
  }
};
// 从 localStorage 读取并解析数据的通用方法
const getLocalStorageData = (key, shouldRemove = false) => {
  try {
    const data = localStorage.getItem(key)
    if (!data) return null
    
    const parsed = JSON.parse(data)
    if (shouldRemove) {
      localStorage.removeItem(key)
    }
    return parsed
  } catch (error) {
    console.error(`解析 ${key} 数据失败:`, error)
    localStorage.removeItem(key)
    return null
  }
}

// 初始化表单数据
const initFormData = () => {
  const formData = getLocalStorageData('releaseFormData')
  if (!formData) return
  content.value = formData.content || ''
  selectedImages.value = formData.selectedImages || []
  selectedGroup.value = formData.selectedGroup || null
  selectedCommunity.value = formData.selectedCommunity || null
  visibleRange.value = formData.visibleRange
  allowComment.value = formData.allowComment == 4 ?  true :false
  
  // 恢复话题数据（如果有）
  if (formData.selectedTopic) {
    selectedTopic.value = {
      primaryId: formData.selectedTopic.primaryId || formData.selectedTopic.topicId || 0,
      topicName: formData.selectedTopic.topicName || '',
      articleCount: formData.selectedTopic.articleCount || null
    }
  }
  
  // 恢复后需要重新调整文本框高度
  setTimeout(autoResize, 100)
}

// 处理从其他页面返回的数据
const handleReturnData = () => {
  // 检查是否从社区列表页返回
  const fromCommunityList = route.query.from === 'relesaseCommunityList'
  
  // 处理群组数据
  const groupData = getLocalStorageData('selectedGroup', true)
  if (groupData) {
    selectedGroup.value = groupData
  }
  // 记录社区变化前的ID
  const oldCommunityId = selectedCommunity.value?.id
  let communityChanged = false
  
  // 处理社区数据
  // 如果从社区列表返回，需要检查 localStorage 中是否还有社区数据
  // 如果没有，说明用户取消了选中，需要清除当前的社区
  if (fromCommunityList) {
    const communityData = localStorage.getItem('selectedCommunity')
    if (communityData) {
      try {
        const newCommunity = JSON.parse(communityData)
        // 检查社区是否变化
        if (oldCommunityId !== newCommunity.id) {
          communityChanged = true
        }
        selectedCommunity.value = newCommunity
        visibleRange.value = 4 // 自动设置可见范围为"跟随社区设置"
      } catch (error) {
        console.error('解析社区数据失败:', error)
      }
    } else {
      // localStorage 中没有社区数据，清除当前选中的社区
      if (oldCommunityId !== null) {
        communityChanged = true
      }
      selectedCommunity.value = null
      // 如果之前是"跟随社区设置"，恢复为默认的"全部可见"
      if (visibleRange.value === '4') {
        visibleRange.value = '99'
      }
    }
    localStorage.removeItem('selectedCommunity')
  } else {
    // 从其他页面返回，使用原有逻辑
    const communityData = getLocalStorageData('selectedCommunity', true)
    if (communityData) {
      // 检查社区是否变化
      if (oldCommunityId !== communityData.id) {
        communityChanged = true
      }
      selectedCommunity.value = communityData
      visibleRange.value = 4 // 自动设置可见范围为"跟随社区设置"
    }
  }
  
  // 处理话题数据 - 只有在社区没有变化时才恢复话题
  if (!communityChanged) {
    const topicData = getLocalStorageData('topicNameObj', true)
    if (topicData) {
      selectedTopic.value.primaryId = topicData.primaryId
      selectedTopic.value.topicName = topicData.topicName
    }
  } else {
    // 社区变化了，清空话题
    clearTopic()
  }
}

// 处理 URL 参数
const handleUrlParams = () => {
  const type = getUrlParam('type')
  const communityName = getUrlParam('communityName')
  const communityId = getUrlParam('communityId')
  
  if (type === 'community' && communityName && communityId) {
    selectedCommunity.value = {
      id: communityId,
      name: communityName
    }
    visibleRange.value = 4 // 自动设置可见范围为"跟随社区设置"
  }
}

onMounted(() => {
  autoResize()
  initFormData()
  handleReturnData()
  handleUrlParams()
  // 在恢复数据后再获取话题列表，确保 communityId 已设置
  fetchTopics()
})
// 计算发布按钮是否禁用
</script>

<template>
  <div class="release-page">
    <!-- 顶部导航 -->
    <div class="header">
      <img src="@/assets/images/back.png" class="back-icon" @click="goBack" />
      <div class="title">发布内容</div>
      <el-button 
        class="publish-btn" 
        type="primary" 
        @click="handlePublish" 
        :disabled="!content || isPublishing"
        :loading="isPublishing"
      >
        {{ isPublishing ? '发布中...' : '发布' }}
      </el-button>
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
      <el-upload
        :action="''"
        :auto-upload="false"
        :on-change="handleFileChange"
        :show-file-list="false"
        accept="image/*"
        multiple
        :limit="6"
        class="upload-container"
      >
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
            <div class="delete-icon" @click.stop="removeImage(index)">
              <el-icon><Close /></el-icon>
            </div>
          </div>
          <!-- 添加更多图片按钮 -->
          <div v-if="selectedImages.length < 6" class="add-more-image">
            <span class="add-icon">+</span>
          </div>
        </div>
      </el-upload>

      <!-- 已选群组显示 -->
      <div v-if="selectedGroup.groupName" class="selected-group-card" :style="{marginBottom:selectedTopic.topicName?'20px':'20px'}">
        <div class="group-card-content">
          <img :src="selectedGroup.groupHeadUrl" class="group-avatar" />
          <div class="group-info">
            <div class="group-name">{{ selectedGroup.groupName }}</div>
          </div>
        </div>
        <div class="remove-group-icon" @click="removeSelectedGroup">
          <el-icon><Close /></el-icon>
        </div>
      </div>

      <!-- 功能按钮 -->
      <div class="action-buttons" >
        <el-upload
          v-if="selectedImages.length == 0"
          :action="''"
          :auto-upload="false"
          :on-change="handleFileChange"
          :show-file-list="false"
          accept="image/*"
          multiple
          :limit="6"
        >
          <button class="action-btn" :style="{marginBottom:selectedImages.length>0?'0':'20px'}">
            <img src="@/assets/images/releaseImgIcon.png" class="btn-icon" />
            添加图片
          </button>
        </el-upload>
        <button v-if="!selectedGroup.groupName" class="action-btn" @click="handleAddGroup" :style="{marginBottom:selectedGroup.groupName?'0':'20px'}">
          <img src="@/assets/images/releaseGrounp.png" class="btn-icon" />
          添加群组
        </button>
      </div>

      <!-- 话题标签 -->
      <div class="topic-tag" :class="{ 'has-topic': selectedTopic.topicName }" v-if="selectedTopic.topicName" >
        <span class="topic-text">{{ getSelectedTopicName() }}</span>
        <span class="clear-topic-icon" @click="clearTopic">
          <el-icon><Close /></el-icon>
        </span>
      </div>

      <!-- 绑定社区 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">绑定社区</span>
          <span class="section-action" @click="handleSelectCommunity">
            {{ getSelectedCommunityName() }} <el-icon><ArrowRight /></el-icon>
          </span>
        </div>
      </div>
      <!-- 同步到广场 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">同步到广场</span>
          <el-switch v-model="allowComment" />
        </div>
      </div>
        <!-- 可见范围 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">可见范围</span>
          <span class="section-action" @click="handleVisibleRange">{{ getVisibleRangeLabel() }} <el-icon><ArrowRight /></el-icon></span>
        </div>
      </div>
      <!-- 选择话题 -->
      <div class="section">
        <div class="section-header">
          <span class="section-title">选择话题</span>
          <span class="section-more" @click="handleMoreTopics">更多</span>
        </div>
        <div class="topic-list">
          <div class="topic-item topic-create" style="border:#3d8af5 1px solid;" @click="handleMoreTopics()">
            <span style="font-weight: 500;">+创建话题</span>
          </div>
          <div
            v-for="(topic,index) in topicList"
            v-show="index<10"
            :key="topic.primaryId"
            class="topic-item"
            @click="handleSelectTopic(topic)"
          >
            <span>{{ topic.topicName }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 可见范围抽屉 -->
    <el-drawer
      v-model="visibleRangeDrawer"
      direction="btt"
      :show-close="false"
      :size="'auto'"
      class="visible-range-drawer"
    >
      <div class="drawer-content">
        <div 
          v-for="option in visibleRangeOptions" 
          :key="option.value"
          class="range-option"
          :class="{ 'active': visibleRange === option.value }"
          @click="selectVisibleRange(option.value)"
        >
          {{ option.label }}
        </div>
        <div class="range-cancel" @click="cancelVisibleRange">
          取消
        </div>
      </div>
    </el-drawer>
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
  /* background: #3d8af5; */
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
  min-height: 100px;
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
  /* margin-bottom: 20px; */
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
  transition: all 0.3s;
}

.topic-tag.has-topic {
  background: #fff;
  border: solid 1px #3d8af5;
}

.topic-icon {
  width: 16px;
  height: 16px;
}

.topic-text {
  font-size: 16px;
  color: #3d8af5;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}

.clear-topic-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #3d8af5;
  font-size: 14px;
  margin-left: 4px;
}

.clear-topic-icon:hover {
  color: #2d7ae5;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.clearTopic{
  margin-left: 10px;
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
  color: #000;
}

.section-action {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: #3d8af5;
  cursor: pointer;
  margin-bottom: 10px;
}

.section-action .el-icon {
  font-size: 14px;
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
  border: solid 1px #000;
  font-size: 14px;
  color: #000;
  cursor: pointer;
  transition: all 0.3s;
}

.topic-create {
  background: #fff;
  /* border: 1px solid #3d8af5; */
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
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

.image-preview-item {
  position: relative;
  width: 100%;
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
  font-size: 16px;
  cursor: pointer;
  line-height: 1;
}

.delete-icon:hover {
  background: rgba(0, 0, 0, 0.8);
}

.delete-icon .el-icon {
  font-size: 16px;
}

.add-more-image {
  width: 100%;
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

/* 隐藏 el-upload 的默认样式 */
.upload-container :deep(.el-upload) {
  width: 100%;
  display: block;
}

.upload-container :deep(.el-upload-dragger) {
  padding: 0;
  border: none;
  background: transparent;
}

.action-buttons :deep(.el-upload) {
  display: inline-block;
}

/* 已选群组卡片 */
.selected-group-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  /* padding: 12px; */
  /* background: #f5f5f5; */
  border-radius: 8px;
  /* margin-bottom: 20px; */
}

.group-card-content {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.group-avatar {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
}

.group-info {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.group-name {
  font-size: 16px;
  font-weight: 500;
  color: #1a1a1a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-bottom: 2px;
}

.group-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: #999;
}

.group-code {
  color: #666;
}

.group-members {
  color: #999;
}

.remove-group-icon {
  /* width: 28px;
  height: 28px;
  background: rgba(0, 0, 0, 0.1); */
  color: #000;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  line-height: 1;
  flex-shrink: 0;
  transition: all 0.3s;
}

.remove-group-icon:hover {
  background: rgba(0, 0, 0, 0.2);
  color: #333;
}

.remove-group-icon .el-icon {
  font-size: 18px;
}

/* 可见范围抽屉 */
.visible-range-drawer :deep(.el-drawer) {
  border-radius: 16px 16px 0 0;
  background: #f5f5f5;
}

.visible-range-drawer :deep(.el-drawer__body) {
  padding: 0;
  background: #f5f5f5;
}

.drawer-content {
  padding: 0;
  background: #f5f5f5;
}

/* 拖拽指示条 */
.drawer-handle {
  width: 36px;
  height: 4px;
  background: #d0d0d0;
  border-radius: 2px;
  margin: 12px auto 16px;
}

.range-option {
  padding: 18px 20px;
  font-size: 17px;
  color: #1a1a1a;
  text-align: center;
  cursor: pointer;
  transition: background 0.3s;
  background: #fff;
}

.range-option:first-of-type {
  border-radius: 12px 12px 0 0;
}

.range-option:last-of-type {
  border-radius: 0 0 12px 12px;
  margin-bottom: 0;
}

.range-option:hover {
  background: #f8f8f8;
}

.range-option.active {
  color: #3d8af5;
  font-weight: 500;
}

.range-cancel {
  padding: 18px 20px;
  font-size: 17px;
  color: #1a1a1a;
  text-align: center;
  cursor: pointer;
  border-radius: 18px;

}

.range-cancel:hover {
  background: #f8f8f8;
}
:deep(.el-drawer__header){
  display: none;
}
</style>

