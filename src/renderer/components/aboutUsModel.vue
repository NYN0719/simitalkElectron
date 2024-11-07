<!-- 添加好友 -->
<script setup>
import { ref } from "vue";
import { getState } from "@/store";
const props = defineProps({
  aboutUsModelShow: {
    type: Boolean,
    default: false,
  },
});
const version = ref("2.6.0");
const getVersion = async () => {
  version.value = await getState("appVersion");
};
getVersion();
const emit = defineEmits(["update:modelValue"]);
const cancelAddFriend = async () => {
  emit("update:aboutUsModelShow", false);
};
</script>
<template>
  <div>
    <!-- 搜索并添加好友弹窗 -->
    <el-dialog
      class="add-friend-dialog"
      style="border-radius: 10px; width: 470px"
      :model-value="aboutUsModelShow"
      title="关于SimiTalk"
      @close="cancelAddFriend"
      center
    >
      <div class="aboutUsclass">
        <div class="iconPhoto">
          <img src="../assets/images/icon.png" alt="" />
        </div>
        <div class="versionMsg">
          <p class="versionMsg-title">SimiTalk</p>
          <p class="versionMsg-version">V{{ version }} Base</p>
        </div>
        <div class="reserved">
          <p class="reservedCompany">北京隋唐史信息科技有限公司版权所有</p>
          <p class="reservedMsg">Copytight ©️ 2025SimiTalk com，All Rights Reserved</p>
        </div>
      </div>
    </el-dialog>
  </div>
</template>
<style scoped lang="less">
.aboutUsclass {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.iconPhoto {
  width: 73px;
  height: 73px;
  margin-top: 23px;
  img {
    width: 100%;
    height: 100%;
  }
}
.versionMsg {
  margin-top: 13px;
  text-align: center;
  .versionMsg-title {
    font-weight: 600;
    font-size: 16px;
    margin-bottom: 4px;
    color: #1a1a1a;
  }
  .versionMsg-version{
    font-weight: 400;
    font-size: 14px;
    color: #1A1A1A;
  }
}
.reserved{
    margin-top: 20px;
    font-weight: 500;
    font-size: 12px;
    color: #B2B2B2;
    text-align: center;
    padding-bottom: 23px;
    .reservedCompany{
        margin-bottom: 4px;
    }
}
</style>
