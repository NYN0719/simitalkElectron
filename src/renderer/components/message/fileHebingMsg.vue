<template>
  <div class="fileMsg">
    <!-- 暂不支持的消息类型 -->
    <div class="fileMsg_left">
      <div class="fileMsg_left_top">
        {{ formatString(msg.File.fileName, 20) }}
      </div>
      <div class="fileMsg_left_bot">
        {{ msg.File.fileSize }}
      </div>
    </div>
    <div class="fileMsg_right">
      <img
        :src="`../../assets/images/filetype/filetype_${isValidFileType}.png`"
        alt=""
      />
      <div
        class="percentage-box"
        v-if="
          Number(msg.File?.fileState) === 0 || Number(msg.File?.fileState) === 2
        "
      >
        <el-progress
          type="circle"
          :width="33"
          :stroke-width="4"
          :percentage="msg.File?.percentage"
          :color="colors"
          v-if="msg.File?.fileState !== 1"
        >
          <template #default="{ percentage }">
            <div class="icon-container">
              <img
                src="../../assets/images/upload.png"
                v-if="
                  (msg.File?.fileState == 0 && percentage == 0) ||
                  (msg.File?.fileState == 2 && !fileLoading)
                "
                alt=""
                style="width: 15px; height: 15px; transform: rotate(180deg)"
                @click.stop="continueFile(msg.File?.isUpload, percentage)"
              />
              <img
                src="../../assets/images/pause.png"
                v-if="
                  msg.File?.fileState == 0 && percentage > 0 && !fileLoading
                "
                alt=""
                style="width: 15px; height: 15px"
                @click.stop="pauseFile(msg.File?.isUpload)"
              />
              <el-icon v-if="fileLoading && percentage > 0" size="20"
                ><Loading
              /></el-icon>
            </div>
          </template>
        </el-progress>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { formatString } from "@/common/utils";
const props = defineProps({
  msg: {
    type: Object,
  },
});
const isValidFileType = computed(() => {
  const type = Number(props.msg.File.type);
  return type >= 0 && type <= 6 ? type : 5;
});
console.log(props.msg);
</script>

<style scoped lang="less">
.fileMsg {
  margin: 10px 0;
  display: flex;
  // background: #fff;
  max-width: 200px;
  justify-content: space-between;
  background: #fff;
  padding: 12px;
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
    background: #fff;
    flex-wrap: 1;
    position: relative;
    cursor: pointer;
    img {
      width: 100%;
      height: 100%;
    }
    .percentage-box {
      width: 100%;
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      background-color: rgba(0, 0, 0, 0.3);
      position: absolute;
      top: 0;
      left: 0;
      z-index: 1;
      .icon-container {
        width: 65%;
        display: flex;
        justify-content: center;
      }
    }
  }
}
</style>
