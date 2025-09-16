<template>
  <div 
    ref="dropdownRef"
    class="user-menu-dropdown" 
    v-if="visible" 
    @click.stop
    :style="dropdownStyle"
  >
    <!-- 调试信息 -->
    <div class="menu-item" @click="handleRecommend">
      <span>推荐名片给朋友</span>
    </div>
    <div class="menu-item" @click="handleReport">
      <span>举报</span>
    </div>
    <div class="menu-item" @click="handleBlacklist">
      <span>加入黑名单</span>
    </div>
    <div class="menu-item danger" @click="handleDelete">
      <span>删除联系人</span>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, computed, ref } from 'vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  userId: {
    type: [String, Number],
    default: ''
  }
});
const emit = defineEmits(['delete', 'close']);

const dropdownRef = ref(null);

//定位计算
const dropdownStyle = computed(() => {
  if (!props.visible) return {};
  const buttonElement = dropdownRef.value?.parentElement;
  if (!buttonElement) return { left: '0px', top: '100%' };
  
  const isUserInfoCard = buttonElement.closest('.userinfo-card-main');
  
  let left = '0px';
  let top = '100%';
  
  if (isUserInfoCard) {
    // userInfoCard 中：从左侧对齐
    left = '0px';
  } else {
    // friendList 中：向左偏移
    left = '-130px';
  }
  
  return {
    left,
    top
  };
});

// 点击外部区域关闭菜单
const handleClickOutside = (event) => {
  if (props.visible) {
    emit('close');
  }
};
onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
// 推荐好友
const handleRecommend = () => {
  emit('close');
};
// 举报
const handleReport = () => {
  emit('close');
};
// 加入黑名单

const handleBlacklist = () => {
  emit('close');
};
// 删除联系人
const handleDelete = () => {
  emit('close');
};
</script>

<style scoped lang="less">
.user-menu-dropdown {
  position: absolute;
  background: #f5f5f5;
  width: 130px;
  padding: 5px;
  border-radius: 5px;
  line-height: 25px;
  z-index: 9999;
  box-shadow: 2px 0 2px #ccc;
  
  .menu-item {
    padding: 4px 10px;
    cursor: pointer;
    border-radius: 3px;
    min-height: 25px;
    display: flex;
    align-items: center;
    &:hover {
      background: #5f98f6;
      color: #fff;
    }
    
    &.danger {
      color: #ff4d4f;
      &:hover {
        background: #ff4d4f;
        color: #fff;
      }
    }
    
    span {
      font-size: 14px;
    }
  }
}
</style>
