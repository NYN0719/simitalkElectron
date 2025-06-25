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
        <el-dropdown-item command="zh-CN">简体中文</el-dropdown-item>
        <el-dropdown-item command="zh-TW">繁體中文</el-dropdown-item>
        <el-dropdown-item command="en-US">English</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup >
import { computed,ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown } from '@element-plus/icons-vue'
const { locale } = useI18n()
import { setState } from '@/store'
import eventBus from "@/common/utils/eventBus";
import { ElMessageBox } from 'element-plus'
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  languageType: {
    type: String,
    default: 'appView'
  }
})
const { ipcRenderer } = window.electron

const currentLanguage = computed(() => {
  return locale.value === 'zh-CN' ? '简体中文' : locale.value === 'en-US' ? 'English' : '繁體中文'
})

const handleCommand = (command) => {
    // 提示用户，切换语言，系统将重启，是否确认
    ElMessageBox.confirm(getI18nPath('switchLanguageTips'), getI18nPath('tips'), {
      confirmButtonText: getI18nPath('confirm'),
      cancelButtonText: getI18nPath('cancel'),
      type: 'warning',
    }).then(() => {
      // 保存语言设置
      locale.value = command
      localStorage.setItem('language', command)
      setState(command, "state.language")
      eventBus.emit("language-change", command);
      
      // 请求主进程重启应用
      // ipcRenderer.send('language-change-restart-system')
    })
}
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