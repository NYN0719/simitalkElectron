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
import { setState ,getState} from "@/store";
import { useAsyncData } from "@/api";
import useTranslate from "@/hook/useTranslate";
const { getUserTranslateLanguage } = useTranslate()
const emit = defineEmits(['change'])
const props = defineProps({
  type: {
    type: String,
    default: 'setting',//setting  | chatItem   区分设置和消息翻译中
  },
});
const currentLanguage = computed(() => {
  const languageName = languageList.value.find(
    (item) => item.languageCode === language.value
  )?.languageName;
  return languageName;
});
// 默认中文
const language = ref("zh_CN");
const handleCommand = async (command) => {
  if(command===language.value){
    return
  }
  language.value = command;
  // 翻译目标语言
  localStorage.setItem("translateTargetLanguage", command);
  setState(command, "state.translateTargetLanguage");
  const params = {
    translateLanguage: command,
  }
  await useAsyncData("updateTranslateLanguage",params);
  getUserTranslateLanguage()
  
  emit("change", command);
};
const languageList = ref([]);
// 获取翻译语言列表
const getTranslateLanguageList = async () => {
  const translateLanguageList = await getState("state.translateLanguageList")||[]
  languageList.value = translateLanguageList.map((item) => {
    return {
      languageCode: item.code,
      languageName: item.info,
    };
  });
};
// 获取用户翻译语言
const getUserTranslateLanguageData = async () => {
  const translateTargetLanguage = await getState("state.translateTargetLanguage")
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
