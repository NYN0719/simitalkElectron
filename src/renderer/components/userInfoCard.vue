<script setup>
import { ref, computed, nextTick, watch,getCurrentInstance,onMounted } from "vue";
import { useAsyncData } from "@/api";
import { setState, getState, getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import { ElMessage } from "element-plus";
import { MoreFilled } from "@element-plus/icons-vue";
import UserMenuDropdown from "./userMenuDropdown.vue";
import ReportItem from "./reportItem.vue";
import { displacementDecrypt } from "@/common/utils/encrypt";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import useNowSession from "@/hook/useNowSeesion";
const { getNowSessionItem } = useNowSession();
import { createMessage } from "@/common/plugins/globalMessage";
import { getFriendListAndGroupList } from "@/common/utils/init";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath,code2Translate } = useI18nPath(__I18N_PATH__);
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import editLabel from "@/components/editLabel.vue";
import {
  replaceGroupUsers,
} from "@/common/utils/ipcRender/ipcRenderGroupUser";
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;
const { proxy } = getCurrentInstance();
const userInfoCardObj = computed(() => {
  return ref(chatStore.userInfoCard).value;
});
const inputMarkName = ref(false);
const showEditIcon = ref(false);
const markNameInputRef = ref(null);
const tempMarkName = ref(''); // 临时存储编辑中的备注名
const showMenu = ref(false);
const reportShow = ref(false);
const menuCooldown = ref(false); // 菜单冷却期标志
const isSpecial = ref(false);

// 计算字符长度，中文算2个字符，其他算1个
const calculateCharLength = (str) => {
  if (!str) return 0;
  let length = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charAt(i);
    // 判断是否为中文字符
    if (/[\u4e00-\u9fa5]/.test(char)) {
      length += 2;
    } else {
      length += 1;
    }
  }
  return length;
};

//修改备注

const toggleMarkNameInput = async (event) => {
  inputMarkName.value = true;
};

// 校验备注名
const validateMarkName = () => {
  const markName = tempMarkName.value.trim();
  const charLength = calculateCharLength(markName);
  
  if (charLength > 20) {
    createMessage(getI18nPath("remarkLongTips"));
    return false;
  }
  
  return true;
};

// 处理回车键保存
const handleMarkNameKeydown = (event) => {
  if (event.isComposing) {
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault(); // 阻止默认行为
    if (validateMarkName()) {
      updateFriendMarkName();
    }
  }
};

const updateFriendMarkName = async () => {
  // 先校验
  if (!validateMarkName()) {
    return;
  }
  
  const markName = tempMarkName.value.trim();
  chatStore.chatList.forEach((item) => {
    if (item.senderID === userInfoCardObj.value.userInfo.userId) {
      item.markName = markName
        ? markName
        : userInfoCardObj.value.userInfo.userNick;
      item.nickName = markName
        ? markName
        : userInfoCardObj.value.userInfo.userNick;
    }
  });
  chatStore.updateChatList([...chatStore.chatList]);
  const sessionItem = chatStore.sessionList.find(
    (item) => item.thirdID === userInfoCardObj.value.userInfo.userId
  );
  if (sessionItem) {
    sessionItem.sessionName = markName
      ? markName
      : userInfoCardObj.value.userInfo.userNick;
    updateSessionobj(sessionItem);
  }
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    friendUserId: userInfoCardObj.value.userInfo.userId,
    friendMarkName: markName || userInfoCardObj.value.userInfo.userNick,
  };
  const userUpdateFriendMarkNameObj = await useAsyncData(
    "userUpdateFriendMarkName",
    reData
  );
  
  // 保存成功后更新原始数据
  userInfoCardObj.value.userInfo.markName = markName;
  inputMarkName.value = false;

  getFriendListAndGroupList();

  // 如果是群聊中修改备注，需要更新群组用户信息
  if (chatStore.nowSession.thirdType === 1) {
    // 更新当前聊天列表中的用户信息
    const groupUserList = [
      {
        userId: userInfoCardObj.value.userInfo.userId,
        userHeadUrl: userInfoCardObj.value.userInfo.userHeadUrl,
        userNick: userInfoCardObj.value.userInfo.userNick,
        userMarkName: markName,
        userName: userInfoCardObj.value.userInfo.userName,
        isDeputyGroupMaster: userInfoCardObj.value.userInfo.isDeputyGroupMaster,
        isGroupMaster: userInfoCardObj.value.userInfo.isGroupMaster,
      },
    ];
    ipcRenderer.send("updateGroupUserInfo", {
      thirdID: chatStore.nowSession.thirdID,
      groupUserList,
    });

    const res = await useAsyncData("getGroupInfo", {
      groupId: chatStore.nowSession.thirdID,
      userId: userInfo.id,
    });
    if (res && res.resultCode == 200) {
      replaceGroupUsers({
        groupInfo: res.content.groupInfo,
        thirdID: chatStore.nowSession.thirdID,
      });
    }
    // 同步更新本地 Store 的群成员缓存，确保 UI 实时刷新
    try {
      chatStore.updateUserRemark(
        chatStore.nowSession.thirdID,
        userInfoCardObj.value.userInfo.userId,
        markName
      );
    } catch (_) {}
  }
};
const sendMsg = async (chartType, item) => {
  const thirdID = item.userId;
  const data = await getNowSessionItem(thirdID);
  let sessionItem = {};
  if (data && data.length > 0) {
    // 如果checkThirdIDExists 为true 则不更新sessionName
    const exists = data[0].thirdID == thirdID;
    sessionItem = {
      ...data[0],
      sessionName:
        userInfoCardObj.value.userInfo.markName ||
        data[0].sessionName ||
        userInfoCardObj.value.userInfo.userNick,
      sessionTime: exists ? data[0].sessionTime : new Date().getTime(),
      unreadNum: 0,
    };
  } else {
    //从本地好友列表获取用户昵称
    const friend = await window.api.getFriendByUserId(thirdID);
    let userNickname = item.markName || item.userNick;
    if (friend) {
      userNickname = friend.markName || friend.userNick;
    }
    sessionItem = {
      thirdID: thirdID,
      thirdType: chartType,
      sessionPic: item.userHeadUrl,
      sessionName: userNickname,
      sessionContent: "",
      sessionTime: new Date().getTime(),
      unreadNum: 0,
      show: 0,
    };
  }
  chatStore.setNavInd(1);
  ipcRenderer.send("insertOrReplaceSessionToTable", sessionItem);
  chatStore.setNowSession(Object.assign({ ID: 9999 }, sessionItem));
  chatStore.setLastSelectedThirdID(sessionItem.thirdID);
  if (chartType == 0) {
    chatStore.chatList = [];
    chatStore.getChaList({ thirdID: sessionItem.thirdID, isFirst: true });
    hideCard();
  }
};
const hideCard = () => {
  chatStore.setUserInfoCard({
    show: false,
    x: 0,
    y: 0,
    userInfo: {},
  });
  inputMarkName.value = false;
  showMenu.value = false;
  reportShow.value = false; // 确保举报框状态也重置
  menuCooldown.value = false; // 重置冷却期
};
const sendMoudleType = ref(false); // 添加好友弹框
const greetWord = ref(""); // 添加好友问候
const notesWord = ref(""); // 备注
const addfriendObj = ref({});
const sendFriendFun = async () => {
  addfriendObj.value = userInfoCardObj?.value.userInfo;
  hideCard();
  sendMoudleType.value = true;
  greetWord.value = "";
  notesWord.value = "";
};
function cancle() {
  sendMoudleType.value = false;
}
const friendUserId = ref(-99);
// 发送事件
const addFriendSend = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    friendUserId: addfriendObj.value.userId,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
    requestSource: 1,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    createMessage(getI18nPath("sended"));
    sendMessage({
      messageType: 21,
      targetID: addfriendObj.value.userId,
      chartType: 0,
    });
    sendMoudleType.value = false;
    cancle();
  } else {
    createMessage(code2Translate(userAddFriendObj.resultCode,userAddFriendObj.resultDesc,userAddFriendObj.content.data));
  }
};
function copyOrderNumber(val) {
  navigator.clipboard.writeText(val).then(() => {
    createMessage(getI18nPath("copySuccess"));
  });
}

const handleInputBlur = (event) => {
  // 检查点击的目标是否是保存按钮
  if (event.relatedTarget && event.relatedTarget.tagName === "BUTTON") {
    return;
  }
  // 失去焦点时恢复原始值
  tempMarkName.value = userInfoCardObj.value.userInfo.markName || '';
  inputMarkName.value = false;
};

function startVoiceCall() {
  if (!online.value) {
    return createMessage(getI18nPath("netWorkTip"));
  }
  ipcRenderer.send("voice-call-start", {
    thirdID: userInfoCardObj.value.userInfo.userId,
  });
}

async function editMarkName() {
  // 初始化临时变量为当前备注名
  tempMarkName.value = userInfoCardObj.value.userInfo.markName || userInfoCardObj.value.userInfo.userNick||'';
  inputMarkName.value = true;
  await nextTick();
  markNameInputRef.value?.focus();
}

function toggleMenu() {
  // 如果举报框正在显示或菜单处于冷却期，不切换菜单状态
  if (reportShow.value || menuCooldown.value) {
    return;
  }
  
  // 确保菜单状态正确切换
  const currentState = showMenu.value;
  showMenu.value = !currentState;
}

function closeMenu() {
  showMenu.value = false;
}

const handleLabelChanged = async () => {
  const res = await useAsyncData("userUserInfo", { 
    userId: userInfoCardObj.value.userInfo.userId,
  })
  if(res.resultCode == 200){
    chatStore.setUserInfoCard({
      ...userInfoCardObj.value,
      userInfo: {
        ...userInfoCardObj.value.userInfo,
        labels: res.content.data.labels  || [],
      },
    });
  }

  
};

const getLabelNames = (labels) => {
  const labelNames = labels.map(label => label.labelName).join(", ");
  if(labelNames.endsWith(",")){
    return labelNames.slice(0, -1);
  }
  return labelNames;
};

// 监听举报框状态变化
watch(reportShow, (newValue, oldValue) => {
  if (oldValue === true && newValue === false) {
    // 举报框从显示变为隐藏时，确保菜单状态重置
    showMenu.value = false;
    
    // 激活冷却期，防止点击事件冒泡导致菜单重新打开
    menuCooldown.value = true;
    setTimeout(() => {
      menuCooldown.value = false;
    }, 200); // 200ms 冷却期
    
    // 使用 nextTick 确保状态更新完成
    nextTick(() => {
      // 状态更新完成
    });
  }
});
const handleMarkNameClick = async() => {
 editMarkName()
};

// 点击头像预览
const handleAvatarClick = async () => {
  if (!userInfoCardObj.value.userInfo.userHeadUrl) return;
  
  // 使用聊天中的图片预览组件
  window.electron.ipcRenderer.send('open-media-preview', {
    module: 'userCard',
    files: [userInfoCardObj.value.userInfo.userHeadUrl],
    type: 'image',
    nowSession: {
      thirdID: userInfoCardObj.value.userInfo.userId,
      thirdType: 0,
    },
  });
};

// 打开个人中心
const openPersonManagement = async () => {
  try {
    const result = await ipcRenderer.invoke('open-community-window', {
      openPersonalCenter: true,
      userId: userInfoCardObj.value.userInfo.userId
    });
  } catch (error) {
    console.error('打开个人中心失败:', error);
  }
  hideCard();
};
const getlistOfPreviewImages = async () => {
  const userId = userInfoCardObj.value.userInfo?.userId;
  if (!userId) return;

  try {
    const [previewRes, communityRes] = await Promise.all([
      useAsyncData("listOfPreviewImagesInUserCenter", { userId, size: 3 }),
      useAsyncData("lastActiveCommunity", { userId, size: 2 }),
    ]);

    const nextCard = { ...userInfoCardObj.value };

    if (previewRes?.resultCode == "200") {
      const rawList = previewRes.content?.data || [];
      const flatImages = rawList.flatMap((item) => item?.reduceImages || []);
      nextCard.previewImages = flatImages
        .slice(0, 3)
        .map((img) => (typeof img === "string" ? img.replace(/^\[/, "") : img));
    }

    if (communityRes?.resultCode == "200") {
      nextCard.lastActiveCommunity = communityRes.content?.data || [];
    }

    chatStore.setUserInfoCard(nextCard);
  } catch (error) {
    console.error("Failed to load preview or community data", error);
  }
};
// 切换不同用户时也拉取预览图，避免卡片保持展示状态时不触发
watch(
  () => userInfoCardObj.value.userInfo?.userId,
  (userId) => {
    if (userInfoCardObj.value.show && userId) {
      getlistOfPreviewImages();
      getIsSpecial();
    }
  }
);

const getIsSpecial = async () => {
  const userId = userInfoCardObj.value.userInfo?.userId;
  if (!userId) return;

  // 如果是当前用户则不请求
  const currentUser = await getUserInfo();
  if (userId === currentUser?.id){
    isSpecial.value = false;
    return;
  };

  try {
    const res = await useAsyncData("isSpecial", { friendId:userId });
    if (res?.resultCode == "200") {
      isSpecial.value = res.content?.isSpecial;
    }
  } catch (error) {
    console.error("Failed to load preview or community data", error);
  }
}

/**
 * 打开指定社区的新窗口
 * 
 * @param {string|number} communityId - 社区ID
 */
const goToCommunity = async (communityId) => {
  await ipcRenderer.invoke('open-community-window', {
        communityHomeId: communityId,
      });
      hideCard();
}

// 动态列宽：1 条用内容宽，多条均分至多三列
const activeCommunityColumns = computed(() => {
  const len = userInfoCardObj.value.lastActiveCommunity?.length || 0;
  if (len <= 1) return "max-content";
  const cols = Math.min(Math.max(len, 1), 3);
  return `repeat(${cols}, minmax(0, 1fr))`;
});

</script>
<template>
  <div class="userinfo-card" v-if="userInfoCardObj.show">
    <div class="userinfo-card-shadow" @click="hideCard"></div>

    <div
      :style="{ top: `${userInfoCardObj.y}px`, left: `${userInfoCardObj.x}px` }"
      class="userinfo-card-main"
    >
      <!-- 右上角菜单按钮 -->
      <div
        class="userinfo-menu-btn"
        @click="toggleMenu"
        @click.stop
        v-if="userInfoCardObj.userInfo.isMe || userInfoCardObj.userInfo.isFriend && userInfoCardObj.userInfo.artificialType !=2"
      >
        <el-icon><MoreFilled /></el-icon>
        <UserMenuDropdown
          :visible="showMenu"
          :user-info="userInfoCardObj?.userInfo"
          :reportShow="reportShow"
          @close="closeMenu"
          @hideCard="hideCard"
          @update:reportShow="reportShow = $event"
        />
      </div>
      <img class="specialStar" v-if="isSpecial" src="@/assets/images/star.png" :style="{width: '15px', height: '15px'}">
      <ul class="userinfo-list" :class="{ 'is-me': userInfoCardObj.userInfo.isMe }">
        <div class="userinfo-list-top">
          <li>
            <CommonAvatarImage
              v-if="
                userInfoCardObj.userInfo.userHeadUrl &&
                userInfoCardObj.userInfo.userId
              "
              class="img-info-header"
              :url="userInfoCardObj.userInfo.userHeadUrl"
              :name="`user-${userInfoCardObj.userInfo.userId}`"
              @click="handleAvatarClick"
            />
            <div class="userinfo-box">
              <p class="userinfo-markName">
                <authBadge 
                  :nickname="userInfoCardObj.userInfo.markName || userInfoCardObj.userInfo.userNick"
                  :userId="userInfoCardObj.userInfo.userId"
                  type="user"
                />
                <!-- <el-icon
                  v-if="userInfoCardObj.userInfo.isFriend"
                  style="cursor: pointer"
                  @click="inputMarkName = true"
                  ><EditPen
                /></el-icon> -->
              </p>
              <p
                class="userinfo-text"
                v-if="
                  !userInfoCardObj.userInfo.isMe &&
                  userInfoCardObj.userInfo.addCardType !== 0
                "
              >
                {{ getI18nPath("name") }}:<span
                  style="cursor: pointer"
                  @dblclick="copyOrderNumber(userInfoCardObj.userInfo.userNick)"
                  >{{ userInfoCardObj.userInfo.userNick }}</span
                >
              </p>
              <p class="userinfo-text" v-if="userInfoCardObj.userInfo.userName">
                {{ `ID:${userInfoCardObj.userInfo.userName}` }}
                <el-icon
                  @click="copyOrderNumber(userInfoCardObj.userInfo.userName)"
                  style="
                    cursor: pointer;
                    margin-left: 2px;
                    transform: translateY(2px);
                  "
                  ><CopyDocument
                /></el-icon>
              </p>
              <p class="userinfo-text" v-if="userInfoCardObj.userInfo.tpUserId">
                {{ getI18nPath("chainlessId") }}:{{
                  displacementDecrypt(userInfoCardObj.userInfo.tpUserId)
                }}
                <el-icon
                  @click="
                    copyOrderNumber(
                      displacementDecrypt(userInfoCardObj.userInfo.tpUserId)
                    )
                  "
                  style="cursor: pointer"
                  ><CopyDocument
                /></el-icon>
              </p>
            </div>
          </li>
        </div>
        <li
          class="userinfo-list-bot"
          style="margin-top: 10px; border-bottom: none"
          v-if="
            userInfoCardObj.userInfo.isFriend && !userInfoCardObj.userInfo.isMe
          "
        >
          <p class="userinfo-title">{{ getI18nPath("remark") }}</p>
          <el-input
            v-model="tempMarkName"
            :placeholder="getI18nPath('iuputRemark')"
            class="remark-input"
            v-if="inputMarkName"
            @blur="handleInputBlur"
            @keydown.enter="handleMarkNameKeydown"
            ref="markNameInputRef"
          />
          <p
            class="userinfo-value"
            @click="handleMarkNameClick"
            v-if="!inputMarkName"
          >
            <span v-if="userInfoCardObj.userInfo.markName">{{
              userInfoCardObj.userInfo.markName
            }}</span>
            <span class="mark" v-else>{{
              userInfoCardObj.userInfo.userNick
            }}</span>
          </p>
          <el-icon
            size="16"
            v-show="!inputMarkName"
            style="margin-left: auto; cursor: pointer"
            @click="editMarkName"
            ><Edit
          /></el-icon>
          <div
            class="updateBtn"
            @mousedown.prevent="updateFriendMarkName"
            v-show="inputMarkName"
          >
            {{ getI18nPath("save") }}
          </div>
        </li>
        <li
          class="userinfo-list-bot"
          style=" border-bottom: none"
          v-if="
            userInfoCardObj.userInfo.isFriend && !userInfoCardObj.userInfo.isMe
          "
        >
          <p class="userinfo-title">{{ getI18nPath("tags") }}</p>
          <p class="userinfo-value">
            <div v-if="userInfoCardObj.userInfo.labels && userInfoCardObj.userInfo.labels.length > 0" class="tag-names" :title="getLabelNames(userInfoCardObj.userInfo.labels)">{{ getLabelNames(userInfoCardObj.userInfo.labels) }}</div>
            <div v-else>{{ getI18nPath("noTag") }}</div>
          </p>
          <editLabel :friendUserId="userInfoCardObj.userInfo.userId" :selectedLabels="userInfoCardObj.userInfo.labels || []" @labelChanged="handleLabelChanged" />
        </li>
        <li
          class="userinfo-list-bot"
          v-if="userInfoCardObj.userInfo.addCardType !== 0"
          style=" height: auto; padding: 5px 0"
        >
          <p class="userinfo-text userInfoSign">
            {{ getI18nPath("sign") }}:
            {{ userInfoCardObj.userInfo.userSign || getI18nPath("notSetSign") }}
          </p>
        </li>
        <!-- <li v-if="userInfoCardObj.userInfo.isFriend">
          <p class="userinfo-title">共同群聊</p>
          <p class="userinfo-value">0个</p>
        </li> -->
        <li class="userinfo-list-bot personal-center" @click="openPersonManagement" style="cursor: pointer;" v-if="!userInfoCardObj.userInfo.isMe">
          <p class="userinfo-title">{{ getI18nPath("personalCenter") }}</p>
          <div class="personal-center__preview">
            <div v-for="(item, index) in userInfoCardObj.previewImages" :key="`${item}-${index}`" class="personal-center__preview-item">
              <img :src="item" alt="" />
            </div>
          </div>
          <img src="../assets/images/icon_arrow.png" alt="" class="icon-arrow">
        </li>
        <li class="userinfo-list-bot" style="border: none;padding-top: 10px;" v-if="userInfoCardObj.lastActiveCommunity?.length>0 && !userInfoCardObj.userInfo.isMe">
          <p class="userinfo-title">{{ getI18nPath("recentlyActive") }}</p>
          <div class="active-community-list" :style="{ gridTemplateColumns: activeCommunityColumns }">
            <el-tooltip
              v-for="(item,index) in userInfoCardObj.lastActiveCommunity"
              :key="index"
              effect="light"
              placement="top-start"
              :content="item.communityName"
              :show-after="200"
              popper-class="active-community-tooltip"
              :teleported="true"
              :popper-options="{
                strategy: 'fixed',
                modifiers: [
                  { name: 'offset', options: { offset: [0, 8] } },
                  { name: 'preventOverflow', options: { boundary: 'viewport', padding: 12 } },
                  { name: 'flip', options: { fallbackPlacements: ['bottom-start', 'right-start', 'left-start'] } },
                ],
              }"
            >
              <button
                type="button"
                class="activeCommunity"
                :style="{ width: (userInfoCardObj.lastActiveCommunity?.length || 0) === 1 ? 'auto' : '100%' }"
                @click="goToCommunity(item.communityId)"
              >
                <span class="name">{{ item.communityName }}</span>
              </button>
            </el-tooltip>
          </div>
        </li>
      </ul>
      <div>
        <ul
          class="friend-operating-list"
          :class="{ 'is-me': userInfoCardObj.userInfo.isMe }"
          v-if="userInfoCardObj.userInfo.isFriend && !userInfoCardObj.userInfo.isMe"
        >
          <li @click="sendMsg(0, userInfoCardObj.userInfo)" v-if="!userInfoCardObj.userInfo.isMe">
            <img
              src="../assets/images/xiaoxi.png"
              alt=""
              class="icon-operating"
            />
            <p>{{ getI18nPath("sendMsg") }}</p>
          </li>
          <li @click="startVoiceCall()" v-if="!userInfoCardObj.userInfo.isMe">
            <img
              src="../assets/images/call.png"
              alt=""
              class="icon-operating"
            />
            <p>{{getI18nPath('startVoiceCall')}}</p>
          </li>
          <!-- <li>
          <img src="../assets/images/dianhua.png" alt="" class="icon-operating">
          <p>打电话</p>
        </li> -->
          <!-- <li>
          <img src="../assets/images/blog.png" alt="" class="icon-operating">
          <p>博客</p>
        </li> -->
        </ul>
        <p
          class="add-friend-btn"
          v-if="!userInfoCardObj.userInfo.isFriend && !userInfoCardObj.userInfo.isMe"
          @click="sendFriendFun"
        >
          {{ getI18nPath("addFriend") }}
        </p>
      </div>
    </div>
  </div>
  <el-dialog
    v-model="sendMoudleType"
    :title="getI18nPath('addFriendTittle')"
    align-top
    style="width: 30%; border-radius: 10px"
    @close="cancle"
  >
    <el-space direction="vertical" alignment="start">
      <el-input
        v-model="greetWord"
        :placeholder="getI18nPath('sendGreet')"
        maxlength="32"
      >
        <template #prepend>{{ getI18nPath("greet") }}</template>
      </el-input>
      <el-input
        v-model="notesWord"
        :placeholder="getI18nPath('setFriendRemark')"
        maxlength="15"
      >
        <template #prepend>{{ getI18nPath("remark") }}</template>
      </el-input>
    </el-space>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="sendMoudleType = false">{{
          getI18nPath("cancel")
        }}</el-button>
        <el-button type="primary" @click="addFriendSend">
          {{ getI18nPath("send") }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>
<style scoped lang="less">
.userinfo-card {
  width: 100%;
  height: 100%;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9999;
  .userinfo-card-shadow {
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0);
    position: absolute;
    top: 0;
    left: 0;
   
  }
  .userinfo-card-main {
    width: 280px;
    background-color: #fff;
    border-radius: 10px;
    border: 1px solid #e0e0e0;
    box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
    /* padding-bottom: 28px; */

    position: absolute;
    z-index: 9999;

    .userinfo-menu-btn,.specialStar{
      position: absolute;
      top: 20px;
      right: 12px;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      // cursor: none;
      border-radius: 4px;
      transition: background-color 0.2s ease;

      &:hover {
        background-color: #f5f5f5;
      }

      .el-icon {
        font-size: 16px;
        color: #666;
      }
    }
    .specialStar{
      top: 40px;
      right: 15px;
    }
    .userinfo-list {
      width: 100%;
      padding: 20px 26px 20px;
      box-sizing: border-box;
      
      &.is-me {
        padding: 20px 26px 15px;
      }
      
      li {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        /* border-bottom: 1px solid #ebebeb; */
        box-sizing: border-box;
        /* padding: 16px 0 0; */
        .img-info-header {
          width: 52px;
          height: 52px;
          border-radius: 15px;
          flex-shrink: 0;
          object-fit: cover;
          cursor: pointer;
          transition: opacity 0.2s ease;
          
          &:hover {
            opacity: 0.8;
          }
        }
        .userinfo-box {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: flex-start;
          margin-left: 14px;
          .userinfo-markName {
            cursor: pointer;
            padding: 1px 0;
            max-width: 150px;
            font-weight: 600;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #1a1a1a;
            display: flex;
            align-items: center;
            gap: 4px;
            .text {
              overflow: hidden;
              white-space: nowrap;
              text-overflow: ellipsis;
              flex: 1;
            }
          }
          .userinfo-text {
            font-size: calc(var(--global-font-size) * 0.625);
            color: #7f7f7f;
            margin-top: 4px;
            line-height: 1.5;
            max-width: 150px;
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;

          }
        }
        .userinfo-title {
          min-width: 30px;
          font-size: calc(var(--global-font-size) * 0.75);
          color: #7f7f7f;
          width: 25%;
          flex-shrink: 0;
        }
        .center-value{
          width: 80%;
        }
        .icon-arrow{
          width: 18px;
          height: 18px;
         
        }
        .remark-input {
          height: 18px;
          font-size: calc(var(--global-font-size) * 0.75);
          color: #1a1a1a;
          width: 55%;
          height: 60%;
        }
        .userinfo-value {
          width: 65%;
          font-size: calc(var(--global-font-size) * 0.75);
          // color: #1a1a1a;
          overflow: hidden; /* 确保超出部分隐藏 */
          white-space: nowrap; /* 确保文本在一行内显示 */
          text-overflow: ellipsis; /* 使用省略号表示超出的文本 */
          span {
            color: #7f7f7f;
            display: inline-block;
          }
          .mark {
            font-size: calc(var(--global-font-size) * 0.75);
            color: #bababa;
          }
          .tag-names{
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }
      }
      // li:last-child {
      //   border-bottom: none;
      // }
    }
    .friend-operating-list {
      width: 100%;
      display: flex;
      align-items: center;
      padding-bottom: 20px;
      justify-content: center;
      
      &.is-me {
        padding-bottom: 10px;
        
        li .icon-operating {
          width: 22px;
          height: 22px;
        }
      }
      
      li {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        margin: 0 25px;
        .icon-operating {
          width: 19px;
          height: 19px;
          margin-bottom: 7px;
        }
        p {
          font-size: calc(var(--global-font-size) * 0.625);
          color: #5b6b92;
        }
      }
    }
    .add-friend-btn {
      width: 145px;
      height: 40px;
      background: #f2f2f2;
      border-radius: 20px;
      font-weight: 500;
      font-size: var(--global-font-size);
      color: #3d8af5;
      text-align: center;
      line-height: 40px;
      margin: 0 auto 20px;
      cursor: pointer;
    }
  }
  .userinfo-list-top {
    /* padding-bottom: 16px; */
    margin-bottom: 10px;
    li {
      width: 100%;
    }
  }
  .userinfo-list-bot {
    font-size: calc(var(--global-font-size) * 0.625);
    color: #7f7f7f;
    line-height: 1.5;
    display: flex;
    min-height: 40px;
    height: auto;
    border-top: solid 1px #ebebeb;
    // border-bottom: solid 1px #ebebeb;
    .userinfo-text {
      margin-top: 4px;
      font-size: calc(var(--global-font-size) * 0.75);
      word-break: break-all;
      overflow-wrap: break-word;
      white-space: normal;
      /* border: none; */
      /* padding-bottom: 10px; */
    }
  }
}
.userInfoSign {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
  overflow: hidden;
}

:deep(.el-input__inner) {
  height: 100% !important;
}
.updateBtn {
  color: #3d8af5;
  cursor: pointer;
  margin-left: 15px;
  /* margin: 0 10px; */
}
.personal-center {
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #ebebeb;
}

.personal-center__preview {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 36px;
  gap: 8px;
  flex: 1;
  align-items: center;
  min-height: 36px;
}

.personal-center__preview-item {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  overflow: hidden;
  background: #e2e2e2;
  display: flex;
  align-items: center;
  justify-content: center;
}

.personal-center__preview-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.active-community-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
}


.active-community-list {
  display: grid;
  gap: 8px;
  width: 100%;
  justify-content: flex-start;
}

.activeCommunity {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  padding: 8px 10px;
  background: #f6f8fb;
  border: 1px solid #e5e9f0;
  border-radius: 8px;
  color: #000;
  font-size: 13px;
  transition: all 0.2s ease;
  min-height: 34px;
  line-height: 1.4;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  box-sizing: border-box;

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

:deep(.active-community-tooltip) {
  z-index: 2147483647 !important;
  pointer-events: auto;
  max-width: 320px;
  white-space: normal;
  word-break: break-word;
  line-height: 1.5;
  padding: 10px 12px;
}

:global(.active-community-tooltip) {
  z-index: 2147483647 !important;
}
</style>
