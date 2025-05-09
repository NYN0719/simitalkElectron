<script setup>
import { ref, computed } from "vue";
import { useChatStore } from "@/store/pinia";
import { ElMessage, ElMessageBox } from "element-plus";

const props = defineProps({
  selectedMessages: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits([
  "close",
  "forward-one-by-one",
  "forward-merged",
  "collect",
  "save-to-computer",
  "delete",
]);

const chatStore = useChatStore();
const selectedMessages = computed(() => chatStore.multiSelectMessages);

const selectedCount = computed(() => selectedMessages.value.length);
//窗口可拖动
const isDragging = ref(false);
const startY = ref(0);
const startHeight = ref(200); // 初始高度
const sidebarHeight = ref(200); // 当前高度
const minHeight = 200; // 最小高度
const maxHeight = 600; // 最大高度
const startDrag = (event) => {
  isDragging.value = true;
  startY.value = event.pageY || event.touches[0].pageY;
  startHeight.value = sidebarHeight.value;

  document.addEventListener("mousemove", doDrag);
  document.addEventListener("touchmove", doDrag);
  document.addEventListener("mouseup", stopDrag);
  document.addEventListener("touchend", stopDrag);
};
const doDrag = (event) => {
  if (isDragging.value) {
    const pageY =
      event.pageY ||
      (event.touches && event.touches[0] ? event.touches[0].pageY : 0);
    const offset = startY.value - pageY; // 计算偏移量

    // 计算新的高度，反转 offset 的影响
    const newHeight = startHeight.value + offset;

    // 限制高度在最小和最大范围内
    sidebarHeight.value = Math.min(maxHeight, Math.max(minHeight, newHeight));
  }
};

const stopDrag = () => {
  isDragging.value = false;
  document.body.style.cursor = "default";
  document.removeEventListener("mousemove", doDrag);
  document.removeEventListener("touchmove", doDrag);
  document.removeEventListener("mouseup", stopDrag);
  document.removeEventListener("touchend", stopDrag);
};

// 取消多选模式
const cancel = () => {
  emit("close");
  chatStore.setMultiSelect(false);
  chatStore.setMultiSelectMessages([]);
};

// 逐条转发
const forwardOneByOne = () => {
  if (selectedCount.value === 0) {
    ElMessage.warning("请至少选择一条消息");
    return;
  }
  emit("forward-one-by-one", props.selectedMessages);
};

// 合并转发
const forwardMerged = () => {
  if (selectedCount.value === 0) {
    ElMessage.warning("请至少选择一条消息");
    return;
  }
  emit("forward-merged", props.selectedMessages);
};

// 收藏
const collect = () => {
  if (selectedCount.value === 0) {
    ElMessage.warning("请至少选择一条消息");
    return;
  }
  emit("collect", props.selectedMessages);
  ElMessage.success("已添加到收藏");
};

// 保存至电脑
const saveToComputer = () => {
  if (selectedCount.value === 0) {
    ElMessage.warning("请至少选择一条消息");
    return;
  }
  emit("save-to-computer", props.selectedMessages);
};

// 删除消息
const deleteMessages = () => {
  if (selectedCount.value === 0) {
    ElMessage.warning("请至少选择一条消息");
    return;
  }

  ElMessageBox.confirm("确定要删除选中的消息吗？", "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(() => {
      emit("delete", props.selectedMessages);
      ElMessage.success("删除成功");
    })
    .catch(() => {
      // 取消删除操作
    });
};
</script>
<template>
  <div
    class="multi-select-bar-container"
    :style="{ height: `${sidebarHeight}px` }"
  >
    <div class="startLine" @mousedown="startDrag" @touchstart="startDrag"></div>
    <div class="multi-select-bar">
      <div class="multi-select-top">
        <span class="selected-count">已选择 {{ selectedCount }} 条</span>
        
      </div>
      <div class="multi-select-actions-container">
      <div class="multi-select-actions">
        <div class="action-item" @click="forwardOneByOne">
          <div class="action-icon">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M24 4L35 15H13L24 4Z" fill="currentColor" />
              <path
                d="M24 36V12"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
              <path
                d="M12 40H36"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <span>逐条转发</span>
        </div>
        <div class="action-item" @click="forwardMerged">
          <div class="action-icon">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M42 20L32 10V16H15V24H32V30L42 20Z"
                fill="currentColor"
              />
              <path d="M8 28L18 38V32H35V24H18V18L8 28Z" fill="currentColor" />
            </svg>
          </div>
          <span>合并转发</span>
        </div>
        <div class="action-item" @click="collect">
          <div class="action-icon">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M24 4L30 16H42L32 24L36 36L24 30L12 36L16 24L6 16H18L24 4Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <span>收藏</span>
        </div>
        <div class="action-item" @click="saveToComputer">
          <div class="action-icon">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M24 30V6"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
              <path
                d="M14 20L24 30L34 20"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
              <path
                d="M8 32V40H40V32"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <span>保存至电脑</span>
        </div>
        <div class="action-item" @click="deleteMessages">
          <div class="action-icon">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 12L36 36"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
              <path
                d="M36 12L12 36"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <span>删除</span>
        </div>
        </div>
        <div class="close-box" @click="cancel">
          <el-icon><Close /></el-icon>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped lang="less">
.multi-select-bar-container {
  width: 100%;
  background: #f3f3f3;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  position: relative;
  .startLine {
    border-top: 2px solid #e0e0e0;
    padding: 4px 0;
    cursor:
      url("../assets/images/svg/cursor-top.svg") 16 16,
      move;
  }

  .multi-select-bar {
    width: 100%;
    background: #f3f3f3;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    position: relative;
    z-index: 1000;
    padding: 10px 15px;
    box-sizing: border-box;
    height: 100%;
    position: relative;
  }

  .multi-select-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }

  .selected-count {
    font-size: 14px;
    color: #666;
  }

  .multi-select-actions-container {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-right: 100px;
    .multi-select-actions {
    display: flex;
    justify-content: space-around;
    align-items: center;
    flex: 1;
  }
    .close-box {
      cursor: pointer;
      font-size: 20px;
      color: #999;
      line-height: 1;
      width: 50px;
      height: 50px;
      background-color: #fff;
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
    }
  }


  .action-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    padding: 8px 0;

    &:hover {
      .action-icon {
        background-color: #e7e7e7;
      }

      span {
        color: #000;
      }
    }

    .action-icon {
      width: 44px;
      height: 44px;
      background-color: #f0f0f0;
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 5px;
      transition: background-color 0.2s;

      svg {
        width: 24px;
        height: 24px;
        color: #555;
      }
    }

    span {
      font-size: 12px;
      color: #666;
    }
  }
}
</style>
