<script setup>
import { computed, defineProps, defineEmits } from "vue";
import { ElDialog, ElButton } from "element-plus";
import useI18nPath from "@/hook/useI18n";
import NoticeScene17 from "./noticeScene17.vue";
import NoticeScene4 from "./noticeScene4.vue";
import NoticeScene10 from "./noticeScene10.vue";
const { getI18nPath } = useI18nPath('message.renderer.components.notificationDrawer');

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  noticeData: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(["update:modelValue", "close", "confirm"]);

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit("update:modelValue", val),
});

const handleClose = () => {
  visible.value = false;
  emit("close");
};

const handleConfirm = () => {
  emit("confirm", props.noticeData);
  handleClose();
};

// 获取标题
const getDialogTitle = computed(() => {
    return getI18nPath('noticeDialogDefaultTitle');
});

// 获取内容
const getDialogContent = computed(() => {  
  return ''
});
const dilogWidth= computed(() => {
  const { noticeScene } = props.noticeData;
  switch (noticeScene) {
    case 4: // 群聊绑定失败
      return '500px';
    case 10: // 被社区踢出
      return '500px';
    case 17: // 被禁止申请好友
      return '400px';
    default:
      return '400px';
  }
});
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="getDialogTitle"
    :width="dilogWidth"
    :before-close="handleClose"
    append-to-body
    destroy-on-close
  >
    <div class="notice-dialog-content">
      <!-- Scene 4: 群聊绑定失败 -->
      <NoticeScene4 
        v-if="props.noticeData.noticeScene === 4"
        :notice-data="props.noticeData"
        :visible="visible"
      />
      
      <!-- Scene 10: 被社区踢出 -->
      <NoticeScene10 
        v-else-if="props.noticeData.noticeScene === 10"
        :notice-data="props.noticeData"
        :visible="visible"
      />
      
      <!-- Scene 17: 被禁止申请好友 -->
      <NoticeScene17 
        v-else-if="props.noticeData.noticeScene === 17"
        :notice-data="props.noticeData"
        :visible="visible"
      />
      
      <!-- 其他场景显示普通内容 -->
      <div v-else class="content-text">
        {{ getDialogContent }}
      </div>
    </div>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">
          {{ getI18nPath('cancel') }}
        </el-button>
        <el-button type="primary" @click="handleConfirm">
          {{ getI18nPath('confirm') }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style scoped lang="less">
.notice-dialog-content {
  padding: 10px 0;
  
  .content-text {
    font-size: 14px;
    line-height: 1.6;
    color: #333;
    word-break: break-word;
    white-space: pre-wrap;
    max-height: 300px;
    overflow-y: auto;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
