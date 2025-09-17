<template>
  <div class="language-selector">
    <div 
      class="selector-display"
      @click="toggleDropdown"
      :class="{ 'active': showDropdown }"
    >
      <span>{{ currentLanguage }}</span>
      <div class="custom-dropdown-icon" :class="{ 'rotate': showDropdown }">
        <img src="@/assets/images/cletct.png" alt="">
      </div>
    </div>
    <div v-if="showDropdown" class="dropdown-menu">
      <div 
        v-for="option in languageOptions" 
        :key="option.value"
        class="dropdown-item"
        :class="{ 'selected': locale === option.value }"
        @click="handleCommand(option.value)"
      >
        <span class="option-text">{{ option.label }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { setState } from '@/store'
import eventBus from "@/common/utils/eventBus";
import { ElMessageBox } from 'element-plus'
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { locale } = useI18n()
const { ipcRenderer } = window.electron

const showDropdown = ref(false)

const props = defineProps({
  languageType: {
    type: String,
    default: 'appView'
  }
})

// 语言选项
const languageOptions = [
  { value: 'zh_CN', label: '简体中文' },
  { value: 'zh_TW', label: '繁體中文' },
  { value: 'en_US', label: 'English' },
  { value: 'ru', label: 'Русский' }
]

const currentLanguage = computed(() => {
  const option = languageOptions.find(opt => opt.value === locale.value)
  return option ? option.label : '简体中文'
})

// 切换下拉菜单
const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value
}

const handleCommand = (command) => {
  showDropdown.value = false
  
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
    ipcRenderer.send('language-change-restart-system')
  })
}

// 点击外部关闭下拉菜单
document.addEventListener('click', (e) => {
  if (!e.target.closest('.language-selector')) {
    showDropdown.value = false
  }
})
</script>

<style scoped lang="less">
.language-selector {
  position: relative;
  
  .selector-display {
    width: fit-content;
    height: 32px;
    padding: 0 12px;
    border: 1px solid #ddd;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    color: #000;
    transition: all 0.2s;

    &:hover {
      border-color: #409eff;
    }

    &.active {
      border-color: #409eff;
      box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
    }

    .custom-dropdown-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 12px;
      height: 12px;
      color: #666;
      transition: transform 0.2s;
      margin-left: 8px;
      img {
        width: 18px;
        height: 18px;
        display: block;
        margin-left: 5px;
      }
    }
  }

  .dropdown-menu {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: #fff;
    border: 1px solid #ddd;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    z-index: 1000;
    margin-top: 4px;
    overflow: hidden;

    .dropdown-item {
      padding: 8px 12px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      transition: all 0.2s;
      font-size: 12px;

      &:hover {
        background: #f5f5f5;
      }

      &.selected {
        background: #409eff;
        color: #fff;
      }

      .option-text {
        flex: 1;
        color: #333;
      }

      &.selected .option-text {
        color: #fff;
      }
    }
  }
}
</style> 