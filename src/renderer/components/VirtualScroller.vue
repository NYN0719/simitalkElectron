<template>
  <div class="virtual-scroller" ref="scrollContainer">
    <div class="scroller-content" :style="{ height: totalHeight + 'px' }">
      <div class="items-wrapper" :style="{ transform: `translateY(${offset}px)` }">
        <slot v-for="item in visibleItems" :key="item.id" :item="item"></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  items: {
    type: Array,
    required: true
  },
  itemHeight: {
    type: Number,
    default: 80
  },
  buffer: {
    type: Number,
    default: 5
  }
});

const scrollContainer = ref(null);
const scrollTop = ref(0);
const containerHeight = ref(0);

// 计算总高度
const totalHeight = computed(() => props.items.length * props.itemHeight);

// 计算可见区域的起始索引和结束索引
const startIndex = computed(() => {
  const start = Math.floor(scrollTop.value / props.itemHeight) - props.buffer;
  return Math.max(0, start);
});

const endIndex = computed(() => {
  const end = Math.ceil((scrollTop.value + containerHeight.value) / props.itemHeight) + props.buffer;
  return Math.min(props.items.length, end);
});

// 计算可见项
const visibleItems = computed(() => {
  return props.items.slice(startIndex.value, endIndex.value);
});

// 计算偏移量
const offset = computed(() => startIndex.value * props.itemHeight);

// 使用 requestAnimationFrame 优化滚动处理
let ticking = false;
const handleScroll = () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      if (scrollContainer.value) {
        scrollTop.value = scrollContainer.value.scrollTop;
      }
      ticking = false;
    });
    ticking = true;
  }
};

// 使用 ResizeObserver 监听容器大小变化
let resizeObserver;
onMounted(() => {
  if (scrollContainer.value) {
    containerHeight.value = scrollContainer.value.clientHeight;
    scrollContainer.value.addEventListener('scroll', handleScroll, { passive: true });
    
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        containerHeight.value = entry.contentRect.height;
      }
    });
    resizeObserver.observe(scrollContainer.value);
  }
});

onUnmounted(() => {
  if (scrollContainer.value) {
    scrollContainer.value.removeEventListener('scroll', handleScroll);
  }
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
});
</script>

<style scoped>
.virtual-scroller {
  height: 100%;
  overflow-y: auto;
  position: relative;
  will-change: transform;
  contain: strict;
}

.scroller-content {
  position: relative;
  width: 100%;
}

.items-wrapper {
  position: absolute;
  width: 100%;
  will-change: transform;
}
</style>