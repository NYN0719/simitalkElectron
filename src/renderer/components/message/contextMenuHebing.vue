<template>
  <div v-if="showMenu" class="context-menu" :style="menuPosition">
    <div class="menu-item" @click="handleCopy">复制</div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { ElMessage } from 'element-plus';

const props = defineProps({
  content: {
    type: String,
    required: true
  },
  selectedText: {
    type: String,
    default: ''
  }
});

const showMenu = ref(false);
const menuPosition = ref({
  top: '0px',
  left: '0px'
});

const show = (x, y) => {
  showMenu.value = true;
  menuPosition.value = {
    top: `${y}px`,
    left: `${x}px`
  };
};

const hide = () => {
  showMenu.value = false;
};

const handleCopy = () => {
  const textToCopy = props.selectedText || props.content;
  
  navigator.clipboard.writeText(textToCopy)
    .then(() => {
      ElMessage.success('复制成功');
      hide();
    })
    .catch(() => {
      ElMessage.error('复制失败');
    });
};

defineExpose({
  show,
  hide
});
</script>

<style scoped lang="less">
.context-menu {
  position: fixed;
  background: white;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 1000;

  .menu-item {
    padding: 8px 16px;
    cursor: pointer;
    
    &:hover {
      border-radius: 8px;
      background-color: #f5f7fa;
    }
  }
}
</style>