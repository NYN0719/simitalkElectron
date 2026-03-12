<template>
  <div class="search-result">
    <!-- 搜索结果标题 -->
    <div class="search-header">
      <h3> {{ getI18nPath('searchResult',{searchKeyword}) }} ({{ filteredResults.length }}) </h3>
    </div>

    <!-- 搜索范围筛选 -->
    <div class="search-filters" v-if="availableFilters.length > 1">
      <span class="filter-label">{{ getI18nPath('searchRange') }}</span>
      <div class="filter-buttons">
        <button 
          v-for="filter in availableFilters"
          :key="filter.key"
          :class="['filter-btn', { active: activeFilter === filter.key }]"
          @click="setActiveFilter(filter.key)"
        >
          {{ filter.label }}
        </button>
      </div>
    </div>

    <!-- 搜索结果列表 -->
    <div class="search-results" v-loading="loading">
      <div v-if="filteredResults.length === 0" class="empty-state">
        <el-empty :description="getI18nPath('noData')" />
      </div>
      
      <div v-else class="result-list" ref="searchResultsRef">
        <div 
          v-for="item in filteredResults" 
          :key="item.id"
          class="search-result-item-container"
          @click="handleSelectItemClick($event, item)"
        >
          <div class="item-checkbox-container">
            <el-checkbox v-show="props.multiSelectShow" v-model="item.isSelected" class="item-checkbox"></el-checkbox>
          </div>
          <div 
            :class="['search-result-item-content', { 'context-active': contextItem?.id === item.id }]"
            @contextmenu="handleContextMenu($event, item)"
          >
          <!-- 图片与视频 -->
          <ImageItem
            v-if="item.fileType === '6'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />
          <VideoItem
            v-else-if="item.fileType === '12'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />

          <!-- 文件 -->
          <FileItem
            v-else-if="item.fileType === '7'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />

          <!-- 链接 -->
          <LinkItem
            v-else-if="item.fileType === '8'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
            @click="handleCardClick(item)"
          />

          <!-- 聊天记录 -->
          <ChatItem
            v-else-if="item.fileType === '9' || item.fileType === '10'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />
          <!-- 语音 -->
          <VoiceItem
            v-else-if="item.fileType === '13'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />
          <!-- 系统转发 -->
          <SystemForwardItem
            v-else-if="item.fileType === '14'"
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />
          <!-- 其他类型，使用文件组件 -->
          <FileItem
            v-else
            :ref="el => setSearchItemRef(el, item.id)"
            :item="item"
          />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, provide } from 'vue'
import { ElEmpty } from 'element-plus'
import { VideoItem, ImageItem, FileItem, LinkItem, ChatItem, VoiceItem, SystemForwardItem } from './MessageTypes'
import { formatDay } from '@/common/utils/time'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { getI18nPath: getCollectI18nPath } = useI18nPath('message.renderer.components.collect.index');

const props = defineProps({
  searchKeyword: {
    type: String,
    default: ''
  },
  searchResults: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  multiSelectShow: {
    type: Boolean,
    default: false
  },
  selectedIds: {
    type: Set,
    default: () => new Set()
  },
  maxSelectCount: {
    type: Number,
    default: 99
  },
  source: {
    type: String,
    default: 'collect'
  },
  contextItem: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['item-click', 'contextmenu', 'select-item'])

// 提供 multiSelectShow 给子组件
// provide('multiSelectShow', computed(() => props.multiSelectShow))
// provide('source', computed(() => props.source))

const activeFilter = ref('all')
const searchResultsRef = ref(null)

// 搜索结果组件 ref 管理
const searchItemRefs = ref(new Map())
const setSearchItemRef = (el, id) => {
  if (el) {
    searchItemRefs.value.set(id, el)
  } else {
    searchItemRefs.value.delete(id)
  }
}

// 设置筛选器
const setActiveFilter = (filter) => {
  activeFilter.value = filter
  // 重新应用高亮
  nextTick(() => {
    applyHighlight()
  })
}

// 文件类型映射
const fileTypeMap = {
  '6': { key: 'image', label: getI18nPath('image'), filter: (item) => item.fileType === '6' },
  '12': { key: 'video', label: getI18nPath('video'), filter: (item) => item.fileType === '12' },
  '7': { key: 'file', label: getI18nPath('file'), filter: (item) => item.fileType === '7' },
  '8': { key: 'link', label: getI18nPath('link'), filter: (item) => item.fileType === '8' },
  'message': { key: 'message', label: getI18nPath('message'), filter: (item) => item.fileType === '9' || item.fileType === '10' },
  '14': { key: 'systemForward', label: getCollectI18nPath('systemForward'), filter: (item) => item.fileType === '14' }
}

// 计算可用的筛选器
const availableFilters = computed(() => {
  if (!props.searchResults || props.searchResults.length === 0) {
    return [];
  }

  // 构建筛选器数组
  const filters = [];
  
  // 总是添加"全部"选项
  filters.push({
    key: 'all',
    label: getI18nPath('all')
  });

  // 根据实际存在的类型添加筛选器
  const typeSet = new Set(props.searchResults.map(item => {
    if (item.fileType === '6') return 'image';
    if (item.fileType === '12') return 'video';
    if (item.fileType === '7') return 'file';
    if (item.fileType === '8') return 'link';
    if (item.fileType === '9' || item.fileType === '10') return 'message';
    if (item.fileType === '14') return 'systemForward';
    return null;
  }).filter(Boolean));

  Array.from(typeSet).forEach(typeKey => {
    const typeInfo = Object.values(fileTypeMap).find(t => t.key === typeKey);
    if (typeInfo) {
      filters.push({
        key: typeKey,
        label: typeInfo.label
      });
    }
  });

  return filters;
});

// 过滤搜索结果
const filteredResults = computed(() => {
  if (activeFilter.value === 'all') {
    return props.searchResults
  }
  
  const typeInfo = Object.values(fileTypeMap).find(t => t.key === activeFilter.value)
  if (typeInfo) {
    return props.searchResults.filter(typeInfo.filter)
  }
  
  return props.searchResults
})

// 应用高亮效果
const applyHighlight = () => {
  if (!props.searchKeyword || !props.searchKeyword.trim()) {
    clearHighlight()
    return
  }
  
  nextTick(() => {
    if (searchResultsRef.value) {
      clearHighlight()
      highlightText(props.searchKeyword.trim(), searchResultsRef.value)
    }
  })
}

// 清除高亮
const clearHighlight = () => {
  if (searchResultsRef.value) {
    const marks = searchResultsRef.value.querySelectorAll('mark')
    marks.forEach(mark => {
      const parent = mark.parentNode
      parent.replaceChild(document.createTextNode(mark.textContent), mark)
      parent.normalize()
    })
  }
}

// 检查是否应该跳过该元素（不进行高亮）
const shouldSkipElement = (element) => {
  // 检查当前元素及其所有父元素是否包含需要过滤的class
  let currentElement = element
  while (currentElement && currentElement !== searchResultsRef.value) {
    if (currentElement.classList) {
      // 过滤掉 file-size 和 create-time 类
      if (currentElement.classList.contains('file-size') || 
          currentElement.classList.contains('create-time')) {
        return true
      }
    }
    currentElement = currentElement.parentElement
  }
  return false
}

// 高亮文本
const highlightText = (searchText, container) => {
  const regex = new RegExp(`(${escapeRegExp(searchText)})`, 'gi')
  
  // 获取所有文本节点
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    null,
    false
  )
  
  const textNodes = []
  let node
  while (node = walker.nextNode()) {
    // 跳过已经是mark元素的子节点
    if (node.parentNode.tagName !== 'MARK') {
      // 检查父元素是否包含需要过滤的class
      if (!shouldSkipElement(node.parentNode)) {
        textNodes.push(node)
      }
    }
  }
  
  textNodes.forEach(textNode => {
    const text = textNode.nodeValue
    if (regex.test(text)) {
      const fragment = document.createDocumentFragment()
      let lastIndex = 0
      let match
      
      regex.lastIndex = 0 // 重置正则表达式
      while ((match = regex.exec(text)) !== null) {
        // 添加匹配前的文本
        if (match.index > lastIndex) {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)))
        }
        
        // 创建高亮元素
        const mark = document.createElement('mark')
        mark.textContent = match[0]
        fragment.appendChild(mark)
        
        lastIndex = match.index + match[0].length
        
        // 防止无限循环
        if (match.index === regex.lastIndex) {
          regex.lastIndex++
        }
      }
      
      // 添加剩余文本
      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)))
      }
      
      // 替换原文本节点
      textNode.parentNode.replaceChild(fragment, textNode)
    }
  })
}

// 转义正则表达式特殊字符
const escapeRegExp = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// 处理卡片点击
const handleCardClick = (item) => {
  emit('item-click', item)
}
// 处理项目点击
const handleItemClick = (item) => {
  // 如果处于多选状态，不触发点击事件
  if (props.multiSelectShow) {
    return
  }
  emit('item-click', item)
}

// 处理选择项目点击（包含多选逻辑）
const handleSelectItemClick = (event, item) => {
  if (props.multiSelectShow) {
    // 多选模式，触发选择事件
    emit('select-item', event, item)
  } else {
    // 普通模式，触发点击事件
    handleItemClick(item)
  }
}

// 监听搜索关键词和结果变化，重新应用高亮
watch([() => props.searchKeyword, () => props.searchResults], () => {
  applyHighlight()
}, { flush: 'post' })

// 监听过滤结果变化
watch(filteredResults, () => {
  applyHighlight()
}, { flush: 'post' })

const handleContextMenu = (event, item) => {
  emit('contextmenu', { event, item })
}
onMounted(() => {
  applyHighlight()
})

// 暴露给父组件
defineExpose({
  searchItemRefs
})
</script>

<style lang="less" scoped>
::-webkit-scrollbar{
  width: 8px;
}
.search-result {
  width: 100%;
  // height: 100%;
  background-color: #EDEDED;
  display: flex;
  flex-direction: column;
  flex:1;
  overflow: auto
}

.search-header {
  padding: 24px 32px 16px;
  background-color: #EDEDED;
  border-bottom: 1px solid #D5D5D5;
  max-width: calc(100vw - 305px);
  box-sizing: border-box;
  app-region: drag;
  h3 {
    margin: 0;
    font-size: 20px;
    font-weight: 500;
    color: #333333;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.search-filters {
  padding: 16px 32px;
  background-color: #EDEDED;
  display: flex;
  align-items: center;
  gap: 12px;
  
  .filter-label {
    font-size: 14px;
    color: #666666;
  }
  
  .filter-buttons {
    display: flex;
    gap: 8px;
    
    .filter-btn {
      padding: 6px 16px;
      border: none;
      border-radius: 16px;
      background-color: #E5E5E5;
      color: #666666;
      font-size: 13px;
      cursor: pointer;
      transition: all 0.2s;
      
      &:hover {
        background-color: #D0D0D0;
      }
      
      &.active {
        background-color: #1890FF;
        color: #ffffff;
      }
    }
  }
}

.search-results {
  flex: 1;
  padding: 16px 0px;
  overflow-y: auto;
  background-color: #EDEDED;
  margin-right: 10px;
  .empty-state {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 400px;
  }
  
  .result-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    
    .search-result-item-container {
      display: flex;
      align-items: center;
      cursor: pointer;
    }
    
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
    
    .search-result-item-content {
      flex: 1;
      min-width: 0;
      background-color: #ffffff;
      border-radius: 8px;
      &.context-active {
        background-color: #e1e0e0;
      }
    }
    
    .result-item {
      background-color: #ffffff;
      border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      transition: all 0.2s;
      cursor: pointer;
      padding: 16px;
      display: flex;
      flex-direction: column;
      
      &:hover {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      }
      
      .item-info {
        display: flex;
        justify-content: space-between;
        align-items: center;
        
        .sender-name {
          font-size: 14px;
          color: #999999;
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: calc(100vw - 600px);
        }
        
        .create-time {
          font-size: 12px;
          color: #cccccc;
          margin-left: 8px;
          flex-shrink: 0;
        }
      }
    }
  }
}

// 高亮样式 - 使用全局样式以确保能够应用到动态生成的mark元素
:deep(mark) {
  background-color: transparent !important;
  color: #3988FF !important;
  border-radius: 2px;
  font-weight: 500;
}
</style>