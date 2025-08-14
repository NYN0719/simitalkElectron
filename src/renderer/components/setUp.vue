<script setup>
import { Setting } from "@element-plus/icons-vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  setUpModelShow: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:modelValue", "update:setUpModelShow"]);

// 打开设置窗口
const openSetupWindow = () => {
  window.electron.ipcRenderer.send('open-setup-window');
  emit("update:setUpModelShow", false);
};

// 取消设置
const cancleSetUp = async () => {
  emit("update:setUpModelShow", false);
};
</script>

<template>
  <div>
    <el-dialog
      style="border-radius: 8px; width: 470px"
      :model-value="setUpModelShow"
      :title="getI18nPath('set')"
      @close="cancleSetUp"
      class="add-friend-dialog"
      :append-to-body="true"
    >
      <div class="content">
        <div class="setup-placeholder">
          <div class="setup-icon">
            <el-icon size="48"><Setting /></el-icon>
          </div>
          <div class="setup-text">
            <h3>{{ getI18nPath('set') }}</h3>
            <p>{{ getI18nPath('clickToOpenSettings') }}</p>
          </div>
          <el-button type="primary" size="large" @click="openSetupWindow">
            {{ getI18nPath('openSettings') }}
          </el-button>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="less">
.content {
  .setup-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 40px 20px;
    text-align: center;

    .setup-icon {
      margin-bottom: 20px;
      color: #409eff;
    }

    .setup-text {
      margin-bottom: 30px;

      h3 {
        font-size: 18px;
        font-weight: 500;
        margin: 0 0 10px 0;
        color: #333;
      }

      p {
        font-size: 14px;
        color: #666;
        margin: 0;
        line-height: 1.5;
      }
    }
  }
}

:deep(.el-dialog__body) {
  padding: 0 20px 20px;
}
</style>

<style>
.add-friend-dialog{app-region: no-drag;}
</style>