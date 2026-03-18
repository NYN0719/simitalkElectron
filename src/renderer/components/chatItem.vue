<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import useNowSession from "@/hook/useNowSeesion";
import AvatarImage from "@/components/AvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import { useChatStore } from "@/store/pinia";
import { chatFormatTimestamp, isMsgCanSelect } from "@/common/utils";
import { useAsyncData } from "@/api";
import { getUserInfo, getState } from "@/store";
import LoadingComponent from "./LoadingComponent.vue";
import WarnComponent from "./WarnComponent.vue";
import { ElMessage } from "element-plus";
const { nowSession } = useNowSession();
const props = defineProps(["chatItem", "lastItemTime"]);
const chatStore = useChatStore();
import { MESSAGE_TYPE , LOCALMESSAGE} from "@/constants";
import ChatItemText from "./chatItems/chatItemText.vue";
import ChatItemImage from "./chatItems/chatItemImage.vue";
import ChatItemVideo from "./chatItems/chatItemVideo.vue";
import ChatItemFile from "./chatItems/chatItemFile.vue";
import ChatItemVoice from "./chatItems/chatItemVoice.vue";
import ChatItemCard from "./chatItems/chatItemCard.vue";
import ChatItemArticle from "./chatItems/chatItemArticle.vue";
import ChatItemCall from "./chatItems/chatItemCall.vue";
import ChatItemForward from "./chatItems/chatItemForward.vue";
import ChatItemQuote from "./chatItems/chatItemQuote.vue";
import TranslateContent from "./translateContent.vue";
import ChatTranslateBtn from "@/components/chatTranslateBtn.vue";
import ChatItemOutLink from "./chatItems/chatItemOutLink.vue";  
import ChatItemSystemNotice from "./chatItems/chatItemSystemNotice.vue";
import ChatItemSystemForward from "./chatItems/chatItemSystemForward.vue"
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import useI18nPath from "@/hook/useI18n";
import { createMessage } from "@/common/plugins/globalMessage";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { checkStrIsCurrentLanguage } from "@/common/utils/checkStrIsCurrentLanguage";
import UserSetting from "./settingWindow/userSetting.vue";
const isShowTime = ref(false);
const timeout = 2 * 60 * 1000;
if (props.lastItemTime === false) {
  isShowTime.value = true;
} else {
  if (props.chatItem.msgTime - props.lastItemTime.msgTime > timeout) {
    isShowTime.value = true;
  }
}

//右键增强菜单
const showMenu = (event, item) => {
  if (chatStore.multiSelect) {
    return;
  }
  chatStore.setChatItem(item);
  chatStore.setContextMenu({
    show: true,
    x: event.pageX - 50,
    y: event.pageY,
  });
};

const reEdit = (chatItem) => {
  chatStore.setReEditChatItem(chatItem);
};

const showCard = async (event, id, objInfo) => {
  const userInfo = await getUserInfo();
  if (userInfo.id == id) return;
  const friend = await window.api.getFriendByUserId(id)
  const isMyFriend = await chatStore.getIsFriendFn(id);
  objInfo.isFriend = friend?true:false;
  objInfo.userHeadUrl = objInfo.avatar
  objInfo.userId = id;
  
  // 计算弹框位置，确保不超出屏幕边界
  let x = event.pageX;
  let y = event.pageY > 410 ? event.pageY - 200 : event.pageY;
  
  // 获取屏幕宽度和高度
  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;
  const cardWidth = 300; // 用户卡片宽度
  const cardHeight = 400; // 用户卡片高度
  
  // 调整 x 坐标，防止超出右边界
  if (x + cardWidth > screenWidth) {
    x = screenWidth - cardWidth - 10;
  }
  
  // 调整 y 坐标，防止超出下边界
  if (y + cardHeight > screenHeight) {
    y = screenHeight - cardHeight - 10;
  }
  
  // 确保不超出左边界和上边界
  if (x < 10) x = 10;
  if (y < 10) y = 10;
  
  chatStore.setUserInfoCard({
    show: true,
    x: x,
    y: y,
    userInfo: {
      ...(friend ? friend : objInfo),
      isFriend: isMyFriend,
    },
  });
  let userUserInfoObj = await useAsyncData("userUserInfo", { userId: id });
  if (friend) {
    const userInfoCardObj = {
      show: true,
      x: x,
      y: y,
      userInfo: {
        isFriend: isMyFriend,
        isMe: false,
        isDeputyGroupMaster: objInfo.isDeputyGroupMaster,
        isGroupMaster: objInfo.isGroupMaster,
        labels: userUserInfoObj.content.data.labels || [],
        ...friend,
      },
    };
    //如果是好友，则更新会话列表备注名和头像等信息 并更新会话列表备注名和头像等信息
    // 后续需支持socket可以实施更新
    const sessionItem = chatStore.sessionList.find(
      (item) => item.thirdID === userUserInfoObj.content.data.userId
    );
    if (sessionItem) {
      sessionItem.sessionName =
        userInfoCardObj.userInfo.markName || userInfoCardObj.userInfo.userNick;
      updateSessionobj(sessionItem);
    }
    chatStore.setUserInfoCard(userInfoCardObj);
  } else {
    if (userUserInfoObj.resultCode === "200") {
      const userInfoCardObj = {
        show: userInfo.id == id ? false : true,
        x: userInfo.id != id ? x : x - 300,
        y: userInfo.id != id ? y : y,
        userInfo: {
          isFriend: isMyFriend,
          isMe: userInfo.id == id ? true : false,
          ...userUserInfoObj.content.data,
          userNick: objInfo.nickName || userUserInfoObj.content.data.userNick,
          labels: userUserInfoObj.content.data.labels || [],
        },
      };
      chatStore.setUserInfoCard(userInfoCardObj);
    }
  }
  api.downloadAvatar(`user-${id}`, userUserInfoObj.content.data.userHeadUrl);
};
// 左键点击事件
const startLongPress = async (event, item, objInfo) => {
  showCard(event, item, objInfo);
};
// 右键点击事件
const stopRightLongPress = async (event, friendId, objInfo) => {
  const userInfo = await getUserInfo();
  // 如果群组点击自己直接return
  if (nowSession.value.thirdType == 0 || userInfo.id == friendId) return;
  const friend = await window.api.getFriendByUserId(friendId)
  if (friend?.userId) {
    objInfo.isFriend = true;
  } else {
    objInfo.isFriend = false;
  }
  chatStore.setChatItem(objInfo);
  chatStore.setContextMenu({
    avatarRightShow: true,
    x: event.pageX,
    y: event.pageY,
  });
};

const messages = computed(() => {
  if (!props.chatItem?.msgContent) return [];
  try {
    let parsed = [];
    if (Array.isArray(props.chatItem.msgContent)) {
      parsed = props.chatItem.msgContent;
    } else if (props.chatItem.msgType == 30 && typeof props.chatItem.msgContent === "string") {
      parsed = JSON.parse(props.chatItem.msgContent) || [];
    } else {
      return [];
    }
    const transParsed = parsed.map((e) => {
      return {
        ...e,
        // 记录外层的消息id
        originClientMsgID: props.chatItem.clientMsgID,
        isForward: true,
        msgContentJson: e.msgContent ? JSON.parse(e.msgContent) : {},
      };
    });
    // 检查解析结果是否为数组
    if (Array.isArray(transParsed)) {
      return transParsed;
    } else {
      console.warn("解析后的msgContent不是数组类型:", parsed);
      return []; // 返回空数组
    }
  } catch (error) {
    console.error("解析 msgContent 时出错:", error);
    return []; // 返回空数组
  }
});

const contentTextStyle = computed(() => {
  let background = "";
  let marginTop = "";
  let padding = "";
  let borderRadius = "";
  let border = "";
  const chatItem = props.chatItem;
  if (
    [
      MESSAGE_TYPE.CARD,
      MESSAGE_TYPE.ARTICLE,
      MESSAGE_TYPE.IMAGE,
      MESSAGE_TYPE.VIDEO,
      MESSAGE_TYPE.FORWARD,
      MESSAGE_TYPE.OUTLINK,
      MESSAGE_TYPE.SYSTEM_FORWARD
    ].includes(chatItem.msgType) &&
    chatItem.msgBelong === 0
  ) {
    background = "#fff";
  }

  if (chatItem.msgType == MESSAGE_TYPE.QUOTE) {
    background = "transparent";
  }
  if (chatItem.msgBelong == 1 && nowSession.value.thirdType === 0) {
    marginTop = "6px";
  }
  if (
    [MESSAGE_TYPE.QUOTE, MESSAGE_TYPE.VIDEO, MESSAGE_TYPE.IMAGE].includes(
      chatItem.msgType
    )
  ) {
    // 检查是否有转自信息
    const hasOriginAuthor = 
      chatItem?.messageOriginAuthor || 
      chatItem?.messageBody?.messageOriginAuthor;
    // 如果是转自消息，保留 padding；否则设为 0
    padding = hasOriginAuthor ? "8px" : "0";
    borderRadius = "5px";
    if ([MESSAGE_TYPE.VIDEO, MESSAGE_TYPE.IMAGE].includes(chatItem.msgType)) {
      border = "0.5px solid #e7e7e7e";
    }
  }
  if(chatItem.msgType === MESSAGE_TYPE.FILE){
    padding = "16px";
    background = "#fff";
  }
  return {
    background: background,
    marginTop: marginTop,
    padding: padding,
    borderRadius,
    border,
  };
});

const originAuthor = computed(() => {
  const raw =
    props.chatItem?.messageOriginAuthor ??
    props.chatItem?.messageBody?.messageOriginAuthor ??
    null;
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw !== "string") return { name: String(raw) };

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : { name: raw };
  } catch (e) {
    return { name: raw };
  }
});

// 异步获取原作者好友备注名
const originAuthorMarkName = ref("");
watch(originAuthor, async (oa) => {
  if (!oa?.userId) {
    originAuthorMarkName.value = "";
    return;
  }
  try {
    const friend = await window.api.getFriendByUserId(oa.userId);
    originAuthorMarkName.value = friend?.markName || "";
  } catch {
    originAuthorMarkName.value = "";
  }
}, { immediate: true });

const originAuthorDisplayName = computed(() => {
  const oa = originAuthor.value;
  if (!oa) return "";
  const name = (
    originAuthorMarkName.value ||
    oa.name ||
    oa.userNick ||
    oa.nickName ||
    oa.userName ||
    (oa.userId != null ? String(oa.userId) : "")
  );
  if (name.length > 8) {
    return name.substring(0, 8) + "...";
  }
  return name;
});

const isShowOriginAuthor = computed(() => {
  return !!originAuthor.value && !!originAuthorDisplayName.value;
});

const { ipcRenderer } = window.electron;
const openPersonalCenter = async (userId) => {
  try {
    await ipcRenderer.invoke('open-community-window', {
      openPersonalCenter: true,
      userId: userId
    });
  } catch (error) {
    console.error('打开个人中心失败:', error);
  }
};

const openCommunitySquare = async () => {
  try {
    await ipcRenderer.invoke('open-community-window');
  } catch (error) {
    console.error('打开广场失败:', error);
  }
};

const openCommunityById = async (communityId) => {
  try {
    await ipcRenderer.invoke('open-community-window', {
      communityHomeId: communityId
    });
  } catch (error) {
    console.error('打开社区失败:', error);
  }
};

const isShowMultiSelectCheckbox = computed(() => {
  return isMsgCanSelect(props.chatItem);
});

const handleMultiSelectCheckboxChange = () => {
  const { isSelected, clientMsgID } = props.chatItem;
  let multiSelectMessages = chatStore.multiSelectMessages;
  if (isSelected) {
    multiSelectMessages.push(props.chatItem);
  } else {
    multiSelectMessages = multiSelectMessages.filter(
      (item) => item.clientMsgID !== clientMsgID
    );
  }
  chatStore.setMultiSelectMessages(multiSelectMessages);
};

const handleClickChatItem = (event, chatItem) => {
  if (chatStore.multiSelect && isShowMultiSelectCheckbox.value) {
    event.stopPropagation();
    chatItem.isSelected = !chatItem.isSelected;
    handleMultiSelectCheckboxChange();
  }
};

const updateChatItemSelected = (item) => {
  const { clientMsgID, isSelected } = item;
  let multiSelectMessages = chatStore.multiSelectMessages;
  if (isSelected === false) {
    multiSelectMessages = multiSelectMessages.filter(
      (item) => item.clientMsgID !== clientMsgID
    );
  }
  chatStore.setMultiSelectMessages(multiSelectMessages);
};

function getAddGroupMsg(){
  const data = JSON.parse(props.chatItem.msgContent);
  
  // console.log('getAddGroupMsg 原始数据:', data); //群聊确认通过的相关代码
  
  // 检查是否是通过推荐加入的特殊消息
  if (data.content === "您通过推荐加入群聊" || 
      (data.messageBody && data.messageBody.content === "您通过推荐加入群聊")) {
    return getI18nPath('joinGroupByRecommend');
  }
  
  // 由于 pushDataChat 会将 msgContent 解析后展开到顶层，
  // 所以 joinGroupMessage 可能在顶层，也可能在嵌套结构中
  let joinGroupMessage = data.joinGroupMessage;
  let inviteUser, beInviteUser;
  
  if (joinGroupMessage) {
    // 直接结构（pushDataChat 展开后）
    inviteUser = joinGroupMessage.inviteUser;
    beInviteUser = joinGroupMessage.beInviteUser;
  } else if (data.messageBody && data.messageBody.joinGroupMessage) {
    // 嵌套在 messageBody 中的结构
    joinGroupMessage = data.messageBody.joinGroupMessage;
    inviteUser = joinGroupMessage.inviteUser;
    beInviteUser = joinGroupMessage.beInviteUser;
  } else if (data.beInviteUser && data.inviteUser) {
    // 历史消息：后端直接把邀请结构平铺在顶层（无 joinGroupMessage 包裹）
    inviteUser = data.inviteUser;
    beInviteUser = data.beInviteUser;
  } else {
    console.warn('getAddGroupMsg: 未找到邀请结构', data);
  }
  
  // 确保数据存在
  if (!inviteUser || !beInviteUser || !Array.isArray(beInviteUser)) {
    console.warn('getAddGroupMsg: 消息结构不完整', { inviteUser, beInviteUser, data });
    return '用户加入群聊';
  }

  // console.log('getAddGroupMsg: 最终数据', { inviteUser, beInviteUser });

  // 如果邀请者和被邀请者是同一个人（自己加入的情况）
  const isSelfJoin = inviteUser?.userId && beInviteUser.length === 1 && 
                     inviteUser.userId === beInviteUser[0]?.userId;
  
  if(isSelfJoin){
    // 如果是当前用户自己加入的，显示"我加入了群聊"
    if(chatStore.userInfo.id === inviteUser.userId){
      return getI18nPath('iJoin');
    }
    // 如果是其他用户自己加入的，显示"xxx加入了群聊"
    const userNick = beInviteUser[0]?.userGroupNick || inviteUser?.userGroupNick || '用户';
    return `"${userNick}"${getI18nPath('joinGroup')}`;
  }

  // 如果当前用户是邀请者
  if(chatStore.userInfo.id === inviteUser?.userId){
    return `${getI18nPath('youInvite')}"${beInviteUser.map(item=>item.userGroupNick).join('、')}"${getI18nPath('joinGroup')}`
  }
  
  // 如果没有邀请者信息
  if(!inviteUser||!inviteUser.userGroupNick){
    return `"${beInviteUser.map(item=>item.userGroupNick).join('、')}" ${getI18nPath('joinGroup')}`
  }
  
  // 正常情况：xxx邀请xxx加入群聊
  return `"${inviteUser.userGroupNick}"${getI18nPath('invite')}"${beInviteUser.map(item=>item.userGroupNick).join('、')}"${getI18nPath('joinGroup')}`
}//群聊确认通过的相关代码

function getExitGroupMsg(){
  const data = JSON.parse(props.chatItem.msgContent);
  return `"${data.outGroupMessage.userNicks}" ${getI18nPath('youOut')}`
}
function getGroupUserMuteMsg(){
  const data = JSON.parse(props.chatItem.msgContent);
  // 自己被禁言或者取消禁言
  if(data.groupName){
    const text = data?.userWordsState ==1?`${getI18nPath('muteMyself')}`:`${getI18nPath('cancelMuteMyself')}`
    return text
  }
  let users = data?.changeUsers||[]
  if(users.length === 0){
    return ''
  }
  let isLimit = false
  // 截取前5
  if(users.length>5){
    users = users.slice(0,5)
    isLimit = true
  }
  const status = data?.status
  const userNames = users.map(item=>item.markName||item.userMarkName||item.userNick)
  return `${status === 1 ? getI18nPath('muteUser') : getI18nPath('cancelMute')} ${userNames.join(',')} ${isLimit ? '...':''}`
}

function getGroupDuptyMsg(){
  try {
    const data = JSON.parse(props.chatItem.msgContent);
    if(!data.userNicks){
      return ''
    }
    let userNicks = data.userNicks
    const type = data?.type
    let str = ''
    let isLimit = false
    if(Array.isArray(userNicks)){
      if(userNicks.length>5){
        userNicks = userNicks.slice(0,5)
        isLimit = true
      }
      str = `${userNicks.join(',')} ${isLimit ? '...':''}`
    }else{
      str = userNicks
    }
    return `${type === 1 ? getI18nPath('becomeAdmin',{user:str}) : getI18nPath('cancelAdmin',{user:str})}`
  } catch (error) {
    return ''
  }
}

function getGroupTransferMsg(){
  const data = JSON.parse(props.chatItem.msgContent);
  return getI18nPath('becameGroupOwner', { user: data?.userNick })
}

// 非国际化语言，别人发的，显示翻译按钮
const isNotViewLanguage = computed(()=>{
  let msgContent = props.chatItem.msgContent
  const isCheckType = [MESSAGE_TYPE.TEXT,MESSAGE_TYPE.QUOTE].includes(props.chatItem.msgType)
  const isOther = props.chatItem.msgBelong === 1

  if(props.chatItem.msgType === MESSAGE_TYPE.QUOTE){
    msgContent = props.chatItem.text
  }
  const isNoTranslate = ![1,2,3].includes(props.chatItem.messageTranslateStatus)
  return !checkStrIsCurrentLanguage(msgContent)&&isCheckType&&isOther&&isNoTranslate
})
const isHasTranslateContent = computed(()=>{
  return [MESSAGE_TYPE.TEXT,MESSAGE_TYPE.QUOTE].includes(props.chatItem.msgType)
})
const emit = defineEmits(["addFriend"])
const addFriend = () => {
  if(!chatStore.isFriend){
    emit("addFriend")
  } else{
    createMessage(getI18nPath('isFriend'))
  }
}
</script>
<template>
  <div
    class="chat-item-box"
    v-if="chatItem"
    :id="chatItem.clientMsgID"
    :class="{
      'flash-highlight': chatItem.clientMsgID === chatStore.locateClientMsgId && chatItem.msgType !== MESSAGE_TYPE.INTOGROUP,
    }"
  >
    <p
      class="chat-item-time"
      v-if="
        isShowTime &&
        chatItem.msgContent &&
        chatItem.msgType !== MESSAGE_TYPE.GROUPANNOUNCEMENT
      "
    >
      {{ chatFormatTimestamp(chatItem.msgTime) }}
    </p>
    <div
      v-if="chatItem.msgType === MESSAGE_TYPE.REVOKE || chatItem.msgType === MESSAGE_TYPE.REVOKE_MANAGER"
      class="chat-item-revoke"
    >
      <!-- 撤回消息 -->
      <p v-if="chatItem.msgType === MESSAGE_TYPE.REVOKE">
        {{
          `${chatItem.msgBelong === 1 ? chatItem.markName  ||  chatItem.nickName || chatItem.userNick : getI18nPath('you')} ${getI18nPath('recallMsg')}`
        }}<span
          class="re-edit"
          @click="reEdit(chatItem)"
          v-if="chatItem.msgState === 4"
          >{{getI18nPath('reEdi') }}</span
        >
      </p>
      <p v-else-if="chatItem.msgType === MESSAGE_TYPE.REVOKE_MANAGER">
        {{getI18nPath('userRevoke',{user: chatItem.revokeManagerName || chatItem.nickName}) }}
        
      </p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.CHANGEDGROUPNAME" class="chat-item-revoke">
      <p>{{ getI18nPath('changedGroupName') }}</p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.ADDGROUP " class="chat-item-revoke">
      <p>{{ getAddGroupMsg() }}</p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.INFORMEXITGROUP || chatItem.msgType === MESSAGE_TYPE.EXITGROUP" class="chat-item-revoke">
      <p>{{ getExitGroupMsg() }}</p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.USERMUTE" class="chat-item-revoke">
      <p>{{ getGroupUserMuteMsg() }}</p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.BANADMIN" class="chat-item-revoke">
      <p>{{ getGroupDuptyMsg() }}</p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.INTOGROUP" class="chat-item-revoke">
      <p>{{getI18nPath('inviteTips')}}</p>
    </div>
    <div v-else-if="chatItem.msgType === LOCALMESSAGE.NOT_FRIEND" class="chat-item-revoke" >
      <p>{{getI18nPath('notFriend')}} <span @click="addFriend" class="not-friend-msg">{{getI18nPath('addFriend')}}</span></p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.GROUPTRANSFER" class="chat-item-revoke">
      <p>{{ getGroupTransferMsg() }}</p>
    </div>
    <div v-else-if="chatItem.msgType === MESSAGE_TYPE.PIN_MESSAGE" class="chat-item-revoke">
      <p>{{ chatItem.msgContent }}</p>
    </div>
    <div
      v-else-if="
        chatItem.msgType !== MESSAGE_TYPE.REVOKE &&
        chatItem.msgContent &&
        chatItem.msgType !== MESSAGE_TYPE.GROUPANNOUNCEMENT &&
        chatItem.msgType !== MESSAGE_TYPE.CHANGEDGROUPNAME
      "
      class="multiple-box"
      :class="{
        'choosed-box': chatItem.isSelected,
        'multiple-box-right': chatItem.msgBelong === 0,
      }"
      @click="handleClickChatItem($event, chatItem)"
    >
      <div class="checkbox-container" v-show="chatStore.multiSelect">
        <el-checkbox
          v-model="chatItem.isSelected"
          class="chat-item-checkbox"
          v-show="isShowMultiSelectCheckbox"
          @change="handleMultiSelectCheckboxChange"
          @click.stop
        />
      </div>
      <div
        :class="{
          'chat-item': true,
          'chat-item-right': chatItem.msgBelong === 0,
        }"
      >
        <div class="avatar">
          <AvatarImage
            :src="chatItem.avatar"
            :name="`user-${chatItem.senderID}`"
            @click="
              chatStore.multiSelect
                ? null
                : startLongPress($event, chatItem.senderID, chatItem)
            "
            @contextmenu.prevent="
              chatStore.multiSelect
                ? null
                : stopRightLongPress($event, chatItem.senderID, chatItem)
            "
          />
        </div>
        <div class="content-box-wrapper">
          <div class="content">
            <div
              :class="{
                chatItemClass: true,
                chatItemClassRight: chatItem.msgBelong === 0,
              }"
            >
              <!-- 发送中loading -->
              <div
                :class="{
                  'self-left': true,
                  'self-left-right': chatItem.msgBelong === 1,
                  'self-left-left': chatItem.msgBelong === 0,
                }"
              >
                <div
                  class="self-loading"
                  v-if="
                    chatItem.msgState === 1 &&
                    chatItem.msgType != MESSAGE_TYPE.FILE &&
                    chatItem.msgBelong == 0 &&
                    chatItem.msgType != MESSAGE_TYPE.VIDEO
                  "
                >
                  <LoadingComponent />
                </div>
                <div class="self-loading">
                  <WarnComponent
                    :chatItem="chatItem"
                    :nowSession="nowSession"
                    v-if="chatItem.msgState === 3"
                  />
                </div>
              </div>
              <div
                class="content-nick"
                v-if="chatItem.msgBelong !== 0 && nowSession.thirdType == 1"
              >
                <span
                  v-if="nowSession.thirdType == 1 && chatItem.userName"
                  class="userCid"
                  :style="{
                    color:
                      chatItem.isDeputyGroupMaster == 1
                        ? '#07C160'
                        : chatItem.isGroupMaster == 1
                          ? '#EF872B'
                          : '',
                  }"
                  >{{ chatItem.userName }}</span
                >
                <div style="display: inline-block; margin-left: 2px;">
                  <authBadge 
                    :nickname="chatItem.markName || chatItem.nickName || chatItem.userNick"
                    :user-id="chatItem.senderID"
                    type="user"
                    :border-radius="4"
                    custom-padding="1px 2px"
                    :icon-size="12"
                    class="chat-item-auth-badge"
                  />
                </div>
              </div>
              <div
                class="content-box"
                :style="contentTextStyle"
                @contextmenu.prevent="showMenu($event, chatItem)"
              >
                <div v-if="isShowOriginAuthor" class="forward-origin">
                  <span class="forward-origin-label">转自:</span>
                  <div v-if="originAuthor.sourceType" class="forward-origin-name">
                    <span v-if="originAuthor.sourceType ==2 "  class="forward-origin-name" style="cursor: pointer;" @click="openCommunitySquare">[广场]</span>
                    <span v-else-if="originAuthor.sourceType ==1"  class="forward-origin-name" style="cursor: pointer;" @click="openCommunityById(originAuthor.id)">[{{ originAuthor.information }}]</span>
                    <span v-else class="forward-origin-name" style="cursor: pointer;" @click="openPersonalCenter(originAuthor.userId)">[个人中心]</span>
                  </div>
                  <div class="forward-origin-avatar" @click="showCard($event, originAuthor.userId, originAuthor)" style="cursor: pointer;">
                    <AvatarImage
                      :src="originAuthor.avatar"
                      :name="`origin-${originAuthor.userId || originAuthorDisplayName}`"
                    />
                  </div>
                  <span class="forward-origin-name" @click="showCard($event, originAuthor.userId, originAuthor)" style="cursor: pointer;">{{ originAuthorDisplayName }}</span>
                </div>
                <!-- 消息类型组件 -->
                <ChatItemText
                  v-if="chatItem.msgType === MESSAGE_TYPE.TEXT"
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                  :originAuthor="originAuthor"
                />
                <ChatItemImage
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.IMAGE"
                  :chatItem="chatItem"
                  :nowSession="nowSession"
                  :multiSelect="chatStore.multiSelect"
                  :originAuthor="originAuthor"
                  @updateChatItemSelected="updateChatItemSelected"
                />
                <ChatItemVideo
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.VIDEO"
                  :chatItem="chatItem"
                  :nowSession="nowSession"
                  :multiSelect="chatStore.multiSelect"
                  :originAuthor="originAuthor"
                  @updateChatItemSelected="updateChatItemSelected"
                />
                <ChatItemFile
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.FILE"
                  :chatItem="chatItem"
                  :nowSession="nowSession"
                  :multiSelect="chatStore.multiSelect"
                  :originAuthor="originAuthor"
                  @updateChatItemSelected="updateChatItemSelected"
                />
                <ChatItemVoice
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.VOICE"
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                />
                <ChatItemCard
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.CARD"
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                />
                <ChatItemArticle
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.ARTICLE"
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                />
                <ChatItemForward
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.FORWARD"
                  :chatItem="chatItem"
                  :nowSession="nowSession"
                  :multiSelect="chatStore.multiSelect"
                />
                <ChatItemQuote
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.QUOTE"
                  :chatItem="chatItem"
                  :nowSession="nowSession"
                  :multiSelect="chatStore.multiSelect"
                />
                <ChatItemCall
                  v-else-if="
                    chatItem.msgType === MESSAGE_TYPE.VOICECALL ||
                    chatItem.msgType === 130 ||
                    chatItem.msgType === 131
                  "
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                />
                <ChatItemOutLink
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.OUTLINK"
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                  style="width: 240px;"
                />
                <ChatItemSystemForward 
                  v-else-if="chatItem.msgType === MESSAGE_TYPE.SYSTEM_FORWARD"
                  :chatItem="chatItem"
                  :multiSelect="chatStore.multiSelect"
                />
                <!-- 特殊处理 -->
                <div v-else-if="chatItem.msgType == 30 && !messages?.length">
                  {{ getI18nPath('notSupportMsg') }}
                </div>
                <div class="content-quote" v-else>
                  <p class="content-text">{{ getI18nPath('notSupportMsg') }}</p>
                </div>
              </div>
            </div>
          </div>
          <TranslateContent :chatItem="chatItem" v-if="isHasTranslateContent" :multiSelect="chatStore.multiSelect" @contextmenu.prevent="showMenu($event, chatItem)"/>
          <!-- 群组翻译开关 -->
          <ChatTranslateBtn :chatItem="chatItem" v-if="isNotViewLanguage"/>
        </div>
      </div>
    </div>
  </div>

</template>
<style lang="less">

.self-left {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;

  &.self-left-right {
    top: 50%;
    transform: translateY(-50%);
    left: auto;
    right: -35px;
  }
}
.self-left-left {
  left: -25px;
}

.el-loading-spinner {
  font-size: calc(var(--global-font-size) * 0.625); /* 将 30px 替换为你想要的大小 */
}
.chat-item-box {
  // 多选item
  .multiple-box {
    display: flex;
    justify-content: center;
    // 右边差8px 为了滚动条留出位置
    padding: 10px 4px 10px 12px;
    justify-content: flex-start;
    box-sizing: border-box;
    .checkbox-container {
      width: 32px;
      .chat-item-checkbox { 
        margin: 6px 5px 0 5px;
        .el-checkbox__inner {
          width: 20px;
          height: 20px;
          border-radius: 20px;
          // 取消原本动画
          transition: all 0s;
          border: 1px solid #b0b0b0;
          &::after {
            // 取消原本动画
            transition: all 0s;
          }
        }
      }
    }
  }
  .multiple-box-right {
    justify-content: flex-end;
  }
  .choosed-box {
    background-color: #dddddd;
  }
  pre {
    white-space: pre-wrap;
    overflow-wrap: break-word; /* 允许长单词换行 */
  }
  width: 100%;
  @keyframes rotate {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .chat-item-time {
    width: 100%;
    text-align: center;
    font-size: calc(var(--global-font-size) * 0.75);
    color: #aaa;
    padding: 10px 0;
  }

  .chat-item-revoke {
    width: 85%;
    text-align: center;
    margin: 0 auto;

    p {
      width: 100%;
      font-size: var(--global-font-size);
      color: #aaa;
      line-height: var(--global-font-size);
      padding: 10px 0;
      white-space: pre-wrap;
      line-height: 1.6;
      word-break: break-word;
      span {
        color: #3d8af5;
        cursor: pointer;
      }
    }
    .not-friend-msg {
      // line-height: 1.6;
      color: #409eff;
      cursor: pointer;
      margin: 0 10px;
    }
  }
  

  .chat-item {
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
    width: calc(100% - 32px);
    position: relative;
    overflow-x: hidden;
    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 10px;
      margin: 6px;
      overflow: hidden;
      cursor: pointer;
      flex-shrink: 0;
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }
    .content-box-wrapper{
      width: 100%;
    }
    .content {
      // width: calc(100% - 44px);
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: flex-start;
      margin-bottom: 8px;

      .content-nick {
        font-size: calc(var(--global-font-size) * 0.8125);
        color: #333;
        padding: 6px 0 5px 0px;
        line-height: calc(var(--global-font-size) * 0.8125);
        user-select: text;
        display: flex;
        align-items: center;

      }
      .chatItemClass {
        max-width: 60%;
        position: relative;
      }
      .chatItemClassRight {
        display: flex;
        align-items: center;
      }
      .content-box {
        border-radius: 10px;
        box-sizing: border-box;
        padding: 7px 12px;
        background-color: #fff;
        overflow: visible;
        display: inline-block;
        max-width: 100%;
        min-height: 20px;


        .forward-origin {
          display: flex;
          align-items: center;
          justify-content: flex-start !important;
          gap: 6px;
          font-size: calc(var(--global-font-size) * 0.75);
          line-height: 1.2;
          // padding: 8px 8px 0;
          color: #000 !important;
          user-select: text;
          position: relative;
          z-index: 10;
          padding: 7px 0;

          .forward-origin-label {
            flex-shrink: 0;
            color: #000;
          }
          .forward-origin-avatar {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            overflow: hidden;
            flex-shrink: 0;
          }
          .forward-origin-name {
            min-width: 0;
            max-width: 260px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            color: #3d8af5;
            font-weight: 500;
          }
        }
      }
    }
  }

  .chat-item-right {
    flex-direction: row-reverse;
    .avatar {
      margin-top: 0;
    }

    .content {
      align-items: flex-end;
      .content-box {
        overflow: visible;

        &:has(.forward-origin) {
          background-color: #fff;
        }

        &:not(:has(.forward-origin)) {
          background-color: #3d8af5;
        }

        .forward-origin {
          * {
            color: #000 !important;
          }
          color: #000 !important;
          justify-content: flex-start !important;
          background-color: #fff;
          // margin: -7px -12px 6px -12px;
          // padding: 6px 12px;
          // border-bottom: 1px solid #f0f0f0;

          .forward-origin-label {
            color: #000;
          }
          .forward-origin-name {
            color: #3d8af5 !important;
            font-weight: 500;
          }
        }

        .content-file {
          width: calc(100% + 28px);
          min-width: 200px;
          padding: 12px;
          box-sizing: border-box;
          background-color: #fff;
          margin: -14px;
        }
      }
    }
  }
  .userCid {
    padding: 2px 6px;
    background: #dddddd;
    border-radius: 3px;
    font-size: calc(var(--global-font-size) * 0.75);
    display: inline-block;
  }
  .el-message-box {
    max-height: 600px !important;
    overflow-y: scroll !important;
  }

  .el-dialog__body {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .el-progress__text {
    min-width: 0 !important;
    width: 100% !important;
  }

  .rotated {
    transform: rotate(180deg);
  }

  .message-link {
    color: blue;
    text-decoration: underline;
    cursor: pointer;
    word-break: break-all;
  }
  .message-link:hover {
    opacity: 0.8;
  }
  .error-icon {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    background-color: rgba(
      255,
      255,
      255,
      0.8
    ); /* 可选：添加背景色以提高可读性 */
  }
  .custom-message-box {
    white-space: pre-wrap;
    white-space: break-spaces;
  }
}

</style>
<style>
.el-message-box__message {
  width: 400px !important;
  max-height: 500px !important;
  overflow-y: scroll !important;
}
.el-message-box__message p {
  white-space: pre-wrap !important;
  white-space: break-spaces !important;
}
/* 全局样式文件 */
.custom-message-box .el-message-box__message {
  user-select: text !important;
  -webkit-user-select: text !important;
  -moz-user-select: text !important;
  -ms-user-select: text !important;
  cursor: text;
}

/* 优化文本显示 */
.custom-message-box .el-message-box__content {
  white-space: pre-wrap;
  word-break: break-word;
  padding: 10px;
  line-height: 1.4;
}
img,
video {
  -webkit-user-drag: none;
}
.re-edit{
  display: inline-block;
  margin-left: 10px;
}
</style>
<style lang="less" scoped>
@keyframes flash {
  0% {
    background-color: transparent;
  }
  25% {
    background-color: rgba(64, 158, 255, 0.2);
  }
  75% {
    background-color: rgba(64, 158, 255, 0.2);
  }
  100% {
    background-color: transparent;
  }
}

.flash-highlight {
  animation: flash 1.5s ease-in-out;
}
</style>
