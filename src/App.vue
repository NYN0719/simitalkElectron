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
      if( proxy.$getUrlParam('source')){
        localStorage.setItem('appSource', proxy.$getUrlParam('source'))
      }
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
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body {
  height: 100%;
  width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen,
    Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  font-size: 16px;
  color: #333;
  background-color: #F3F4F6;
}

.app-container {
  min-height: 100vh;
  width: 100%;
  max-width: 100%; /* 移动端最大宽度 */
  margin: 0 auto;
  background-color: #fff;
}

/* 移动端适配 */
@media screen and (max-width: 750px) {
  html {
    font-size: calc(100vw / 750 * 16); /* 以 750px 设计稿为基准 */
  }
}
</style>
