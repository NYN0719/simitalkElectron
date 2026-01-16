<script setup>
import { ref, computed } from "vue";
import { useChatStore } from "@/store/pinia";
import { ElMessageBox } from "element-plus";
import { FORWARD_MSG_TYPE, MESSAGE_TYPE } from "@/constants";
import { deleteChatFromTable } from "@/common/utils/ipcRendererEvents";
import { createMessage } from "@/common/plugins/globalMessage";
import useI18nPath from "@/hook/useI18n";
import { collectMultipleMessages } from "@/composables/useCollection";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const emit = defineEmits([
  "saveDialogVisible",
]);

const chatStore = useChatStore();
const selectedMessages = computed(() => chatStore.multiSelectMessages);

const selectedCount = computed(() => selectedMessages.value.length);
//窗口可拖动
const isDragging = ref(false);
const startY = ref(0);
const startHeight = ref(200); // 初始高度
const sidebarHeight = localStorage.getItem('sidebarHeight') ? ref(parseInt(localStorage.getItem('sidebarHeight'))) : ref(200); // 当前高度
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
    localStorage.setItem('sidebarHeight', sidebarHeight.value);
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
  chatStore.setMultiSelect(false);
  chatStore.setMultiSelectMessages([]);
};

// 逐条转发
const forwardOneByOne = () => {
  if (selectedCount.value === 0) {
    createMessage(getI18nPath('choseMsgTips'));
    return;
  }
  const list = chatStore.multiSelectMessages
  chatStore.setForwardMsgList(list,'single')
  chatStore.setForwardMsgType(FORWARD_MSG_TYPE.ONE_BY_ONE)
};

// 合并转发
const forwardMerged = () => {
  if (selectedCount.value === 0) {
    createMessage(getI18nPath('choseMsgTips'));
    return;
  }
  const list = chatStore.multiSelectMessages
  chatStore.setForwardMsgList(list,'merged')
  chatStore.setForwardMsgType(FORWARD_MSG_TYPE.MERGED)
};


// 保存至电脑
const saveToComputer = () => {
  const list = chatStore.multiSelectMessages
  if(list.some(item=> item.msgType === MESSAGE_TYPE.SYSTEM_FORWARD)){
    createMessage(getI18nPath('saveSystemNoticeNotSupport'))
    return
  }
  emit("saveDialogVisible", true);
};

// 删除消息
const deleteMessages = () => {
  if (selectedCount.value === 0) {
    createMessage(getI18nPath('choseMsgTips'));
    return;
  }

  ElMessageBox.confirm(getI18nPath('deleteMsgTips'), getI18nPath('tips'), {
    confirmButtonText: getI18nPath('confirm'),
    cancelButtonText: getI18nPath('cancel'),
    type: "warning",
  })
    .then(() => {
      for (let i = 0; i < selectedMessages.value.length; i++) {
        deleteChatFromTable(selectedMessages.value[i]);
      }
      createMessage(getI18nPath('deleteSuccess'))
      chatStore.setMultiSelect(false)
    })
    .catch(() => {
      // 取消删除操作
    });
};
const collect = async () => {
  if (selectedCount.value === 0) {
    createMessage(getI18nPath('choseMsgTips'));
    return;
  }
  const list = chatStore.multiSelectMessages
  if(list.some(item=> item.msgType === MESSAGE_TYPE.SYSTEM_FORWARD)){
    createMessage(getI18nPath('collectSystemNoticeNotSupport'))
    return
  }
  try {
    await collectMultipleMessages(list,chatStore.nowSession)
    createMessage(getI18nPath('collectSuccess'))
    chatStore.setMultiSelect(false)
  } catch (error) {
    createMessage(error.message)
  }
  
};
</script>
<template>
  <div class="multi-select-bar-container" :style="{ height: `${sidebarHeight}px` }">
    <div class="startLine" @mousedown="startDrag" @touchstart="startDrag"></div>
    <!-- -14 是startLine的高度 -->
    <div
      class="multi-select-bar"
      
    >
      <div class="multi-select-actions-container">
        <div class="multi-select-actions">
          <div class="action-item" @click="forwardOneByOne">
            <div class="action-icon">
              <img src="@/assets/images/forward/ztzf.png" :alt="getI18nPath('forwardMsgOne')" />
            </div>
            <span>{{ getI18nPath('forwardMsgOne') }}</span>
          </div>
          <div class="action-item" @click="forwardMerged">
            <div class="action-icon">
              <img src="@/assets/images/forward/hbzf.png" :alt="getI18nPath('forwardMsgAll')" />
            </div>
            <span>{{ getI18nPath('forwardMsgAll') }}</span>
          </div>
          <div class="action-item" @click="collect">
            <div class="action-icon">
              <img src="@/assets/images/forward/collect.png" :alt="getI18nPath('collect')" />
            </div>
            <span>{{ getI18nPath('collect') }}</span>
          </div>
          <div class="action-item" @click="saveToComputer">
            <div class="action-icon">
              <img src="@/assets/images/forward/save.png" :alt="getI18nPath('save')" />
            </div>
            <span>{{ getI18nPath('save') }}</span>
          </div>
          <div class="action-item" @click="deleteMessages">
            <div class="action-icon">
              <img src="@/assets/images/forward/delete.png" :alt="getI18nPath('delete')" />
            </div>
            <span>{{ getI18nPath('delete') }}</span>
          </div>
        </div>
        <div class="close-box" @click="cancel">
          <el-icon style="font-size: calc(var(--global-font-size) * 1.625);"><Close /></el-icon>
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
  flex-shrink: 0;
  .startLine {
    border-top: 2px solid #e0e0e0;
    padding: 4px 0;
    cursor:
      url("../assets/images/svg/cursor-top.svg") 16 16,
      move;
  }

  .multi-select-bar {
    background: #f3f3f3;
    display: flex;
    flex-direction: column;
    justify-content: center;
    position: relative;
    // padding: 10px 15px;
    box-sizing: border-box;
    height: 100%;
    position: relative;
  }

  .multi-select-actions-container {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto;
    .multi-select-actions {
      display: flex;
      justify-content: space-around;
      align-items: center;
      flex: 1;
    }
    .close-box {
      cursor: pointer;
      font-size: calc(var(--global-font-size) * 1.25);
      color: #999;
      line-height: 1;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
      // margin: 8px 20px;
      &:hover {
        background-color: #e7e7e7;
      }
    }
  }

  .action-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    cursor: pointer;
    padding: 8px 0;
    width: 100px;
    &:hover {
      .action-icon {
        background-color: #e7e7e7;
      }
    }

    .action-icon {
      width: 50px;
      height: 50px;
      background-color: #fff;
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 10px;
      transition: background-color 0.2s;

      img {
        width: 30px;
        height: 30px;
        color: #555;
      }
    }

    span {
      font-size: calc(var(--global-font-size) * 0.75);
      color: #333;
      display: inline-block;
      width: 90%;
      text-align: center;
      white-space: pre-wrap;
    }
  }
}
</style>
