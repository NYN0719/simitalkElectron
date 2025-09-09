<template>
  <div class="link-item" @click="handleClick">
    <div class="item-content">
      <div class="item-title">{{ item.fileName }}</div>
    </div>
    
    <div class="item-right">
        <img :src="logo" class="logo" alt="" @error="handleLogoError"/>
    </div>
  </div>
</template>

<script setup>
import defaultLogo from '@/assets/collect-link.png'
import { ref, onMounted } from 'vue'

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['click', 'update-time'])

const handleClick = () => {
  emit('click', props.item)
  // 调用更新最新时间的接口
  emit('update-time', props.item.id)
  window.open(props.item.oriFileUrl, '_blank');
}
const logo = ref(defaultLogo)
const handleLogoError = () => {
  logo.value = defaultLogo
}
onMounted(() => {
  logo.value = props.item.linkIconUrl
})

</script>

<style lang="less" scoped>
.link-item {
  display: flex;
  position: relative;
  justify-content: space-between;
  margin-bottom: 10px;
  .item-content {
    flex: 1;
    margin-bottom: 12px;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */
    
    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: 1.4;
      width: 100%;
      max-width: calc(100% - 60px); /* 为右侧图标留出空间 */
    }
  }
  
  .item-right {
    .logo{
      width: 56px;
      height: 56px;
      border-radius: 2px;
    }
  }
}
</style>