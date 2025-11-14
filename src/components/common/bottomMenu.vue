<script setup>
import { defineProps, defineEmits, watch } from 'vue';

const props = defineProps({
  // 控制菜单显示
  visible: {
    type: Boolean,
    default: false
  },
  // 菜单选项列表
  menuOptions: {
    type: Array,
    default: () => [],
    // 格式: [{ label: '选项名', value: '值' }]
  },
  // 当前选中的值
  activeValue: {
    type: [String, Number],
    default: ''
  },
  // 取消按钮文本
  cancelText: {
    type: String,
    default: '取消'
  }
});

const emit = defineEmits(['update:visible', 'select', 'cancel']);

// 监听弹框显示状态，控制页面滚动
watch(() => props.visible, (newVal) => {
  if (newVal) {
    // 弹框显示时，禁止页面滚动
    document.body.style.overflow = 'hidden';
  } else {
    // 弹框隐藏时，恢复页面滚动
    document.body.style.overflow = '';
  }
});

// 关闭菜单
const closeMenu = () => {
  emit('update:visible', false);
  emit('cancel');
};

// 选择菜单项
const handleSelect = (option) => {
  emit('select', option.value);
  emit('update:visible', false);
};
</script>

<template>
  <!-- 底部菜单 - 使用 Teleport 将菜单传送到 body 元素 -->
  <Teleport to="body">
    <transition name="fade">
      <div v-if="visible" class="bottom-menu-mask" @click="closeMenu">
        <transition name="slide-up">
          <div v-if="visible" class="bottom-menu-content" @click.stop>
            <div
              v-for="option in menuOptions"
              :key="option.value"
              class="bottom-menu-item"
              :class="{ 'bottom-menu-item-active': activeValue === option.value }"
              @click="handleSelect(option)"
            >
              {{ option.label }}
            </div>
            <div class="bottom-menu-item bottom-menu-cancel" @click="closeMenu">
              {{ cancelText }}
            </div>
          </div>
        </transition>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped>
/* 底部菜单样式 */
.bottom-menu-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: flex-end;
}

.bottom-menu-content {
  width: 100%;
  background-color: #fff;
  border-radius: 20px 20px 0 0;
  padding-bottom: env(safe-area-inset-bottom);
}

.bottom-menu-item {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #333;
  cursor: pointer;
}

.bottom-menu-item:active {
  background-color: #f5f5f5;
}

.bottom-menu-item-active {
  color: #3D8AF5;
  font-weight: 500;
}

.bottom-menu-cancel {
  color: #666;
  margin-top: 8px;
  border-top: 8px solid #f0f0f0;
}

/* 淡入淡出动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 上滑动画 */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 0.3s ease-out;
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
}
</style>

