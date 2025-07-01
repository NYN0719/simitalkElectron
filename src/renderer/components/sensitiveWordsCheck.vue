<template>
  <div class="sensitive-words-check-container" v-if="isShowRisk">
    <p class="sensitive-words-check-text" :title="warningText">
      <span class="icon-container">
        <el-icon :size="18" color="#d68a79"><Warning /></el-icon>
        <span style="color: #d68a79; margin-left: 5px">{{
          getI18nPath("tips")
        }}</span>
      </span>
      {{ warningText }}
    </p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import useI18nPath from "@/hook/useI18n";
import { getState } from "@/store";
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

const languageMap = {
  "zh-CN": "zh_CN",
  "en-US": "en_US",
  "zh-TW": "zh_TW",
};
const warningText = ref("");
// 翻译历史风险词
async function translateRiskMsgInfo(warningText) {
  if (!warningText) {
    return "";
  }
  const warningWordConfig = await getState("state.warningWordConfig");
  const language = await getState("state.language");
  const target = languageMap[language] ?? "zh_CN";
  const getLanguage = (data) => {
    return data?.[target] ?? "";
  };
  const parseMsgRiskInfo = msgRiskInfo.value;
  if (parseMsgRiskInfo.isRisk) {
    const typeId = parseMsgRiskInfo.matches[0].typeId;
    const warningText = getLanguage(warningWordConfig[typeId]);
    return warningText;
  }
}
onMounted(async () => {
  warningText.value = await translateRiskMsgInfo(msgRiskInfo.value.warningText);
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
  font-size: calc(var(--global-font-size) * 0.8125);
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
