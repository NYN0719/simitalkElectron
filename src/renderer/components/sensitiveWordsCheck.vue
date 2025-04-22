<template>
  <div class="sensitive-words-check-container" v-if="isShowRisk">
    <p class="sensitive-words-check-text">
      <span class="icon-container">
        <el-icon :size="18" color="#d68a79" ><Warning /></el-icon>
        <span style="color: #d68a79;margin-left: 5px;">[注意!]</span>
        </span>
          {{ msgRiskInfo.warningText }}
    </p>
  </div>
</template>

<script setup>
import { computed } from "vue";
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
// console.log(1111, props.msg);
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
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.icon-container {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 5px;
}
</style>
