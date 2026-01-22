<template>
    <div class="system-message">
        <!-- 撤回消息 -->
        <p v-if="chatItem.msgType === MESSAGE_TYPE.REVOKE">
            {{ `${chatItem.msgBelong === 1 ? chatItem.markName || chatItem.nickName || chatItem.userNick || chatItem.senderUserMarkName || chatItem.senderUserNick || chatItem.senderUserGroupNick : getI18nPath('you')} ${getI18nPath('recallMsg')}` }}
        </p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.REVOKE_MANAGER">{{getI18nPath('userRevoke',{user: chatItem.revokeManagerName || chatItem.nickName}) }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.CHANGEDGROUPNAME">{{ getI18nPath('changedGroupName') }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.ADDGROUP">{{ getAddGroupMsg() }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.INFORMEXITGROUP || chatItem.msgType === MESSAGE_TYPE.EXITGROUP">{{ getExitGroupMsg() }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.USERMUTE">{{ getGroupUserMuteMsg() }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.BANADMIN">{{ getGroupDuptyMsg() }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.INTOGROUP">{{getI18nPath('inviteTips')}}</p>
        <p v-else-if="chatItem.msgType === LOCALMESSAGE.NOT_FRIEND">{{getI18nPath('notFriend')}} <span @click="addFriend" class="not-friend-msg">{{getI18nPath('addFriend')}}</span></p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.GROUPTRANSFER">{{getGroupTransferMsg() }}</p>
        <p v-else-if="chatItem.msgType === MESSAGE_TYPE.PIN_MESSAGE">{{ chatItem.msgContent }}</p>
    </div>
</template>

<script setup>
import { ref } from "vue";
import useI18nPath from "@/hook/useI18n";
import { MESSAGE_TYPE, LOCALMESSAGE } from "@/constants";
import { getUserInfo } from "@/store";
import { onMounted } from "vue";

const { getI18nPath } = useI18nPath('message.renderer.components.chatItem');
const userInfo = ref({});

const props = defineProps({
    chatItem: {
        type: Object,
        default: () => ({})
    }
})

onMounted(async()=>{
    userInfo.value = await getUserInfo();
})


function getGroupDuptyMsg(){
  try {
    const data = JSON.parse(props.chatItem.msgContent);
    console.log(123,data)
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
    if(userInfo.value.id === inviteUser.userId){
      return getI18nPath('iJoin');
    }
    // 如果是其他用户自己加入的，显示"xxx加入了群聊"
    const userNick = beInviteUser[0]?.userGroupNick || inviteUser?.userGroupNick || '用户';
    return `"${userNick}"${getI18nPath('joinGroup')}`;
  }

  // 如果当前用户是邀请者
  if(userInfo.value.id === inviteUser?.userId){
    return `${getI18nPath('youInvite')}"${beInviteUser.map(item=>item.userGroupNick).join('、')}"${getI18nPath('joinGroup')}`
  }
  
  // 如果没有邀请者信息
  if(!inviteUser||!inviteUser.userGroupNick){
    return `"${beInviteUser.map(item=>item.userGroupNick).join('、')}" ${getI18nPath('joinGroup')}`
  }
  
  // 正常情况：xxx邀请xxx加入群聊
  return `"${inviteUser.userGroupNick}"${getI18nPath('invite')}"${beInviteUser.map(item=>item.userGroupNick).join('、')}"${getI18nPath('joinGroup')}`
}//群聊确认通过的相关代码

function getGroupTransferMsg(){
  const data = JSON.parse(props.chatItem.msgContent);
  return getI18nPath('becameGroupOwner', { user: data?.userNick })
}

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

const emit = defineEmits(["addFriend"])
const addFriend = () => {
  emit("addFriend")
}
</script>

<style scoped lang="less">
 .system-message {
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
</style>
