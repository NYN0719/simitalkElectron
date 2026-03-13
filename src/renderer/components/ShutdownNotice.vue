<template>
  <div class="shutdown-notice">
    <el-dialog
      :model-value="visible"
      :title="getI18nPath('title')"
      width="500px"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      :show-close="false"
      style="border-radius: 10px"
    >
      <div class="notice-content">
        <p>{{ getI18nPath('dearUser') }}</p>
        <p>{{ getI18nPath('body1') }}</p>
        <p>{{ getI18nPath('body2') }}</p>
        <p>{{ getI18nPath('body3') }}</p>
        <p>
          {{ getI18nPath('body4') }}
          <a
            href="https://simitalk.top/appdownload?userCode=eQ8oUr214600"
            target="_blank"
            rel="noopener noreferrer"
            @click.prevent="openSimiLink"
          >{{ getI18nPath('simiLink') }}</a>
          {{ getI18nPath('body4Suffix') }}
        </p>
        <p>{{ getI18nPath('thanks') }}</p>
        <p class="sign">—— {{ getI18nPath('team') }}</p>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="handleClose">
            {{ getI18nPath('confirm') }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useAsyncData } from "@/api";

const props = defineProps({
  autoShowOnMount: {
    type: Boolean,
    default: true,
  },
  showOnWindowFocus: {
    type: Boolean,
    default: true,
  },
});
const emit = defineEmits(["closed"]);

const { ipcRenderer } = window.electron;

const visible = ref(false);

const handleClose = () => {
  visible.value = false;
  emit("closed");
};

const showNotice = () => {
  visible.value = true;
};

const openSimiLink = async () => {
   window.open("https://simitalk.top/appdownload?userCode=eQ8oUr214600");
   const  res = await useAsyncData('applicationConfig')
};

onMounted(() => {
  if (props.autoShowOnMount) {
    showNotice();
  }
  if (props.showOnWindowFocus) {
    ipcRenderer.on("main-window-focused", showNotice);
  }
});

onUnmounted(() => {
  ipcRenderer.removeListener("main-window-focused", showNotice);
});

defineExpose({
  showNotice,
});
</script>

<style scoped lang="less">
.shutdown-notice {
  -webkit-app-region: no-drag;

  :deep(.el-dialog) {
    border-radius: 10px;
  }

  :deep(.el-overlay) {
    -webkit-app-region: no-drag;
  }

  :deep(.el-dialog__header) {
    text-align: center;
    font-size: 18px;
    font-weight: bold;
    padding-bottom: 10px;
    border-bottom: 1px solid #f0f0f0;
  }
}

.notice-content {
  padding: 10px 0;
  line-height: 1.8;
  color: #333;
  font-size: 14px;

  p {
    margin: 8px 0;
    text-indent: 2em;
  }

  a {
    color: #409eff;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  .sign {
    text-align: right;
    text-indent: 0;
    color: #666;
    margin-top: 16px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
