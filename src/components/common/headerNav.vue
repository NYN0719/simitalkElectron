<template>
  <div class="header-nav">
    <div class="back-btn" @click="goBack">
      <img src="@/assets/images/back.png" class="back-img">
    </div>
    <div class="title">{{ title }}</div>
    <div class="right-slot" v-if="$slots.right">
      <slot name="right"></slot>
    </div>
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
  routeName: {
    type: String,
    default: "",
  },
});

const router = useRouter();

const goBack = () => {
  if(props.routeName){
    router.push({ name: props.routeName });
    return;
  }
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
  height: 54px;
  align-items: center;
  padding: 0 18px;
  background: #ffffff;
  border-bottom: 1px solid #f0f0f0;
  box-sizing: border-box;
  /* 吸顶 */
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
}

.back-img {
  width: 18px;
  height: 18px;
  margin-right: 5px;
  cursor: pointer;
}

.title {
  flex: 1;
  text-align: left;
  color: #1a1a1a;
  font-size: 18px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #000;
  font-weight: 500;
  letter-spacing: 0.96px;
}

.right-slot {
  display: flex;
  align-items: center;
  margin-left: 12px;
}


</style>
