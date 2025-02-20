<template>
  <div class="ImgMsg">
    <img :src="defaultAvatar" alt="" />
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import defaultAvatar from "@/assets/images/mrPoto.png";
const props = defineProps({
  msg: {
    type: Object,
  },
});
</script>
<style scoped lang="less">
.ImgMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: 14px;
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
}
</style>
