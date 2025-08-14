<template>
   <div v-if="type != 'setting'">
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
  </div>
  <div class="translate-language-selector" v-else>
    <div
      class="selector-display"
      @click="toggleDropdown"
      :class="{ active: showDropdown }"
    >
      <span>{{ currentLanguage }}</span>
      <div class="custom-dropdown-icon" :class="{ rotate: showDropdown }">
        <img src="@/assets/images/cletct.png" alt="" />
      </div>
    </div>
    <div v-if="showDropdown" class="dropdown-menu">
      <div
        v-for="item in languageList"
        :key="item.languageCode"
        class="dropdown-item"
        :class="{ selected: language === item.languageCode }"
        @click="handleCommand(item.languageCode)"
      >
        <span class="option-text">{{ item.languageName }}</span>
      </div>
    </div>
  </div>
 
</template>

<script setup>
import { computed, ref } from "vue";
import { setState, getState } from "@/store";
import { useAsyncData } from "@/api";
import useTranslate from "@/hook/useTranslate";

const { getUserTranslateLanguage } = useTranslate();
const emit = defineEmits(["change"]);
const showDropdown = ref(false);

const props = defineProps({
  type: {
    type: String,
    default: "setting", // setting | chatItem 区分设置和消息翻译中
  },
});

const currentLanguage = computed(() => {
  const languageName = languageList.value.find(
    (item) => item.languageCode === language.value
  )?.languageName;
  return languageName || "中文";
});

// 默认中文
const language = ref("zh_CN");
const languageList = ref([]);

// 切换下拉菜单
const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value;
};

const handleCommand = async (command) => {
  showDropdown.value = false;

  if (command === language.value) {
    return;
  }

  language.value = command;
  // 翻译目标语言
  localStorage.setItem("translateTargetLanguage", command);
  setState(command, "state.translateTargetLanguage");
  const params = {
    translateLanguage: command,
  };
  await useAsyncData("updateTranslateLanguage", params);
  getUserTranslateLanguage();

  emit("change", command);
};

// 获取翻译语言列表
const getTranslateLanguageList = async () => {
  const translateLanguageList =
    (await getState("state.translateLanguageList")) || [];
  languageList.value = translateLanguageList.map((item) => {
    return {
      languageCode: item.code,
      languageName: item.info,
    };
  });
};

// 获取用户翻译语言
const getUserTranslateLanguageData = async () => {
  const translateTargetLanguage = await getState(
    "state.translateTargetLanguage"
  );
  language.value = translateTargetLanguage;
};

getTranslateLanguageList();
getUserTranslateLanguageData();

// 点击外部关闭下拉菜单
document.addEventListener("click", (e) => {
  if (!e.target.closest(".translate-language-selector")) {
    showDropdown.value = false;
  }
});
</script>

<style scoped lang="less">
.translate-language-selector {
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
    color: #666;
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
    max-height: 200px;
    overflow-y: auto;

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
