<template>
  <div class="app-container">
    <router-view></router-view>
  </div>
</template>

<script>
import { useI18n } from "vue-i18n";
import { onMounted, getCurrentInstance } from "vue";

export default {
  name: "App",
  setup() {
    const { locale } = useI18n();
    const { proxy } = getCurrentInstance();
    onMounted(() => {
      let lang = proxy.$getUrlParam('lang')
      if (!lang) {
        lang = localStorage.getItem('lang') || 'zh'
      }
      if (['zh', 'tw', 'en'].includes(lang)) {
        locale.value = lang
        localStorage.setItem('lang', lang)
      } else {
        locale.value = 'zh'
        localStorage.setItem('lang', 'zh')
      }
    });
  },
};
</script>

<style>
.app-container {
  min-height: 100vh;
  width: 100%;
  max-width: 100%; /* 移动端最大宽度 */
  margin: 0 auto;
  background-color: #fff;
}
</style>
