

<template>
  <div class="collect">
    <!-- 左侧分类导航 -->
    <div class="collect-sidebar" :class="{'greyBg':source=='editor'}">
      <div class="sidebar-header">
        <!-- 搜索框 -->
        <div class="search-box">
          <el-input
            v-model="searchKeyword"
            :placeholder="getI18nPath('search')"
            prefix-icon="Search"
            clearable
            @input="debounce(handleSearch, 100)()"
          />
        </div>
      </div>
      
      <div class="category-list" :class="{'greyBg':source=='editor'}">
        <div
          v-for="category in categoryList"
          :key="category.type"
          :class="['category-item', { active: activeCategory === category.type }]"
          @click="switchCategory(category.type)"
        >
          <div class="category-icon">
            <img :src="category.icon" alt="">
          </div>
          <div class="category-info">
            <div class="category-name">{{ category.label }}</div>
          </div>
        </div>
         <!-- 云盘组件 -->
        <!-- <CloudStorageSlider 
          v-if="source === 'collect'"
          ref="cloudStorageSliderRef"
          @menu-click="handleCloudStorageMenu"
        /> -->
      </div>
      
      <div class="collect-size" v-if="source == 'collect'">
        <p class="collect-size-progress">
          <el-progress :percentage="usedPercentage" :show-text="false"></el-progress>
        </p>
        <p>{{ getI18nPath('collectMaxFileSize') }}{{ collectMaxFileSize }}，{{ getI18nPath('collectFileSum') }}{{ collectFileSum }}</p>
      </div>
    </div>

    <!-- 右侧内容区域 -->
    <div class="collect-main">
      <!-- 云盘页面 -->
      <CloudStorage 
        v-if="showCloudStorage"
        :space-type="cloudStorageType"
        @update:space-type="updateSpaceType"
      />
      <!-- 搜索结果页面 -->
      <SearchResult 
        v-else-if="showSearchResult"
        ref="searchResultRef"
        :search-keyword="searchKeyword"
        :search-results="collectionList"
        :loading="loading"
        :multi-select-show="multiSelectShow"
        :selected-ids="selectedIds"
        :max-select-count="MAX_SELECT_COUNT"
        :context-item="currentContextItem"
        @item-click="handleCardClick"
        @contextmenu="handleSearchResultContextMenu"
        @select-item="handleSelectItem"
      />
      <!-- 正常收藏列表页面 -->
      <template v-else>
        <!-- 顶部标题栏 -->
        <div class="main-header">
          <div class="header-title">
            <h2>{{ getCurrentCategoryLabel() }} ({{ collectionList.length }})</h2>
          </div>
        </div>
        <div v-if="syncLoading&&activeCategory!='recent'" class="sync-loading-container">
         <p>
          <el-icon><Loading /></el-icon>
         </p>
          <p>{{ getI18nPath('syncing') }}</p>
        </div>
        <!-- 收藏内容列表 -->
        <div class="collect-content"
         v-loading="loading"
         ref="collectConentRef">
        <div v-if="collectionList.length === 0" class="empty-state">
          <el-empty :description="getI18nPath('noData')" />
        </div>
        
        <div v-else class="collection-list">
          <div v-for="item in collectionList" :key="item.id" class="collection-list-item-container" @click="handleSelectItem($event,item)">
           <div class="item-checkbox-container">
            <el-checkbox 
              v-show="multiSelectShow && (['6', '7', '8', '9', '10', '12', '13','14', ...oldCompatibleType].includes(item.fileType))" 
              v-model="item.isSelected" 
              class="item-checkbox"
            ></el-checkbox>
           </div>
            <div 
              :class="['collection-list-item', { 'context-active': currentContextItem?.id === item.id, 'unsupported-type': !['6', '7', '8', '9', '10', '12', '13', ...oldCompatibleType].includes(item.fileType) }]"
              @contextmenu="handleContextMenu($event, item)"
              @click="handleCardClick(item)"
            >
              <!-- 图片与视频 -->
              <ImageItem
                v-if="item.fileType === '6'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />
              <VideoItem
                v-else-if="item.fileType === '12'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />

              <!-- 文件 -->
              <FileItem
                v-else-if="item.fileType === '7'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />

              <!-- 链接 -->
              <LinkItem
                v-else-if="item.fileType === '8'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />

              <!-- 聊天记录 -->
              <ChatItem
                v-else-if="item.fileType === '9' || item.fileType === '10'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />
              <!-- 语音 -->
              <VoiceItem
                v-else-if="item.fileType === '13'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />
              <!-- 系统转发 -->
              <SystemForwardItem
                v-else-if="item.fileType === '14'"
                :ref="el => setCollectionItemRef(el, item.id)"
                :item="item"
              />
              <div v-else-if="oldCompatibleType.includes(item.fileType)">
                <OldCompatibleType :item="item"  
                :ref="el => setCollectionItemRef(el, item.id)"/>
              </div>
              <div v-else>
                <CollectCard :item="item">
                  <div>
                    {{ getI18nPath('notSupport') }}
                  </div>
                </CollectCard>
              </div>
            </div>
          </div>
        </div>
        </div>
      </template>

      <CollectMultiBar
        v-if="multiSelectShow&&source==='collect'"
        @forward="handleMultiForwardWrapper"
        @delete="handleMultiDeleteWrapper"
        @multiCancel="handleMultiCancel"
      />
    </div>
    
    <!-- 右键菜单 -->
    <CollectionContextMenu
      ref="contextMenuRef"
      :item="currentContextItem"
      :source="source"
      @delete="handleDeleteCollection"
      @forward="handleForwardCollectionFun"
      @close="handleCloseContextMenu"
      @multiSelect="handleMultiSelect"
      @open="handleOpenCollection"
    />
    <forwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
      :forwardType="forwardType"
      @submitForwardComplete="handleSubmitForwardComplete"
    ></forwardSession>
    
    <!-- 合并转发预览对话框 -->
    <hebingMsg v-if="chatStore.hebingMsgData.show" />
   
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, provide } from 'vue'
import { useCollection } from '@/composables/useCollection'
import { VideoItem, ImageItem, FileItem, LinkItem, ChatItem, VoiceItem, OldCompatibleType, SystemForwardItem } from './MessageTypes'
import CollectionContextMenu from './CollectionContextMenu.vue'
import CollectMultiBar from './collectMultiBar.vue'
import SearchResult from './SearchResult.vue'
import CloudStorageSlider from '@/components/cloudStorage/slider.vue'
import CloudStorage from '@/components/cloudStorage/index.vue'
import all from '@/assets/images/collect/all.png'
import recent from '@/assets/images/collect/recent.png'
import link from '@/assets/images/collect/link.png'
import img from '@/assets/images/collect/img.png'
import message from '@/assets/images/collect/message.png'
import file from '@/assets/images/collect/file.png'
import audio from '@/assets/images/collect/audio.png'
import system from '@/assets/images/collect/system.png'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { createMessage } from "@/common/plugins/globalMessage";
import forwardSession from "@/components/forwardSession.vue"; // 转发
import hebingMsg from "@/components/message/hebingMsg.vue"; // 合并转发预览
import { debounce } from "@/common/utils";
import { getUserState } from "@/store/userStore";
import CollectCard from "./collectCard.vue";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
const oldCompatibleType = ['0','1','2','3','4','5']
function formatBytes(bytes,fix = 2) {
   if (bytes >= 1024 * 1024 * 1024) {
    return (bytes / (1024 * 1024 * 1024)).toFixed(fix) + 'GB';
  } else {
    return (bytes / (1024 * 1024 )).toFixed(fix) + 'MB';
  }
}
// 组件属性 确认来源
const props = defineProps({
  source: {
    type: String,
    default: 'collect'
  }
})
// 使用收藏管理 composable
const {
  loading,
  collections,
  getCollectionsByType,
  updateOperateTime,
  searchCollections,
  filterByType,
  syncCollectToTable,
  syncLoading,
  removeCollection,
  forwardSessionShow,
  forwardMsgList,
  forwardType,
  handleForwardCollection,
  handleMultiForwardCollection,
  handleMultiDeleteCollection
} = useCollection()

// 响应式数据
const searchKeyword = ref('')
const activeCategory = ref('all')
const showCloudStorage = ref(false)
const cloudStorageType = ref('shared') // shared | hidden
const cloudStorageSliderRef = ref(null)

// 多选相关状态
const MAX_SELECT_COUNT = 99
const selectedIds = ref(new Set()) // 使用 Set 维护选中的 ID
const selectedCollectionsMap = ref(new Map()) // 使用 Map 存储选中项的完整数据对象

// 计算是否显示搜索结果页面
const showSearchResult = computed(() => {
  return searchKeyword.value && searchKeyword.value.trim() !== ''
})

// 右键菜单相关
const contextMenuRef = ref(null)
const currentContextItem = ref(null)

// 搜索结果组件 ref
const searchResultRef = ref(null)

// 计算属性
const collectionList = computed(() => {
  return collections.value.map(item => ({
    ...item,
    isSelected: selectedIds.value.has(item.id)
  }))
})

// 获取所有选中的完整数据对象
const selectedCollections = computed(() => {
  return Array.from(selectedCollectionsMap.value.values())
})

// 分类配置
const categoryList = ref([
  { type: 'all', label: getI18nPath('all'), icon: all },
  { type: 'recent', label: getI18nPath('recent'), icon: recent },
  { type: '8', label: getI18nPath('link'), icon: link },
  { type: '6', label: getI18nPath('img'), icon: img },
  { type: 'message', label: getI18nPath('message'), icon: message },
  { type: '7', label: getI18nPath('file'), icon: file },
  { type: '13', label: getI18nPath('audio'), icon: audio },
  { type: '14', label: getI18nPath('systemForward'), icon: system }
])

// 获取当前分类标签
const getCurrentCategoryLabel = () => {
  const category = categoryList.value.find(cat => cat.type === activeCategory.value)
  return category ? category.label : getI18nPath('all')
}

// 获取收藏列表
const getCollectionListByType = async (isLoading = true) => {
  const params = activeCategory.value
  await getCollectionsByType(params,isLoading)
 
}
const collectConentRef = ref(null)
// 切换分类
const switchCategory = async (type) => {
  activeCategory.value = type
  showCloudStorage.value = false // 切换分类时隐藏云盘
  // 清除云盘菜单选中状态
  cloudStorageSliderRef.value?.setActiveType('')
  // 如果在搜索状态下切换分类，清空搜索
  if (searchKeyword.value && searchKeyword.value.trim() !== '') {
    searchKeyword.value = ''
  }
  await filterByType(type === 'all' ? null : type)
  // 注意：不清空 selectedIds，保持多选状态
   nextTick(() => {
    // 滚动到顶部
    collectConentRef.value?.scrollTop && (collectConentRef.value.scrollTop = 0)
  })
}
const updateSpaceType = (type) => {
   cloudStorageSliderRef.value?.setActiveTypeBySpaceType(type)
   handleCloudStorageMenu(type)
}

// 搜索处理
const handleSearch = async () => {
  // 如果有搜索关键词，重置分类选择
  if (searchKeyword.value && searchKeyword.value.trim() !== '') {
    activeCategory.value = 'search'
    await searchCollections(searchKeyword.value)
  }else{
     activeCategory.value = 'all'
     getCollectionListByType()
  }
}

// 处理卡片点击事件
const handleCardClick = async (item) => {
  // 如果处于多选状态，直接返回，不执行任何操作
  if(multiSelectShow.value){
    return
  }
  // 点击卡片直接更新操作时间
  await handleUpdateOperateTime(item.id)
}
const handleForwardCollectionFun = async (item) => {
  await handleForwardCollection(item)
  handleUpdateOperateTime(item.id)
}

// 更新操作时间
const handleUpdateOperateTime = async (id) => {
  const success = await updateOperateTime(id)
  if (success) {
    getCollectionListByType()
  }
}

// 处理右键菜单
const handleContextMenu = (event, item) => {
  if(multiSelectShow.value&&props.source==='collect'){
    return
  }
  // 不支持的类型不显示右键菜单
  const supportedTypes = ['6', '7', '8', '9', '10', '12', '13','14', ...oldCompatibleType]
  if (!supportedTypes.includes(item.fileType)) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  currentContextItem.value = item
  contextMenuRef.value?.show(event, item)
}
const handleSearchResultContextMenu = ({event,item})=>{
  handleContextMenu(event, item)
}

// 处理删除收藏
const handleDeleteCollection = async (item) => {
  try {
    const success = await removeCollection(item.id)
    if (success) {
     createMessage(getI18nPath('deleteSuccess'))
      if(searchKeyword.value){
        await handleSearch()
      }else{
        await getCollectionListByType()
      }
    } else {
      createMessage(getI18nPath('deleteFail'))
    }
  } catch (error) {
    console.error('删除收藏失败:', error)
  }
}

// 关闭右键菜单
const handleCloseContextMenu = () => {
  currentContextItem.value = null
}

const multiSelectShow = ref(false)
// 通过 provide 将 multiSelectShow 传递给子组件
provide('multiSelectShow', multiSelectShow)
provide('source', props.source)
// 处理多选
const handleMultiSelect = (item) => {
  multiSelectShow.value = true
  // 清除右键菜单阴影状态
  currentContextItem.value = null
  // 清空之前的选中，只选中当前项
  selectedIds.value.clear()
  selectedCollectionsMap.value.clear()
  selectedIds.value.add(item.id)
  selectedCollectionsMap.value.set(item.id, item)
}

// 处理多选取消
const handleMultiCancel = () => {
  multiSelectShow.value = false
  selectedIds.value.clear()
  selectedCollectionsMap.value.clear()
}

// 处理选中项
const handleSelectItem = (event, item) => {
  event.preventDefault()
  event.stopPropagation()
  
  // 不支持的类型不允许多选
  const supportedTypes = ['6', '7', '8', '9', '10', '12', '13','14', ...oldCompatibleType]
  if (!supportedTypes.includes(item.fileType)) {
    return
  }
  
  if (selectedIds.value.has(item.id)) {
    // 已选中，取消选中
    selectedIds.value.delete(item.id)
    selectedCollectionsMap.value.delete(item.id)
  } else {
    // 未选中，检查是否超过最大数量
    if (selectedIds.value.size >= MAX_SELECT_COUNT) {
      createMessage(getI18nPath('maxSelectCount') || '超出最大选中数量99条')
      return
    }
    selectedIds.value.add(item.id)
    selectedCollectionsMap.value.set(item.id, item)
  }
}

// 包装器：处理多选转发
const handleMultiForwardWrapper = async () => {
  await handleMultiForwardCollection(selectedCollections.value)
  // 转发完成后不自动关闭多选，等用户确认转发成功再关闭
}

// 包装器：处理多选删除
const handleMultiDeleteWrapper = async () => {
  await handleMultiDeleteCollection()
  // 删除成功后关闭多选模式并清空选中
  selectedIds.value.clear()
  selectedCollectionsMap.value.clear()
  multiSelectShow.value = false
}

const handleSubmitForwardComplete = () => {
  multiSelectShow.value = false
  selectedIds.value.clear()
  selectedCollectionsMap.value.clear()
}

// 供外部调用：直接发送选中的收藏
const handleSendSelected = async () => {
  if (selectedCollections.value.length === 0) {
    createMessage('请至少选择一条收藏')
    return false
  }
  
  // 调用转发处理，生成转发消息
  await handleMultiForwardCollection(selectedCollections.value)
  return true
}

// 收藏组件 ref 管理
const collectionItemRefs = ref(new Map())
const setCollectionItemRef = (el, id) => {
  if (el) {
    collectionItemRefs.value.set(id, el)
  } else {
    collectionItemRefs.value.delete(id)
  }
}

// 处理打开收藏
const handleOpenCollection = async (item) => {
  try {
    let componentInstance
    
    // 判断是否在搜索结果页面
    if (showSearchResult.value && searchResultRef.value) {
      // 从搜索结果组件的 ref map 中获取
      componentInstance = searchResultRef.value.searchItemRefs?.get(item.id)
    } else {
      // 从正常列表的 ref map 中获取
      componentInstance = collectionItemRefs.value.get(item.id)
    }
    
    if (componentInstance && typeof componentInstance.openCollectItem === 'function') {
      componentInstance.openCollectItem()
    } else {
      console.error('组件实例或 openCollectItem 方法不存在')
      return
    }
    // 更新操作时间
    await handleUpdateOperateTime(item.id)
  } catch (error) {
    console.error('打开收藏失败:', error)
  }
}
const collectMaxFileSize = ref(0)
const collectFileSum = ref(0)
const usedPercentage = ref(0)
const getCollectFiSize = async () => {
  const totalSize = await getUserState("collectMaxFileSize")||0
  const usedSize = await getUserState("collectFileSum")||0
  collectMaxFileSize.value = formatBytes(totalSize,1)
  collectFileSum.value = formatBytes(usedSize,1)
  usedPercentage.value = Number((usedSize/totalSize*100).toFixed(1))||0
}

// 处理云盘菜单点击
const handleCloudStorageMenu = (type) => {
  // console.log('云盘菜单点击:', type)
  showCloudStorage.value = true
  cloudStorageType.value = type
  // 清空搜索和分类选中状态
  searchKeyword.value = ''
  activeCategory.value = ''
}
// 组件挂载时获取数据
onMounted(async() => {
 // 如果来源是 editor，默认打开多选模式
 if (props.source === 'editor') {
   multiSelectShow.value = true
 }
 getCollectFiSize()
 getCollectionListByType()
 nextTick(async () => {
  await syncCollectToTable()
  getCollectionListByType(false)
 })
})

// 暴露给父组件使用
defineExpose({
  selectedCollections,
  selectedIds,
  selectedCollectionsMap,
  handleSendSelected,
  forwardSessionShow,
  forwardMsgList,
  forwardType
})

</script>

<style lang="less" scoped>
::-webkit-scrollbar{
  width: 8px;
}
.collect {
  width: 100%;
  height: 100%;
  display: flex;
  background-color: #EDEDED;
}

// 左侧分类导航
.collect-sidebar {
  width: 280px;
  height: 100%;
  background-color: #ffffff;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid #D5D5D5;
  .sidebar-header {
    padding: 16px 16px;
    border-bottom: 1px solid #dddddd;
    -webkit-app-region: drag;    
    .search-box{
      -webkit-app-region: no-drag;    
    }
    :deep(.el-input__wrapper) {
        background: #eaeaea !important;
        font-size: 12px;
    }
  }
  
  .category-list {
    flex: 1;
    padding: 0;
    overflow-y: auto;
    
    .category-item {
      display: flex;
      align-items: center;
      padding: 16px 20px;
      cursor: pointer;
      transition: all 0.2s;
      border-radius: 0;
      margin: 0;
      
      &:hover {
        background-color: #DEDEDE;
      }
      
      &.active {
        background-color: #DEDEDE;
        
        .category-name {
          color: #1890ff;
          font-weight: 500;
        }
      }
      
      .category-icon {
        margin-right: 12px;
        color: #666666;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        img {
            width: 20px;
            height: 20px;
          }
      }
      
      .category-info {
        flex: 1;
        
        .category-name {
          font-size: 14px;
          color: #000;
          font-weight: 400;
        }
      }
    }
  }


  .collect-size {
    padding: 16px;
    p {
      width: 100%;
      font-size: 14px;
      text-align: center;
    }
    .collect-size-progress {
      width: 100%;
      margin: 0;
      margin-bottom: 10px;
    }
    :deep(.el-progress__text) {
      font-size: 12px;
      color: #333333;
    }
  }
}

// 右侧主内容区
.collect-main {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #EDEDED;
  margin-left: 1px;
  
  .main-header {
    padding: 26px 32px 20px;
    background-color: #EDEDED;
    border-bottom: 1px solid #D5D5D5;
    -webkit-app-region: drag;    

    .header-title {
      h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 500;
        color: #333333;
      }
    }
  }
  
  .collect-content {
    flex: 1;
    padding: 16px 40px 16px 0px;
    overflow-y: auto;
    background-color: #EDEDED;
    margin-right: 10px;
    .empty-state {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 400px;
    }
    
    .collection-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
      &-item-container {
        display: flex;
        align-items: center;
        .item-checkbox-container {
          width: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
          :deep(.el-checkbox__inner) {
            width: 20px;
            height: 20px;
            border-radius: 20px;
            // 取消原本动画
            transition: all 0s;
            border: 1px solid #b0b0b0;
            &::after {
              // 取消原本动画
              transition: all 0s;
            }
          }
        }
        .collection-list-item{
            background-color: #ffffff;
            border-radius: 8px;
          }
      }
      &-item {
        flex: 1;
        min-width: 0;
        &.context-active {
          background-color: #e1e0e0;
        }
      }
    }
  }
}

.sync-loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100px;
  p {
    margin: 0;
    color: #333333;
    text-align: center;
  }
  :deep(.el-icon) {
    font-size: 30px;
    color: #333333;
    margin-bottom: 10px;
    animation: loading 2s linear infinite;
  }
}
@keyframes loading {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.empty-state {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 300px;
}
.greyBg {
  background-color: #EDEDED;
}
.collect :deep(.el-checkbox__input.is-checked .el-checkbox__inner),
.collect :deep(.el-checkbox__input.is-indeterminate .el-checkbox__inner) {
  border: none !important;
}
</style>