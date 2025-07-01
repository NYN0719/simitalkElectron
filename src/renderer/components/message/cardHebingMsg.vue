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
</script>
<style scoped lang="less">
.textMsg {
    padding: 10px 0;
  background: #fff;
  border-radius: 4px;
  font-size: var(--global-font-size);
  color: #333;
  line-height: 1.5;
  word-break: break-all;
}
</style>