# 自定义滚动条使用文档

## 功能特性

✅ 隐藏原生滚动条,使用自定义样式  
✅ 滚动条悬浮显示,不占据布局空间  
✅ 支持鼠标拖拽、点击跳转、滚轮滚动  
✅ 自动检测内容变化并更新滚动条  
✅ 支持自定义颜色、宽度等样式  
✅ 提供多种使用方式,灵活集成  

---

## 三种使用方式

### 方式 1: Vue 指令 (推荐 ⭐⭐⭐⭐⭐)

**适用场景**: 需要快速给现有元素添加自定义滚动条

#### 1.1 全局注册 (在 main.js)

```javascript
import { createApp } from 'vue'
import App from './App.vue'
import { setupCustomScrollDirective } from '@/common/directives/customScroll'

const app = createApp(App)
setupCustomScrollDirective(app)
app.mount('#app')
```

#### 1.2 组件中使用

```vue
<template>
  <!-- 基础使用 -->
  <div v-custom-scroll class="message-list">
    <div v-for="msg in messages" :key="msg.id">
      {{ msg.content }}
    </div>
  </div>

  <!-- 自定义配置 -->
  <div 
    v-custom-scroll="{
      thumbColor: 'rgba(24, 144, 255, 0.3)',
      thumbHoverColor: 'rgba(24, 144, 255, 0.6)',
      thumbWidth: 8,
      autoHide: true
    }"
    style="height: 500px;"
  >
    <div>内容...</div>
  </div>
</template>

<style scoped>
.message-list {
  height: 600px;
  background: #f5f5f5;
}
</style>
```

#### 1.3 局部注册

```vue
<script setup>
import customScroll from '@/common/directives/customScroll'

// 定义局部指令
const vCustomScroll = customScroll
</script>

<template>
  <div v-custom-scroll style="height: 400px;">
    内容...
  </div>
</template>
```

---

### 方式 2: 组合式函数 (推荐 ⭐⭐⭐⭐)

**适用场景**: 需要通过代码控制滚动,如滚动到底部、获取滚动位置等

```vue
<template>
  <div ref="scrollRef" style="height: 500px;">
    <div v-for="item in list" :key="item.id">
      {{ item.text }}
    </div>
  </div>

  <button @click="scrollToTop()">滚动到顶部</button>
  <button @click="scrollToBottom()">滚动到底部</button>
  <button @click="scrollTo(200)">滚动到 200px</button>
</template>

<script setup>
import { ref } from 'vue'
import { useCustomScroll } from '@/composables/useCustomScroll'

const list = ref([...Array(50)].map((_, i) => ({ id: i, text: `Item ${i}` })))

// 使用自定义滚动条
const { 
  scrollRef, 
  scrollToTop, 
  scrollToBottom, 
  scrollTo,
  getScrollContainer,
  updateSize
} = useCustomScroll({
  thumbColor: 'rgba(0, 0, 0, 0.3)',
  thumbWidth: 6,
  autoHide: true
})

// 获取滚动容器 (用于监听滚动事件等)
const handleGetContainer = () => {
  const container = getScrollContainer()
  console.log('滚动容器:', container)
}

// 内容变化后手动更新 (一般不需要,会自动检测)
const handleUpdate = () => {
  updateSize()
}
</script>
```

---

### 方式 3: 组件包装器 (推荐 ⭐⭐⭐)

**适用场景**: 需要封装独立的滚动区域,并监听滚动事件

```vue
<template>
  <CustomScrollContainer
    :height="600"
    :thumb-color="'rgba(24, 144, 255, 0.3)'"
    :thumb-hover-color="'rgba(24, 144, 255, 0.6)'"
    :thumb-width="8"
    :auto-hide="true"
    @scroll="onScroll"
    @scroll-to-top="onScrollToTop"
    @scroll-to-bottom="onScrollToBottom"
    ref="scrollContainerRef"
  >
    <div v-for="item in list" :key="item.id" class="item">
      {{ item.text }}
    </div>
  </CustomScrollContainer>

  <button @click="handleScrollToBottom">滚动到底部</button>
</template>

<script setup>
import { ref } from 'vue'
import CustomScrollContainer from '@/components/CustomScrollContainer.vue'

const list = ref([...Array(50)].map((_, i) => ({ id: i, text: `Item ${i}` })))
const scrollContainerRef = ref(null)

const onScroll = (info) => {
  console.log('滚动信息:', info)
  // info: { scrollTop, scrollHeight, clientHeight, isAtTop, isAtBottom }
}

const onScrollToTop = () => {
  console.log('已滚动到顶部')
}

const onScrollToBottom = () => {
  console.log('已滚动到底部')
  // 可以在这里加载更多数据
}

// 调用组件方法
const handleScrollToBottom = () => {
  scrollContainerRef.value?.scrollToBottom()
}
</script>

<style scoped>
.item {
  padding: 15px;
  border-bottom: 1px solid #eee;
}
</style>
```

---

## 配置选项

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `minThumbHeight` | Number | 20 | 滑块最小高度 (px) |
| `thumbWidth` | Number | 6 | 滑块宽度 (px) |
| `thumbColor` | String | rgba(0,0,0,0.2) | 滑块颜色 |
| `thumbHoverColor` | String | rgba(0,0,0,0.4) | 滑块 hover 颜色 |
| `trackColor` | String | rgba(0,0,0,0.05) | 轨道背景色 |
| `borderRadius` | Number | 3 | 圆角大小 (px) |
| `autoHide` | Boolean | true | 是否自动隐藏滚动条 |
| `hoverShowDelay` | Number | 200 | hover 显示延迟 (ms) |

---

## 常见场景示例

### 场景 1: 聊天消息列表 (自动滚动到底部)

```vue
<template>
  <div ref="messageListRef" v-custom-scroll style="height: 500px;">
    <div v-for="msg in messages" :key="msg.id" class="message-item">
      {{ msg.content }}
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import customScroll from '@/common/directives/customScroll'

const vCustomScroll = customScroll
const messageListRef = ref(null)
const messages = ref([])

// 新消息到来时滚动到底部
watch(() => messages.value.length, async () => {
  await nextTick()
  const scrollbar = messageListRef.value?._customScrollbar
  scrollbar?.scrollToBottom('smooth')
})
</script>
```

### 场景 2: 下拉加载更多

```vue
<template>
  <CustomScrollContainer
    :height="600"
    @scroll="onScroll"
    @scroll-to-top="loadMore"
  >
    <div v-if="loading" class="loading">加载中...</div>
    <div v-for="item in list" :key="item.id">
      {{ item.text }}
    </div>
  </CustomScrollContainer>
</template>

<script setup>
import { ref } from 'vue'
import CustomScrollContainer from '@/components/CustomScrollContainer.vue'

const list = ref([])
const loading = ref(false)

const loadMore = async () => {
  if (loading.value) return
  loading.value = true
  // 加载数据...
  await fetchData()
  loading.value = false
}

const onScroll = (info) => {
  // 滚动到顶部时触发加载
  if (info.isAtTop && !loading.value) {
    loadMore()
  }
}
</script>
```

### 场景 3: 动态内容 (自动更新滚动条)

```vue
<template>
  <div v-custom-scroll style="height: 400px;">
    <!-- 内容动态变化,滚动条会自动更新 -->
    <div v-if="showContent">
      <p v-for="i in 50" :key="i">第 {{ i }} 行内容</p>
    </div>
  </div>

  <button @click="showContent = !showContent">切换内容</button>
</template>

<script setup>
import { ref } from 'vue'
import customScroll from '@/common/directives/customScroll'

const vCustomScroll = customScroll
const showContent = ref(true)

// 内容变化时,滚动条会自动检测并更新尺寸
</script>
```

---

## 方法 API

### 指令方式访问

```javascript
// 获取滚动条实例
const scrollbar = element._customScrollbar

// 滚动到指定位置
scrollbar.scrollTo(200, 'smooth')

// 滚动到顶部
scrollbar.scrollToTop('smooth')

// 滚动到底部
scrollbar.scrollToBottom('smooth')

// 获取滚动容器
const container = scrollbar.getScrollContainer()

// 手动更新滚动条尺寸
scrollbar.updateThumbSize()

// 销毁实例
scrollbar.destroy()
```

### 组合式函数

```javascript
const { 
  scrollRef,       // 绑定到 DOM 的 ref
  scrollTo,        // 滚动到指定位置
  scrollToTop,     // 滚动到顶部
  scrollToBottom,  // 滚动到底部
  getScrollContainer, // 获取滚动容器
  updateSize       // 更新滚动条尺寸
} = useCustomScroll(options)
```

### 组件方式

```javascript
// 通过 ref 调用
const scrollContainerRef = ref(null)

scrollContainerRef.value.scrollTo(200)
scrollContainerRef.value.scrollToTop()
scrollContainerRef.value.scrollToBottom()
scrollContainerRef.value.updateSize()
const container = scrollContainerRef.value.getScrollContainer()
```

---

## 注意事项

1. **容器必须有固定高度**: 确保使用滚动条的容器设置了 `height` 样式
2. **内容超出才显示**: 只有当内容高度超过容器高度时,滚动条才会显示
3. **自动检测变化**: 内容动态变化时会自动更新滚动条,无需手动调用
4. **性能优化**: MutationObserver 会监听 DOM 变化,大量频繁变化时可能影响性能
5. **浏览器兼容**: 支持现代浏览器 (Chrome, Firefox, Safari, Edge)

---

## 常见问题

### Q: 滚动条不显示?
A: 检查容器是否设置了固定高度,内容是否超出容器高度

### Q: 如何自定义滚动条样式?
A: 通过配置项修改颜色、宽度等,或直接修改 CSS 类 `.custom-scroll-bar` 和 `.custom-scroll-thumb`

### Q: 如何在 Electron 中使用?
A: 完全兼容,使用方式相同

### Q: 性能如何?
A: 使用原生滚动 + 自定义渲染,性能接近原生滚动条

---

## 推荐使用方式

| 场景 | 推荐方式 |
|------|---------|
| 快速集成到现有组件 | 指令方式 |
| 需要代码控制滚动 | 组合式函数 |
| 独立的滚动区域 + 事件监听 | 组件方式 |
| 全局统一样式 | 指令方式 + 全局注册 |

---

## 性能优化建议

1. 对于不需要自动隐藏的场景,设置 `autoHide: false` 减少事件监听
2. 大量数据渲染时,结合虚拟滚动使用 (如 `vue-virtual-scroller`)
3. 避免在滚动事件中执行耗时操作,使用防抖/节流
