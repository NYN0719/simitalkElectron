<template>
  <div class="virtual-grid-container" ref="container" @scroll="handleScroll">
    <div class="virtual-grid-phantom" :style="{ height: totalHeight + 'px' }"></div>
    <div class="virtual-grid-content" :style="{ transform: `translateY(${offset}px)` }">
      <div v-for="row in visibleRows" :key="row.index" class="virtual-grid-row">
        <div
          v-for="(item,itemIndex) in row.items"
          :key="item[itemKey]"
          class="virtual-grid-item"
          :style="{ height: itemHeight + 'px' }"
        >
          <slot :item="item" :index="row.index*itemsPerRow+itemIndex"></slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const props = defineProps({
  data: {
    type: Array,
    required: true
  },
  itemKey: {
    type: String,
    default: 'id'
  },
  itemHeight: {
    type: Number,
    required: true
  },
  itemsPerRow: {
    type: Number,
    default: 3
  },
  rowGap: {
    type: Number,
    default: 10
  },
  columnGap: {
    type: Number,
    default: 10
  },
  buffer: {
    type: Number,
    default: 2
  }
})

const container = ref(null)
const scrollTop = ref(0)
const containerHeight = ref(0)

// 将数据分组为每行3个
const groupedData = computed(() => {
  const rows = []
  for (let i = 0; i < props.data.length; i += props.itemsPerRow) {
    rows.push({
      index: Math.floor(i / props.itemsPerRow),
      items: props.data.slice(i, i + props.itemsPerRow)
    })
  }
  return rows
})

// 计算总行数
const totalRows = computed(() => {
  return Math.ceil(props.data.length / props.itemsPerRow)
})

// 计算总高度（行高+行间距）
const totalHeight = computed(() => {
  return totalRows.value * (props.itemHeight + props.rowGap) - props.rowGap
})

// 计算可见行范围
const startRow = computed(() => {
  const rowHeight = props.itemHeight + props.rowGap
  return Math.max(0, Math.floor(scrollTop.value / rowHeight) - props.buffer)
})

const endRow = computed(() => {
  const rowHeight = props.itemHeight + props.rowGap
  return Math.min(
    totalRows.value - 1,
    Math.floor((scrollTop.value + containerHeight.value) / rowHeight) + props.buffer
  )
})

// 计算偏移量
const offset = computed(() => {
  return startRow.value * (props.itemHeight + props.rowGap)
})

// 可见行数据
const visibleRows = computed(() => {
  return groupedData.value.slice(startRow.value, endRow.value + 1)
})

// 处理滚动
const handleScroll = () => {
  scrollTop.value = container.value.scrollTop
}

// 初始化
onMounted(() => {
  containerHeight.value = container.value.clientHeight
  window.addEventListener('resize', () => {
    containerHeight.value = container.value.clientHeight
  })
})
</script>

<style scoped>
.virtual-grid-container {
  position: relative;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100%;
  width: 100%;
  &::-webkit-scrollbar {
    width: 6px; /* 滚动条宽度 */
  }
}

.virtual-grid-phantom {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  z-index: -1;
}

.virtual-grid-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
}

.virtual-grid-row {
  display: flex;
  margin-bottom: v-bind('rowGap + "px"');
  gap: v-bind('columnGap + "px"');
}

.virtual-grid-item {
  min-width: 0;
  box-sizing: border-box;
}
</style>