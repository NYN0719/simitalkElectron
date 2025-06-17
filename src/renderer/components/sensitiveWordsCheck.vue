<template>
  <div class="sensitive-words-check-container" v-if="isShowRisk">
    <p class="sensitive-words-check-text" :title="msgRiskInfo.warningText">
      <span class="icon-container">
        <el-icon :size="18" color="#d68a79" ><Warning /></el-icon>
        <span style="color: #d68a79;margin-left: 5px;">{{ getI18nPath('tips') }}</span>
      </span>
          {{ msgRiskInfo.warningText }}
    </p>
  </div>
</template>

<script setup>
import { computed } from "vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  msg: {
    type: Object,
    required: true,
  },
});

// 是否显示风险提示 撤回不显示
const isShowRisk = computed(() => {
  return msgRiskInfo.value.isRisk && props.msg.msgType !== 9;
});

const msgRiskInfo = computed(() => {
  try {
    return props.msg?.msgRiskInfo ? JSON.parse(props.msg.msgRiskInfo) : {};
  } catch (error) {
    return {};
  }
});
</script>

<style scoped>
.sensitive-words-check-container {
  text-align: center;
  width: 100%;
  white-space: nowrap;
  margin: 10px 0;
  padding: 5px 0;
  box-sizing: border-box;
}
.sensitive-words-check-text {
  color: #aeaeae;
  font-size: 13px;
  display: flex;
  justify-content: center;
  white-space: pre-wrap;
  line-height: 1.5;
}
.icon-container {
  display: flex;
  justify-content: center;
  margin-right: 5px;
}
</style>
