<template>
  <div class="tab-content">
    <div class="setting-group">
      <div class="setting-item">
        <div class="setting-info">
          <span class="setting-label">
            {{ getI18nPath("setAppViewLanguage") }}
          </span>
          <span class="setting-desc">
            {{ getI18nPath("appLanguageDesc") }}
          </span>
        </div>
        <div class="setting-control">
          <LanguageSelect />
        </div>
      </div>
      <div class="setting-item">
        <div class="setting-info">
          <span class="setting-label">
            {{ getI18nPath("setTranslateTargetLanguage") }}
          </span>
          <span class="setting-desc">
            {{ getI18nPath("translateLanguageDesc") }}
          </span>
        </div>
        <div class="setting-control">
          <TranslateLanguageSelect @change="handleTranslateLanguageChange" type="setting" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import LanguageSelect from "@/components/LanguageSelect.vue";
import TranslateLanguageSelect from "@/components/TranslateLanguageSelect.vue";
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";

const { getI18nPath } = useI18nPath("message.renderer.views.SetupWindow");
const chatStore = useChatStore();

const handleTranslateLanguageChange = () => {
  chatStore.clearTableMsgTranslateStatus();
};
</script>

<style scoped lang="less">
.tab-content {
  width: 90%;
  margin: 0 auto;
  border-radius: 12px;
     cursor: pointer;
      &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
}

.setting-group {
  //   margin-bottom: 20px;
  background: #fff;
  border-radius: 12px;
  // margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  .setting-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px;
    position: relative;
    transition: all 0.2s;
    &::after {
      content: "";
      position: absolute;
      bottom: 0;
      left: 20px;
      right: 20px;
      height: 1px;
      background-color: #F0F0F0;
    }

    &:last-child::after {
      display: none;
    }

    .setting-info {
      flex: 1;
      margin-right: 16px;

      .setting-label {
        display: block;
        font-size: 14px;
        font-weight: 500;
        color: #000;
        margin-bottom: 4px;
      }

      .setting-desc {
        display: block;
        font-size: 12px;
        color: #999;
        line-height: 1.4;
      }
    }

    .setting-control {
      flex-shrink: 0;
    }
  }
}
</style>
