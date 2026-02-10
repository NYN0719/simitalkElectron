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
      <div class="menu-item" @click.stop="handleRecommend">
        <span>{{ getI18nPath('recommendCard') }}</span>
      </div>
      <!-- 用户名片分享 -->
      <div class="menu-item" @click.stop="handleUserCardShare">
        <span>{{ getI18nPath('userCardShare') }}</span>
      </div>
      <!-- <div class="menu-item" @click.stop="toggleSpecial" v-if="isFriend" >
        <span>{{ isSpecial ? getI18nPath('removeSpecial') : getI18nPath('addSpecial') }}</span>
      </div> -->
      <div class="menu-item" @click.stop="handleReport" v-if="!isMe">
        <span>{{ getI18nPath('report') }}</span>
      </div>
      <div class="menu-item" @click.stop="handleBlacklist" v-if="!showBlacklist && !isMe">
        <span>{{ getI18nPath('blacklist') }}</span>
      </div>
      <div class="menu-item" @click.stop="handleRemoveBlacklist" v-else-if="!isMe">
        <span>{{ getI18nPath('removeBlacklist') }}</span>
      </div>
      <div class="menu-item danger" @click.stop="handleDelete" v-if="!isMe">
        <span>{{ getI18nPath('deleteContact') }}</span>
      </div>
      <!-- <div class="menu-item" @click.stop="handleDelete" v-if="isMe">
        <span>{{ getI18nPath('deleteContact') }}</span>
      </div> -->
    </div>
  </div>
  <reportItem
    v-if="props.reportShow"
    :reportShow="props.reportShow"
    :nowSession="{thirdType:0,thirdID:props.userInfo.userId}"
    @close="handleReportClose"
    @update:reportShow="emit('update:reportShow', $event)"
  />
</template>

<script setup>
import { onMounted, onUnmounted, computed, ref, nextTick, watch } from "vue";
import { ElMessageBox } from "element-plus";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { createMessage } from "@/common/plugins/globalMessage";
import { useChatStore } from "@/store/pinia";
import ReportItem from "./reportItem.vue";
import { showDeleteFriendConfirm } from "@/common/utils/confirmDialog";
import { deleteSessionHistory, deleteSessionGroud } from "@/common/utils/ipcRendererEvents";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { getFriendReq } from '@/api/addressBook'
import {
  getBlacklistList,
  getFriendListAndGroupList,
} from "@/common/utils/init";
import { FORWARD_MSG_TYPE } from "@/constants";
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  userInfo: Object,
  reportShow: {
    type: Boolean,
    default: false,
  }
});
const isMe = computed(() => {
  return props.userInfo.isMe;
});
const emit = defineEmits(["delete", "close", "hideCard", "update:reportShow", "deleteContact", "updateAddressBook","updateSpecial"]);
const dropdownRef = ref(null);
const isFriend = ref(false);
const isSpecial = ref(false);

watch(() => props.userInfo.userId, () => {
  console.log("props.userInfo.userId", props.userInfo.userId);
  // getIsSpecial()
});

const getIsSpecial = async () => {
  const userId = props.userInfo?.userId;
  if (!userId) return;

  try {
    const res = await useAsyncData("isSpecial", { friendId:userId });
    if (res?.resultCode == "200") {
      isSpecial.value = !!res.content?.isSpecial;
    }
  } catch (error) {
    console.error("Failed to load isSpecial data", error);
  }
};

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
    //  检测isUserInfoCard的位置 + 自身宽度如果超出屏幕右侧，调整到屏幕左侧
    if(isUserInfoCard.offsetLeft + isUserInfoCard.offsetWidth + 130 > window.innerWidth){
      left = "-130px";
    }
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
  if (props.visible && !props.reportShow) {
    emit("close");
  }
};
const showBlacklist = ref(false)
const getBlack = async () => {
  window.api.getFriendByUserId(props.userInfo.userId).then(res => {
    // console.log('res',res)
    if(res){
      showBlacklist.value = res.isBlacklisted || false
    }
 })
}
getBlack()
onMounted(async () => {
  document.addEventListener("click", handleClickOutside); 
  // initBlackList()
  isFriend.value = await chatStore.getIsFriendFn(props.userInfo.userId);
  // getIsSpecial()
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
      "userNick": props.userInfo.userNick || props.userInfo.markName,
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
const handleReport = async (event) => {
  event.preventDefault(); // 阻止默认行为
  event.stopPropagation(); // 阻止事件冒泡
  
  // 立即关闭下拉菜单
  emit("close");
  
  // 等待一个微任务，确保关闭事件被处理
  await new Promise(resolve => setTimeout(resolve, 0));
  
  // 传递用户信息给举报窗口
  const reportData = {
    thirdType: 0, // 0: 用户
    thirdID: props.userInfo.userId,
    sessionName: props.userInfo.userNick || props.userInfo.userName,
    sessionPic: props.userInfo.userHeadUrl
  };
  
  window.electron.ipcRenderer.send('open-report-window', reportData);
};

// 处理举报框关闭
const handleReportClose = () => {
  emit("update:reportShow", false);
  emit("close");
  emit("hideCard");
};
// 加入黑名单
const handleBlacklist = async () => {
  emit("close");
  emit("hideCard");
  const userInfo = await getUserInfo();
  try {
    await ElMessageBox.confirm(
      getI18nPath('addBlackTips'),
      getI18nPath('addBlack'),
      {
        confirmButtonText: getI18nPath('confirm'),
        cancelButtonText: getI18nPath('cancel'),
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
      createMessage(getI18nPath('operationSuccess'));
      // 等待数据同步完成后再更新通讯录
      await getFriendListAndGroupList()
      await getBlacklistList()
      showBlacklist.value = true
      // 添加小延迟确保数据完全同步
      setTimeout(() => {
        emit("updateAddressBook");
      }, 100);
      emit("close");
    }
  } catch {
    // 用户取消，只关闭下拉菜单
    emit("close");
  }
};
const  handleRemoveBlacklist = async () => {
  emit("close");
  emit("hideCard");
  try {
    await ElMessageBox.confirm(
      getI18nPath('removeBlacklistTips'),
      {
        confirmButtonText: getI18nPath('confirm'),
        cancelButtonText: getI18nPath('cancel'),
        showClose: false,
        center: true,
        customClass: "group-name-confirm-dialog",
      }
    );
    const userInfo = await getUserInfo();
    const res = await useAsyncData("removeBlackList", {
      userId: userInfo.id,
      friendUserId: props.userInfo.userId,
    });
    if (res.resultCode == 200) {
      createMessage(getI18nPath('removeBlacklistSuccess'));
      showBlacklist.value = false
      // 等待数据同步完成后再更新通讯录
      await getFriendListAndGroupList()
      await getBlacklistList()
      // 添加小延迟确保数据完全同步
      setTimeout(() => {
        emit("updateAddressBook");
      }, 100);
      emit("close");

    }
  } catch (error) { 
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
        createMessage(getI18nPath('operationSuccess'));
        chatStore.setLastSelectedThirdID(null);
        await chatStore.getIsFriendFn(props.userInfo.userId);
        // 触发删除联系人事件
        emit("deleteContact", props.userInfo.userId);
        // 勾选不勾选都删除会话历史和会话，勾选应该删除本地的图片和视频文件，暂时不删除
        // if (confirm.checkboxValue) {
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
              chatStore.clearChatList({ thirdID: chatStore.nowSession.thirdID });
            }
          } catch (error) {
            console.error("清理会话数据失败:", error);
          }
        // }
        getBlacklistList()
        getFriendListAndGroupList()
      }
    }
  } catch {
    // 用户取消，只关闭下拉菜单
    emit("close");
  }
};
// 用户名片分享 和群名片分享功能一样
const handleUserCardShare = async () => {
  emit("close");
  emit("hideCard");
  // 获取用户信息
  const res = await useAsyncData('userUserInfo', { userId: props.userInfo.userId });
  let userInfo = props.userInfo
  if(res.resultCode == 200){
     userInfo = res.content.data;
  }
  ipcRenderer.send("open-group-name-card", {
    type: 'user',
    name: userInfo.userNick || userInfo.markName,
    faceURL: userInfo.userHeadUrl,
    qrcodeUrl: userInfo.userPlacardUrl,
    link: userInfo.userPlacardUrlLink,
  });
}

const toggleSpecial = async () => {
  await useAsyncData('setSpecialFriend', { 
    friendId: props.userInfo.userId,
    isSpecial: isSpecial.value?0:1
  });
  ipcRenderer.send("updateFriendStatus", props.userInfo.userId, { isSpecial: !isSpecial.value });
  isSpecial.value = !isSpecial.value;
  emit("close");
  emit("hideCard");
}
</script>

<style scoped lang="less">
.user-menu-dropdown {
  position: absolute;
  background: #f5f5f5;
  width: 130px;
  padding: 5px;
  border-radius: 5px;
  // line-height: 25px;
  z-index: 999;
  box-shadow: 2px 0 2px #ccc;

  .menu-item {
    padding: 4px 10px;
    cursor: pointer;
    border-radius: 3px;
    min-height: 25px;
    display: flex;
    align-items: center;
    white-space:pre-wrap;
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
  /* height: 200px; */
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
