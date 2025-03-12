<template>
  <div class="fileMsg">
    暂不支持的消息类型
    <!-- <div class="fileMsg_left">
      <div class="fileMsg_left_top">
        {{ formatString(msg.File.fileName, 20) }}
      </div>
      <div class="fileMsg_left_bot">
        {{ msg.File.fileSize }}
      </div>
    </div>
    <div class="fileMsg_right">
      <img
        :src="`../assets/images/filetype/filetype_${Number(msg.File.type)}.png`"
        alt=""
      />
    </div> -->
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import defaultAvatar from "@/assets/images/mrPoto.png";
import { chatFormatTimestamp, formatBytes, formatString } from "@/common/utils";
const props = defineProps({
  msg: {
    type: Object,
  },
});
</script>

<style scoped lang="less">
.fileMsg {
  margin: 10px 0;
  display: flex;
  // background: #fff;
  max-width: 200px;
  justify-content: space-between;
  // padding: 12px;
  border-radius: 10px;
  .fileMsg_left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-size: 15px;
    color: #b2b2b2;
    .fileMsg_left_top {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: break-spaces;
    }
  }
  .fileMsg_right {
    width: 35px;
    height: 46px;
    flex-wrap: 1;
    img {
      width: 100%;
      height: 100%;
    }
  }
}
</style>
