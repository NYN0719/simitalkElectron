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
        <el-dropdown-item command="zh-CN">中文</el-dropdown-item>
        <el-dropdown-item command="en-US">English</el-dropdown-item>
        <el-dropdown-item command="zh-TW">繁體中文</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown } from '@element-plus/icons-vue'
const { locale } = useI18n()
import { setState } from '@/store'
import eventBus from "@/common/utils/eventBus";

const currentLanguage = computed(() => {
  return locale.value === 'zh-CN' ? '中文' : locale.value === 'en-US' ? 'English' : '繁體中文'
})

const handleCommand = (command: string) => {
  locale.value = command
  localStorage.setItem('language', command)
  setState(command, "state.language")
  eventBus.emit("language-change", command);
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