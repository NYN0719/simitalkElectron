<template>
  <div class="sensitive-words-check-container" v-if="isShowRisk">
    <p class="sensitive-words-check-text">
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
  background-color: #dcdcdc7c;
  margin-top: 5px;
  padding: 5px 0;
}
.sensitive-words-check-text {
  color: red;
  font-size: 14px;
}
</style>
