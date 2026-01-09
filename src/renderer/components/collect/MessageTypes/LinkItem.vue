<template>
  <CollectCard :item="item" @click="handleClick">
    <div class="link-item">
      <div class="item-content">
        <div class="item-title">{{ item.fileName }}</div>
      </div>

      <div class="item-right">
        <img :src="logo" class="logo" alt="" @error="handleLogoError" />
      </div>
    </div>
  </CollectCard>
</template>

<script setup>
import defaultLogo from "@/assets/collect-link.png";
import { ref, onMounted, inject } from "vue";
import CollectCard from "../collectCard.vue";
const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

// 接收来自父组件的 multiSelectShow
const multiSelectShow = inject("multiSelectShow", ref(false));

const handleClick = () => {
  // 如果处于多选状态，直接返回
  if (multiSelectShow.value) {
    return;
  }
  openCollectItem();
};

const openCollectItem = () => {
  window.open(props.item.oriFileUrl, "_blank");
};

const logo = ref(defaultLogo);
const handleLogoError = () => {
  logo.value = defaultLogo;
};
onMounted(() => {
  logo.value = props.item.linkIconUrl;
});
defineExpose({
  openCollectItem,
});
</script>

<style lang="less" scoped>
.link-item {
  display: flex;
  position: relative;
  justify-content: space-between;
  margin-bottom: 10px;
  .item-content {
    flex: 1;
    margin-bottom: 12px;
    min-width: 0; /* 关键：允许flex项目收缩到内容宽度以下 */

    .item-title {
      font-weight: 500;
      font-size: 16px;
      color: #333333;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: pre-wrap;
      line-height: 1.4;
      width: 100%;
      max-width: calc(100% - 60px); /* 为右侧图标留出空间 */
      word-break: break-all;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }
  }

  .item-right {
    .logo {
      width: 56px;
      height: 56px;
      border-radius: 2px;
    }
  }
}
</style>
