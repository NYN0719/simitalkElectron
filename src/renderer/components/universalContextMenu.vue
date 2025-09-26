<template>
  <div
    v-if="visible"
    ref="menuRef"
    class="universal-context-menu"
    :style="menuStyle"
    @click.stop
  >
    <!-- 发送消息 - 所有类型都显示 -->
    <div class="menu-item" @click="handleSendMessage">
      <span>{{ getI18nPath('sendMessage') }}</span>
    </div>
    <!-- 群聊相关菜单 -->
    <template v-if="type === 'group'">
      <!-- 群主显示解散群聊 -->
      <div class="menu-item danger" @click="handleDissolveGroup" v-if="isGroupOwner">
        <span>{{ getI18nPath('dissolveGroup') }}</span>
      </div>
      
      <!-- 非群主显示退出群聊 -->
      <div class="menu-item danger" @click="handleExitGroup" v-if="!isGroupOwner">
        <span>{{ getI18nPath('exitGroup') }}</span>
      </div>
    </template>
    
    <!-- 联系人相关菜单 -->
    <template v-if="type === 'contact'">
      <div class="menu-item danger" @click="handleDeleteContact">
        <span>{{ getI18nPath('deleteContact') }}</span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  type: {
    type: String,
    required: true,
    validator: (value) => ['group', 'contact'].includes(value)
  },
  isGroupOwner: {
    type: Boolean,
    default: false
  },
  targetId: {
    type: [String, Number],
    required: true
  },
  position: {
    type: Object,
    default: () => ({ x: 0, y: 0 })
  }
});

const emit = defineEmits(['close', 'sendMessage', 'exitGroup', 'dissolveGroup', 'deleteContact']);

const menuRef = ref(null);
const menuStyle = computed(() => ({
  position: 'fixed',
  left: `${props.position.x}px`,
  top: `${props.position.y}px`,
  zIndex: 9999
}));

// 点击外部关闭菜单
const handleClickOutside = (event) => {
  if (props.visible) {
    // 检查点击目标是否在菜单内部
    if (menuRef.value && menuRef.value.contains(event.target)) {
      return;
    }
    // 点击外部，关闭菜单
    emit('close');
  }
};

// 菜单项点击处理
const handleSendMessage = () => {
  emit('sendMessage', props.targetId);
  emit('close');
};

const handleExitGroup = () => {
  emit('exitGroup', props.targetId);
  emit('close');
};

const handleDissolveGroup = () => {
  emit('dissolveGroup', props.targetId);
  emit('close');
};

const handleDeleteContact = () => {
  emit('deleteContact', props.targetId);
  emit('close');
};

onMounted(() => {
  // 使用 nextTick 确保 DOM 已经渲染
  nextTick(() => {
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('contextmenu', handleClickOutside);
  });
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  document.removeEventListener('contextmenu', handleClickOutside);
});
</script>

<style scoped lang="less">
.universal-context-menu {
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 4px 0;
  user-select: none;

  .menu-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    cursor: pointer;
    transition: all 0.2s ease;
    font-size: 14px;
    color: #333;
    border-radius: 4px;
    margin: 2px 4px;

    &:hover {
      background-color: #3d8af5;
      color: #ffffff;
    }

    &.danger {
      color: #ff4d4f;

      &:hover {
        background-color: #ff4d4f;
        color: #ffffff;
      }
    }

    .el-icon {
      margin-right: 8px;
      font-size: 16px;
    }

    span {
      flex: 1;
    }
  }
}
</style>
