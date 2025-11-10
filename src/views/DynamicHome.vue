<template>
  <component :is="currentComponent" />
</template>

<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

// 根据是否有 communityId 参数来决定显示哪个组件
const currentComponent = computed(() => {
  if (route.query.communityId) {
    // 有 communityId 参数，显示 homeView
    return defineAsyncComponent(() => import('./chainless/homeView.vue'))
  } else {
    // 无参数，显示 overView
    return defineAsyncComponent(() => import('./overView.vue'))
  }
})
</script>

