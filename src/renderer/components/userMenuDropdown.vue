<template>
  <div>
    <div
      ref="dropdownRef"
      class="user-menu-dropdown"
      v-show="visible"
      @click.stop
      :style="dropdownStyle"
    >
      <!-- 调试信息 -->
      <div class="menu-item" @click="handleRecommend">
        <span>推荐名片给朋友</span>
      </div>
      <div class="menu-item" @click="handleReport">
        <span>举报</span>
      </div>
      <div class="menu-item" @click="handleBlacklist">
        <span>加入黑名单</span>
      </div>
      <div class="menu-item danger" @click="handleDelete">
        <span>删除联系人</span>
      </div>
    </div>
  </div>
  <reportItem
    v-if="reportShow"
    v-model:reportShow="reportShow"
    :nowSession="{thirdType:0,thirdID:props.userInfo.userId}"
    @close="emit('close');emit('hideCard')"
  />
</template>

<script setup>
import { onMounted, onUnmounted, computed, ref, nextTick } from "vue";
import { ElMessageBox } from "element-plus";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { createMessage } from "@/common/plugins/globalMessage";
import { useChatStore } from "@/store/pinia";
import ReportItem from "./reportItem.vue";
import { showDeleteFriendConfirm } from "@/common/utils/confirmDialog";
import { deleteSessionHistory, deleteSessionGroud } from "@/common/utils/ipcRendererEvents";

import { FORWARD_MSG_TYPE } from "@/constants";
const chatStore = useChatStore();
const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  userInfo: Object
});
const emit = defineEmits(["delete", "close", "hideCard"]);
const reportShow = ref(false);
const dropdownRef = ref(null);
//定位计算
const dropdownStyle = computed(() => {
  if (!props.visible) return {};
  const buttonElement = dropdownRef.value?.parentElement;
  if (!buttonElement) return { left: "0px", top: "100%" };

  const isUserInfoCard = buttonElement.closest(".userinfo-card-main");

  let left = "0px";
  let top = "100%";

  if (isUserInfoCard) {
    // userInfoCard 中：从左侧对齐
    left = "0px";
  } else {
    // friendList 中：向左偏移
    left = "-130px";
  }

  return {
    left,
    top,
  };
});

// 点击外部区域关闭菜单
const handleClickOutside = (event) => {
  if (props.visible) {
    emit("close");
  }
};
onMounted(() => {
  document.addEventListener("click", handleClickOutside);
  // initBlackList()
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
});
// 推荐好友
const handleRecommend = () => {
  emit("close");
  emit("hideCard");
  const sendData = {
    msgType: 6,
    msgContent: JSON.stringify({
      "userNick": props.userInfo.markName || props.userInfo.userNick,
      "userName": props.userInfo.userName,
      "userSex": props.userInfo.userSex,
      "userHeadUrl": props.userInfo.userHeadUrl,
      "userId": props.userInfo.userId,
      "userCode":""
    })
  };
  chatStore.setForwardMsgList([sendData],'single');
  chatStore.setForwardMsgType(FORWARD_MSG_TYPE.SINGLE)
  // sendMessage(sendData);
  
};
// 举报
const handleReport = async () => {
  // emit("close");
  // 延迟隐藏用户信息卡片，确保举报弹窗先显示
  // await nextTick();
  // emit("hideCard");
  reportShow.value = true;
};
// 加入黑名单
const handleBlacklist = async () => {
  emit("close");
  emit("hideCard");
  const userInfo = await getUserInfo();
  try {
    await ElMessageBox.confirm(
      "加入到黑名单，你将不再收到对方消息",
      "加入黑名单",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        showClose: false,
        center: true,
        customClass: "group-name-confirm-dialog",
      }
    );
    // 用户确认后，关闭下拉菜单并隐藏用户信息卡片
    const data = await useAsyncData("addBlackList", {
      userId: userInfo.id,
      friendUserId: props.userInfo.userId,
    });
    if (data.resultCode == 200) {
      createMessage("加入黑名单成功");
      emit("close");
    }
  } catch {
    // 用户取消，只关闭下拉菜单
    emit("close");
  }
};
// 删除联系人
const handleDelete = async () => {
  emit("close");
  emit("hideCard");
  try {
    const confirm = await showDeleteFriendConfirm()
    if(confirm.confirmed){
      const userInfo = await getUserInfo();
      const res = await useAsyncData("deleteFriend", {
        userId: userInfo.id,
        friendUserId: props.userInfo.userId,
      });
      if(res.resultCode == 200){
        createMessage("删除联系人成功");
        
        // removeGroupLocally(targetId);
        // await getGroupList();
        if (confirm.checkboxValue) {
          try {
            deleteSessionHistory({
              thirdID: props.userInfo.userId,
              thirdType: 0,
            });
            deleteSessionGroud({
              thirdID: props.userInfo.userId,
              thirdType: 0,
            });
            if(chatStore.nowSession.thirdID == props.userInfo.userId){
              chatStore.setNowSession({});
            }
            console.log("清理会话数据成功");
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }
        }
      }
    }
  } catch {
    // 用户取消，只关闭下拉菜单
    emit("close");
  }
};
</script>

<style scoped lang="less">
.user-menu-dropdown {
  position: absolute;
  background: #f5f5f5;
  width: 130px;
  padding: 5px;
  border-radius: 5px;
  line-height: 25px;
  z-index: 999;
  box-shadow: 2px 0 2px #ccc;

  .menu-item {
    padding: 4px 10px;
    cursor: pointer;
    border-radius: 3px;
    min-height: 25px;
    display: flex;
    align-items: center;
    &:hover {
      background: #5f98f6;
      color: #fff;
    }

    &.danger {
      color: #ff4d4f;
      &:hover {
        background: #ff4d4f;
        color: #fff;
      }
    }

    span {
      font-size: 14px;
    }
  }
}
</style>
<style>
/* 群名称修改确认对话框样式 */
.group-name-confirm-dialog {
  text-align: center;
  width: 320px;
  height: 200px;
  border-radius: 10px;
}

.group-name-confirm-dialog .el-message-box__title {
  text-align: center;
  font-weight: bold;
  margin-top: 15px;
}

.group-name-confirm-dialog .el-message-box__content {
  text-align: center;
  /* font-weight: bold; */
  /* color: ; */
  color: #000;
  font-weight: normal;
  font-size: 14px;
  margin-top: 10px;
}

.group-name-confirm-dialog .el-message-box__btns {
  text-align: center;
  /* padding-bottom:15px; */
  margin-top: 10px;
}

.group-name-confirm-dialog .el-button {
  margin: 0 10px;
  width: 40%;
}

.group-name-confirm-dialog .el-button:focus {
  outline: none;
  box-shadow: none;
}

.group-name-confirm-dialog .el-button:focus-visible {
  outline: none;
  box-shadow: none;
}

.group-name-confirm-dialog .el-button--primary:focus {
  outline: none;
  box-shadow: none;
}

.group-name-confirm-dialog .el-button--primary:focus-visible {
  outline: none;
  box-shadow: none;
}
</style>
