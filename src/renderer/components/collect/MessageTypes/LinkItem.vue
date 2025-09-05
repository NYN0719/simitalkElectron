<template>
  <div class="link-item" @click="handleClick">
    <div class="item-content">
      <div class="item-title">{{ item.fileName }}</div>
    </div>
    
    <div class="item-right">
      <div class="item-icon">
        <el-icon size="24">
          <Link />
        </el-icon>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Link } from '@element-plus/icons-vue'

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
}


</script>

<style lang="less" scoped>
.link-item {
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  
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
    position: absolute;
    top: 16px;
    right: 16px;
    
    .item-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: 8px;
      border: 2px dashed #d9d9d9;
      background-color: #fafafa;
      
      .el-icon {
        color: #999999;
      }
    }
  }
}
</style>