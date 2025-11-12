<template>
  <div class="header-nav">
    <div class="back-btn" @click="goBack">
      <el-icon><ArrowLeftBold /></el-icon>
    </div>
    <div class="title">{{ title }}</div>
  </div>
</template>

<script setup>
import { defineProps } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeftBold } from "@element-plus/icons-vue";

const props = defineProps({
  title: {
    type: String,
    default: "",
  },
});

const router = useRouter();

const goBack = () => {
  if (window.history.length > 1) {
    router.back();
  } else {
    // 无历史记录时回到首页（按需修改默认路由）
    router.push({ name: "home" });
  }
};
</script>

<style scoped>
.header-nav {
  display: flex;
  height: 44px;
  align-items: center;
  
  padding: 0 12px;
  background: #ffffff;
  border-bottom: 1px solid #f0f0f0;
  box-sizing: border-box;
}


.back-btn:active {
  opacity: 0.7;
}

.icon {
  width: 22px;
  height: 22px;
}

.title {
  flex: 1;
  text-align: left;
  color: #1a1a1a;
  font-weight: 600;
  font-size: 18px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.spacer {
  width: 36px; /* 与返回按钮等宽，用于视觉居中标题 */
  height: 36px;
}
</style>
