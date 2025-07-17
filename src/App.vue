<template>
  <div class="app-container">
    <router-view></router-view>
  </div>
</template>

<script>
import { useI18n } from "vue-i18n";
import { onMounted } from "vue";

export default {
  name: "App",
  setup() {
    const { locale } = useI18n();
    onMounted(() => {
      // 1. 先尝试从 search 取
      let params = new URLSearchParams(window.location.search)
      let lang = params.get('lang')

      // 2. 如果 search 没有，再从 hash 里取
      if (!lang && window.location.hash) {
        const hash = window.location.hash
        const hashQuery = hash.includes('?') ? hash.substring(hash.indexOf('?')) : ''
        if (hashQuery) {
          params = new URLSearchParams(hashQuery)
          lang = params.get('lang')
        }
      }

      // 3. localStorage 兜底
      const storageLang = localStorage.getItem('lang')
      lang = lang || storageLang || 'zh'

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
  background-color: #fff;
}

.app-container {
  min-height: 100vh;
  width: 100%;
  max-width: 750px; /* 移动端最大宽度 */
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
