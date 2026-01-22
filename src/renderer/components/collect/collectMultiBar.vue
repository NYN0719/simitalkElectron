<template>
  <div class="collect-multi-bar">
    <div class="collect-multi-bar-item">
      <li class="action-icon" @click="forwardItem">
        <img src="@/assets/images/forward/ztzf.png" />
        <span>转发</span>
      </li>
    </div>
    <!-- <div class="collect-multi-bar-item">
      <li class="action-icon" @click="deleteItem">
        <img src="@/assets/images/forward/delete.png" />
        <span>删除</span>
      </li>
    </div> -->
    <div class="collect-multi-bar-item close-box" @click="cancel">
        <el-icon><Close /></el-icon>
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const cancel = () => {
  emit("multiCancel");
};
const emit = defineEmits(["forward", "delete", "multiCancel"]);

const forwardItem = () => {
  emit("forward");
};

const deleteItem = () => {
  emit("delete");
};

</script>

<style lang="less" scoped>
.collect-multi-bar {
  display: flex;
  background: #f3f3f3;
  height: 200px;
  justify-content: center;
  align-items: center;
  gap: 40px;
  border-top: 1px solid #e0e0e0;
  .collect-multi-bar-item {
    display: flex;
    align-items: center;
  }
  .action-icon {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .action-icon img {
    width: 30px;
    background: #fff;
    padding: 10px;
    height: 30px;
    border-radius: 50%;
    &:hover {
      background: #e7e7e7;
    }
  }
  .action-icon span {
    font-size: 12px;
    color: #333;
    margin-top: 10px;
    &:hover {
      background: #e7e7e7;
    }
  }
  .close-box {
      cursor: pointer;
      font-size: calc(var(--global-font-size) * 1.25);
      color: #999;
      line-height: 1;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      display: flex;
      justify-content: center;
      align-items: center;
      margin-top: -24px;
      &:hover {
        background-color: #e7e7e7;
      }
    }
}
</style>
