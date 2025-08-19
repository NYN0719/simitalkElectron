<template>
  <div class="invite-confirmation">
    <div class="container">
       <p>此页面用于邀请用户加入群组</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath(__I18N_PATH__);

// 接收父组件传递的群组ID
const props = defineProps({
  groupId: {
    type: String,
    required: true
  }
});


</script>

<style scoped lang="less">
.invite-confirmation {
  min-height: 400px;
  box-sizing: border-box;
}
</style>