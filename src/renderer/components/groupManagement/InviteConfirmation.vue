<template>
  <div class="invite-confirmation">
    <div class="container">
       <div class="content-top">
        <div class="content-top-left">
          <div class="left-title">
            {{getI18nPath('inviteConfirm')}}
          </div>
          <div class="left-text">
            {{getI18nPath('inviteConfirmDesc')}}
          </div>
        </div>
        <div class="content-top-right">
          <el-switch v-model="value" :disabled="savingInviteConfirm" @change="handleSwitchChangeDebounced" />
        </div>
       </div>
    </div>
    <div class="invite-list" v-custom-scroll>
      <div class="left-title">
        {{getI18nPath('toBeConfirmed')}}
      </div>
      <div
        class="invite-card"
        v-for="(item, index) in groupRequestList"
        :key="`${item.invitationUserId}-${item.userId}`"
      >
        <div class="invite-info">
          {{item.invitationUserNick}} {{getI18nPath('Invited')}} <span class="blue"> {{item.userNick}}</span> 
        </div>
        <div class="user-info">
          <div class="avatar-name">
            <CommonAvatarImage 
              :url="item.userHeaderUrl" 
              :name="`user-${item.userId}`" 
              class="avatar"
            />
            <div class="name-reason">
              <authBadge 
                class="name"
                :nickname="item.userNick"
                :user-id="item.userId"
                type="user"
              />
              <div class="reason">
                {{item.invitationReason}} 
              </div>
            </div>
          </div>
          <div class="accept" v-if="item.joinGroupStatus === 5 && !item.isExpire" @click="handleAccept(item)">
            {{getI18nPath('accept')}}
          </div>
          <div class="confirmed" v-else-if="item.joinGroupStatus === 1">
            {{getI18nPath('confirmed')}}
          </div>
          <div class="invalid" v-else>
            {{getI18nPath('invalid')}}
          </div>
        </div>
        <div class="remove-tips" v-if="item.wasByRemoveGroup === 1">
          <el-icon class="warning"><Warning /></el-icon>
          {{getI18nPath('removeGroup')}}
        </div>
        <div class="line" v-if="index < groupRequestList.length - 1"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import useI18nPath from "@/hook/useI18n";
import { useAsyncData } from '@/api';
import { getUserInfo } from '@/store';
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import { MESSAGE_TYPE } from "@/constants/index";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { ElMessage } from 'element-plus';
const { ipcRenderer } = window.electron;

const { getI18nPath } = useI18nPath(__I18N_PATH__);
// 接收父组件传递的群组ID
const props = defineProps({
  groupId: {
    type: String,
    required: true
  }
});



const value = ref(false);
const savingInviteConfirm = ref(false);
// 本地缓存键（按群维度）
const getLocalKey = () => `inviteConfirm.${props.groupId || ''}`;
// 同步读取本地缓存，避免初次渲染闪烁
const initLocalInviteConfirm = () => {
  try {
    const ls = localStorage.getItem(getLocalKey());
    if (ls === 'true' || ls === 'false') {
      value.value = (ls === 'true');
    }
  } catch (_) {}
};

// 存储群邀请列表数据
const groupRequestList = ref([]);

// 轻量节流（首击触发、期间忽略）
const debounce = (fn, wait = 800, { leading = true, trailing = false } = {}) => {
  let timer = null;
  let invoked = false;
  return function(...args) {
    if (!timer) {
      if (leading && !invoked) {
        invoked = true;
        fn.apply(this, args);
      }
      timer = setTimeout(() => {
        timer = null;
        invoked = false;
        if (trailing) {
          fn.apply(this, args);
        }
      }, wait);
    }
  };
};

// 针对 el-switch 的防抖+锁包装
const handleSwitchChangeDebounced = debounce(async (newValue) => {
  if (savingInviteConfirm.value) {
    // 回退视觉状态
    value.value = !newValue;
    return;
  }
  savingInviteConfirm.value = true;
  try {
    await handleSwitchChange(newValue);
  } finally {
    savingInviteConfirm.value = false;
  }
}, 800, { leading: true, trailing: false });

// 获取群邀请列表
const getGroupRequestList = async () => {
  try {
    const user = await getUserInfo();
    

    
    const requestParams = {
      userId: user?.id,
      groupId: props.groupId,
      pageNo: 1,
      pageSize: 50
    };
    

    
    // 检查groupId是否有效
    if (!requestParams.groupId) {
      console.error('❌ groupId为空，无法获取群邀请列表');
      return;
    }
    
    // 调用groupRequestList接口获取群邀请列表
    const response = await useAsyncData('groupRequestList', requestParams);
    
    
    if (response.resultCode === '200' || response.resultCode === 200) {
      // 兼容多种返回路径，仅取数组
      const raw = Array.isArray(response?.content?.data)
        ? response.content.data
        : Array.isArray(response?.content?.list)
          ? response.content.list
          : Array.isArray(response?.data)
            ? response.data
            : [];

      // 只存储指定字段（修正字段来源：jionGroupState -> joinGroupStatus，isExpired -> isExpire）
      groupRequestList.value = raw.map(item => ({
        invitationUserNick: item?.invitationUserNick || '',
        userHeaderUrl: item?.userHeaderUrl || '',
        invitationUserId: item?.invitationUserId || '',
        userNick: item?.userNick || '',
        userId: item?.userId || '',
        joinGroupStatus: item?.jionGroupState, // 加入群状态（来自 jionGroupState）
        isExpire: item?.isExpired,             // 是否已失效（来自 isExpired）
        invitationReason: item?.invitationReason || '', // 邀请原因
        wasByRemoveGroup: item?.wasByRemoveGroup       // 是否通过移除群产生
      }));
    } else {
      console.error('获取群邀请列表失败:', response.message);
      groupRequestList.value = [];
    }
  } catch (error) {
    console.error('获取群邀请列表出错:', error);
    groupRequestList.value = [];
  }
};

// 获取群组信息，包括groupUserReport状态
const getGroupInfo = async () => {
  try {
    const userInfo = await getUserInfo();
    
    // 调用groupGroupInfo接口获取群组信息
    const response = await useAsyncData('groupGroupInfo', {
      userId: userInfo.id,
      groupId: props.groupId
    });
    
    // 打印返回数据到控制台
    
    if (response.resultCode === '200' || response.resultCode === 200) {
      // 从返回数据中获取groupUserReport状态
      const groupUserReport = response.content?.groupInfo?.groupUserReport;
      
      // 设置开关状态：true表示启用，false表示禁用
      value.value = groupUserReport === true;
      // 服务端校准后同步写入本地，保证下次打开直接使用最新值
      try { localStorage.setItem(getLocalKey(), String(value.value)); } catch(_) {}
    } else {
      console.error('获取群组信息失败:', response.message);
    }
  } catch (error) {
    console.error('获取群组信息出错:', error);
  }
};

// 处理开关变化
const handleSwitchChange = async (newValue) => {
  const prev = !newValue;
  try {
    const userInfo = await getUserInfo();
    
    // 按照后端要求传参：groupId，groupUserReport（1/0）
    const payload = {
      groupId: props.groupId,
      groupUserReport: newValue ? 1 : 0,
    };

    // 乐观写入本地，避免切换时闪烁
    try { localStorage.setItem(getLocalKey(), String(newValue)); } catch(_) {}
 
    let response;
    try {
      // 使用已在 fetchObj 中定义的键名调用接口
      response = await useAsyncData('changeGroupInviteConfirmation', payload);
    } catch (apiErr) {
      console.error('/v1/group/changeClass 调用异常:', apiErr);
      throw apiErr;
    }

    try { console.log('/v1/group/changeClass 返回数据(原样JSON):', JSON.stringify(response, null, 2)); } catch(_) {}
    if (typeof response === 'string') {
      throw new Error(response);
    }
    const code = (response && (response.resultCode ?? response.resultNewCode ?? response.code ?? response?.content?.code)) ?? null;
    const ok = String(code) === '200' || response?.success === true || response?.content?.success === true || response?.result === 'success' || response?.resultDesc === '操作成功';
    if (!ok) {
      throw new Error(response?.message || response?.resultDesc || JSON.stringify(response));
    }

    // 成功后，刷新群信息，确保设备间同步
    await getGroupInfo();
  } catch (error) {
    console.error('更新群邀请确认设置出错:', error);
    value.value = prev; // 回滚
    // 回滚本地
    try { localStorage.setItem(getLocalKey(), String(prev)); } catch(_) {}
  }
};

// 处理接受邀请
const handleAccept = async (item) => {
  try {
    // 防重复点击，点击后立即置为已确认
    if (item._accepting || item.joinGroupStatus !== 5 || item.isExpire) {
      return;
    }
    // 点击时先校验：该用户是否已经在群内
    try {
      const currentUser = await getUserInfo();
      const groupData = await useAsyncData('getGroupInfo', { userId: currentUser.id, groupId: props.groupId });
      const members = groupData?.content?.groupInfo?.userList || [];
      const alreadyIn = members.some(u => String(u.userId) === String(item.userId));
      if (alreadyIn) {
        ElMessage({ message: '用户已进群', type: 'warning' });
        // 本地更新为已确认，切换按钮展示
        item.joinGroupStatus = 1;
        return;
      }
    } catch(_) {}
    item._accepting = true;
    item.joinGroupStatus = 1;
    
    const userInfo = await getUserInfo();
    
    // 调用groupRequestHandle接口
    const response = await useAsyncData('groupRequestHandle', {
      groupId: props.groupId,
      userId: item.userId,
      joinGroupState: 1
    });
    
    if (!response) {
      console.warn('groupRequestHandle 返回为空，按成功处理以继续通知链路');
      // 按成功分支继续执行
      const user = await getUserInfo();
      try {
        const groupData = await useAsyncData('getGroupInfo', { userId: user.id, groupId: props.groupId });
        if (groupData?.resultCode === 200) {
          const { setOrUpdateGroupUserAll } = await import('@/common/utils/ipcRender/ipcRenderGroupUser');
          setOrUpdateGroupUserAll({ groupInfo: groupData.content.groupInfo, thirdID: props.groupId });
        }
      } catch (e) {}
      const time = Date.now();
      const clientId = messageIdGenerator();
      const payload = {
        sendUserId: item.invitationUserId,
        messageType: MESSAGE_TYPE.ADDGROUP,
        messageBody: {
          msgTime: time,
          joinGroupMessage: {
            beInviteUser: [
              { userId: item.userId, userGroupNick: item.userNick }
            ],
            inviteUser: {
              userId: item.invitationUserId,
              userGroupNick: item.invitationUserNick
            }
          },
          clientMessageId: clientId,
          messageId: clientId,
        },
        groupId: Number(props.groupId),
        chartType: 1,
        msgTime: time,
        objectType: 1
      };
      try { ipcRenderer && ipcRenderer.send && ipcRenderer.send("inviteUserIntoGroup", payload); } catch(_) {}
      try { window.api && window.api.inviteUserIntoGroup && window.api.inviteUserIntoGroup(payload); } catch(_) {}
      // 本地即时插入一条入群系统消息，保证立刻可见
      try {
        window.electron.ipcRenderer.send('insertChatSync', {
          messageType: MESSAGE_TYPE.ADDGROUP,
          sessionID: Number(props.groupId),
          chatType: 1,
          clientMsgID: clientId,
          serverMsgID: clientId,
          senderID: item.invitationUserId,
          msgBelong: 2,
          msgState: 2,
          msgTime: time,
          msgContent: JSON.stringify(payload.messageBody),
        });
      } catch(_) {}
      await getGroupRequestList();
      return;
    }
    const ok = response?.resultCode === '200' || response?.resultCode === 200 || response?.code === 200;
    if (ok) {

      // 先同步群成员快照，确保昵称等信息最新（与 createChatList 一致）
      const user = await getUserInfo();
      try {
        const groupData = await useAsyncData('getGroupInfo', { userId: user.id, groupId: props.groupId });
        if (groupData?.resultCode === 200) {
          const { setOrUpdateGroupUserAll } = await import('@/common/utils/ipcRender/ipcRenderGroupUser');
          setOrUpdateGroupUserAll({ groupInfo: groupData.content.groupInfo, thirdID: props.groupId });
        }
      } catch (e) {}

      // 复用正常入群的 socket 与本地通知链路
      const time = Date.now();
      const clientId2 = messageIdGenerator();
      const payload2 = {
        sendUserId: item.invitationUserId,
        messageType: MESSAGE_TYPE.ADDGROUP,
        messageBody: {
          msgTime: time,
          joinGroupMessage: {
            beInviteUser: [
              { userId: item.userId, userGroupNick: item.userNick }
            ],
            inviteUser: {
              userId: item.invitationUserId,
              userGroupNick: item.invitationUserNick
            }
          },
          clientMessageId: clientId2,
          messageId: clientId2,
        },
        groupId: Number(props.groupId),
        chartType: 1,
        msgTime: time,
        objectType: 1
      };
      try { console.log('发送入群系统通知 IPC', { inviterId: item.invitationUserId, beInviteUserId: item.userId, groupId: Number(props.groupId) }); } catch(_) {}
      try { ipcRenderer && ipcRenderer.send && ipcRenderer.send("inviteUserIntoGroup", payload2); } catch(_) {}
      try { window.api && window.api.inviteUserIntoGroup && window.api.inviteUserIntoGroup(payload2); } catch(_) {}
      // 本地即时插入一条入群系统消息，保证立刻可见
      try {
        window.electron.ipcRenderer.send('insertChatSync', {
          messageType: MESSAGE_TYPE.ADDGROUP,
          sessionID: Number(props.groupId),
          chatType: 1,
          clientMsgID: clientId2,
          serverMsgID: clientId2,
          senderID: item.invitationUserId,
          msgBelong: 2,
          msgState: 2,
          msgTime: time,
          msgContent: JSON.stringify(payload2.messageBody),
        });
      } catch(_) {}
      // 重新获取群邀请列表以更新状态
      await getGroupRequestList();
    } else {
      console.error('群邀请处理失败:', response.message);
      // 如果失败，恢复原始状态
      item.joinGroupStatus = 5;
    }
  } catch (error) {
    console.error('处理群邀请出错:', error);
  } finally {
    item._accepting = false;
  }
};

// 监听props变化
watch(() => props.groupId, (newGroupId, oldGroupId) => {
  if (newGroupId && newGroupId !== oldGroupId) {
    // 切换群时也先用本地值填充
    initLocalInviteConfirm();
    getGroupRequestList();
    // 同步拉取群组信息以更新开关状态
    getGroupInfo();
  }
}, { immediate: true });

// 组件挂载时获取当前群组设置
onMounted(() => {

  
  // 如果groupId已经存在，立即获取数据
  if (props.groupId) {
    // 先加载本地，避免初次渲染闪烁
    initLocalInviteConfirm();
    getGroupRequestList();
    // 同步拉取群组信息以更新开关状态
    getGroupInfo();
  } else {
  }
});

</script>

<style scoped lang="less">
.invite-confirmation {
  min-height: 400px;
  box-sizing: border-box;
  padding: 10px 20px;
}

::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}

.container{
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 17px;
  background-color: #F7F7F7;
  border-radius: 9px;
  border: 1px solid #C8C8C8;
}

.content-top{
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.left-title{
  font-family: PingFang SC;
  font-weight: 500;
  font-size: 14px;
  color: #000000;
}
.left-text{
  font-family: PingFang SC;
  font-weight: 500;
  font-size: 12px;
  color: #9E9E9E;
  line-height: 1.5;

  width: 68%;
  margin-top: 8px;
}

.invite-list{
  background-color: #F7F7F7;
  border-radius: 9px;
  border: 1px solid #C8C8C8;
  padding: 17px;
  margin-top: 16px;
  
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  flex-direction: column;
  max-height: 400px;
  overflow-y: auto;
}

.invite-card{
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  flex-direction: column;
  width: 100%;
}
.invite-info{
  font-family: PingFang SC;
  font-weight: 500;
  font-size: 12px;
  color: #000;
  line-height: 1.5;

  margin-top: 10px;
  margin-bottom: 5px;
}
.user-info{
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  gap: 10px;
}
.avatar-name{
  display: flex;
  align-items: center;
  gap: 5px;
}
.avatar{
  width: 40px;
  height: 40px;
  border-radius: 8px;
}
.name-reason{
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  height: 40px;
  flex: 1;
  min-width: 0;
}
.reason{
  font-family: PingFang SC;
  font-weight: 500;
  font-size: 12px;
  color: #737373;
  word-wrap: break-word;
  word-break: break-all;
  overflow-wrap: break-word;
  line-height: 1.2;
}
.name{
  font-family: PingFang SC;
  font-weight: 500;
  font-size: 14px;
  color: #000000;
  
  // authBadge 组件样式
  :deep(.auth-container) {
    display: inline-flex !important;
    width: auto !important;
    
    .nickname {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-family: PingFang SC;
      font-weight: 500;
      font-size: 14px;
    }
  }
}
 
.accept{
  background: #3D8AF5;
  border-radius: 8px;
  padding: 7px 0px;
 
  font-family: PingFang SC;
  font-weight: 400;
  font-size: 12px;
  color: #FFFFFF;
  width: 15%;
  min-width: 60px;
  display: flex;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
}
 
.confirmed, .invalid{
  background: #EAEAEA;
  border-radius: 8px;
  padding: 7px 0px;
 
  font-family: PingFang SC;
  font-weight: 400;
  font-size: 12px;
  color: #000000;
  width: 15%;
  min-width: 60px;
  display: flex;
  justify-content: center;
  flex-shrink: 0;
}
 
.blue{
  color: #008BFD;
}
.warning{
  color:#FFBF7E;
}
.remove-tips{
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 12px;

  font-family: PingFang SC;
font-weight: 400;
font-size: 12px;
color: #737373;
}
.line{
  background: #C8C8C8;
  height: 1px;
  width: 100%;
  margin-top: 10px;

}
</style>