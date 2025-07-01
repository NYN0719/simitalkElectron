<template>
  <div
    class="ImgMsg"
  >
    <el-image
      style="
        max-width: 250px;
        max-height: 300px;
        width: auto;
        height: auto;
        cursor: pointer;
      "
      :src="imgSrc"
      :preview-src-list="[imgSrc]"
      class="content-img"
      fit="cover"
      :lazy="true"
      :hide-on-click-modal="true"
    >
      <template #error>
        <div class="error-icon">
          <el-icon style="color: #000"><Loading /></el-icon>
        </div>
      </template>
    </el-image>
  </div>
</template>

<script setup>
import { ref, computed,onMounted,onBeforeUnmount } from "vue";
import defaultAvatar from "@/assets/images/mrPoto.png";
const props = defineProps({
  msg: {
    type: Object,
  },
});
const imgSrc = computed(() => {
  return props.msg.localUrl ? `file://${props.msg.localUrl}` : defaultAvatar;
});
</script>
<style scoped lang="less">
.ImgMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: var(--global-font-size);
  color: #333;
  line-height: 1.5;
  word-break: break-all;
   img {
    max-width: 250px;
    max-height: 300px;
    width: auto;
    height: auto;
    cursor: pointer;
    object-fit: cover;
    border-radius: 4px;
  }
 :deep(.content-img) {
    .el-image__inner{
      border-radius: 5px;
    }
  }
}
</style>
