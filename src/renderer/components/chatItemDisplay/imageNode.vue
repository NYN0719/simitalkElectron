<template>
  <div
    style="
      display: flex;
      align-items: center;
      position: relative;
    "
  >
    <div v-if="!msgContent.localUrl">
      <img
        style="width: 100px; height: 100px"
        src="@/assets/def.png"
        class="content-img"
        fit="cover"
        :lazy="true"
      />
    </div>
    <div v-else>
      <el-image
        style="
          max-width: 250px;
          max-height: 300px;
          width: auto;
          height: auto;
          cursor: pointer;
        "
        :src="`file://${msgContent.localUrl}`"
        :preview-src-list="[`file://${msgContent.localUrl}`]"
        class="content-img"
        fit="cover"
        :lazy="true"
        :hide-on-click-modal="true"
        @contextmenu.prevent
        :preview-teleported="true"
      >
        <template #error>
          <div class="error-icon">
            <el-icon style="color: #000"><Loading /></el-icon>
          </div>
        </template>
      </el-image>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const props = defineProps({
  chatItem: {
    type: Object,
    required: true,
  }
});

const msgContent = ref(JSON.parse(props.chatItem.msgContent));
</script>

<style scoped lang="less">
.content-img {
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 400px;
  cursor: pointer;
  display: block;
  object-fit: contain;
  :deep(.el-image-viewer__wrapper) {
    top: 5% !important;
    left: 5% !important;
    position: fixed;
    right: 0;
    width: 90% !important;
    height: 90% !important;
    background: #fff;
    border-radius: 10px;
  }
  :deep(.el-image-viewer__mask) {
    background: transparent;
    opacity: 0;
  }
}
</style> 