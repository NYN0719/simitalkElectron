<template>
  <div
    v-if="chatItem.translateStatus==1||chatItem.translateStatus==2"
    class="translate-content-wrapper"
    :class="{ isRight: chatItem.msgBelong === 0 }"
  >
    <div class="translate-content">
      <div class="content-text">
        <div class="translate-status">
          <span
            class="translate-status-icon"
            v-if="chatItem.translateStatus === 1"
          >
          </span>
        </div>
        <div
          class="translate-content-text"
          v-if="chatItem.translateStatus === 2"
        >
          {{ chatItem.translateContent }}
        </div>
      </div>
    </div>
    <p>
      
    </p>
  </div>
</template>

<script setup>
const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  },
});
</script>

<style scoped lang="less">
.translate-content-wrapper {
  display: flex;
}
.translate-content {
  display: flex;
  background-color: #fff;
  border-radius: 8px;
  width: auto;
  max-width: 300px;
  padding: 10px 20px;
  margin-left: 44px;
}
.isRight {
  justify-content: flex-end;
  .translate-content {
    margin-left: 0;
    margin-right: 44px;
  }
}
.translate-status {
  display: flex;
  align-items: center;
  .translate-status-icon {
    // 模拟loading
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid #2a2a2a;
    border-top: 2px solid transparent;
    animation: loading 1s linear infinite;
  }
  @keyframes loading {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
