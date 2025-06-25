<template>
  <el-dropdown @command="handleCommand">
    <span class="el-dropdown-link">
      {{ currentLanguage }}
      <el-icon class="el-icon--right">
        <arrow-down />
      </el-icon>
    </span>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item
          v-for="item in languageList"
          :key="item.languageCode"
          :command="item.languageCode"
          >{{ item.languageName }}</el-dropdown-item
        >
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup>
import { computed, ref } from "vue";
import { ArrowDown } from "@element-plus/icons-vue";
import { setState } from "@/store";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { useAsyncData } from "@/api";
import useTranslate from "@/hook/useTranslate";

const currentLanguage = computed(() => {
  const languageName = languageList.value.find(
    (item) => item.languageCode === language.value
  )?.languageName;
  return languageName;
});
// 默认中文
const language = ref("zh_CN");

const handleCommand = (command) => {
  language.value = command;
  // 翻译目标语言
  localStorage.setItem("translateTargetLanguage", command);
  setState(command, "state.translateTargetLanguage");
};
const languageList = ref([]);
// 获取翻译语言列表
const getTranslateLanguageList = async () => {
  const res = await useAsyncData("translateLanguageList");
  if (res.resultCode == 200 && res.content.data.length) {
    languageList.value = res.content.data.map((item) => {
      return {
        languageCode: item.code,
        languageName: item.info,
      };
    });
  } else {
    languageList.value = [];
  }
};
// 获取用户翻译语言
const getUserTranslateLanguageData = async () => {
  const { getUserTranslateLanguage } = useTranslate()
  const translateTargetLanguage = await getUserTranslateLanguage()
  language.value = translateTargetLanguage
}

getTranslateLanguageList();
getUserTranslateLanguageData()

</script>

<style scoped>
.el-dropdown-link {
  cursor: pointer;
  display: flex;
  align-items: center;
  color: var(--el-text-color-primary);
}
.el-dropdown-link {
  outline: none !important;
  border: none !important;
  box-shadow: none !important;
}
.el-dropdown-link:hover,
.el-dropdown-link:focus {
  outline: none !important;
  border: none !important;
  box-shadow: none !important;
}
</style>
