<template>
  <div class="textMsg">
    <!-- <video :src="msg.video"></video> -->
     <img :src="msg.videoImage" alt="">
  </div>
</template>
<script setup>
import { ref, computed } from "vue";
const props = defineProps({
  msg: {
    type: Object,
  },
});
console.log(props.msg, "111");
</script>
<style scoped lang="less">
.textMsg {
  padding: 10px 0;
  border-radius: 4px;
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  word-break: break-all;
}
video {
  // width: 100%;
  width: 110px;
  // height: 200px;
  position: relative;
  max-height: 180px;
}
</style>
