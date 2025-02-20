<template>
    <div class="textMsg">
        {{ msg.text }}
    </div>
</template>
<script setup>
import { ref, computed } from "vue";
const props = defineProps({
  msg: {
    type: Object,
  },
});
console.log(props.msg,'111');
</script>
<style scoped lang="less">
.textMsg {
    padding: 10px 0;
  background: #fff;
  border-radius: 4px;
  font-size: 14px;
  color: #333;
  line-height: 1.5;
  word-break: break-all;
}
</style>