<template>
  <li
    :class="{
      act: nowSession.thirdID === item.thirdID,
      act1: item.isTop === 1,
      ctx: isContextSelected,
      dragging: isDragging,
    }"
    v-show="item.sessionPic"
    @click="handleClick"
    @contextmenu="showSessionMenu($event, item)"
    @dragstart="handleDragStart"
    @dragend="handleDragEnd"
    :data-session-id="item.thirdID"
    draggable="true"
  >
    <!-- <div class="img-head">
      <el-badge :color="(item.isCallShow && !item.isCallAll) || item.isSpecial ? '#3385ff' : '#ff0000'" is-dot :hidden="!item.disturbSetting || !item.unreadNum || item.unreadNum==0">
        <SessionAvatar :sessionItem="item" />
      </el-badge>
      <i
        :class="`session-list-info-unread ${(item.isCallShow && !item.isCallAll) || item.isSpecial ? 'special' : ''}`"
        v-if="item.unreadNum && item.unreadNum !== 0 && item.disturbSetting != 1"
        >{{ item.unreadNum > 99 ? "···" : item.unreadNum }}</i
      >
    </div> -->
    <div class="img-head">
      <el-badge is-dot :hidden="!item.disturbSetting || !item.unreadNum || item.unreadNum==0">
        <SessionAvatar :sessionItem="item" />
      </el-badge>
      <i
        class="session-list-info-unread"
        v-if="item.unreadNum && item.unreadNum !== 0 && item.disturbSetting != 1"
        >{{ item.unreadNum > 99 ? "···" : item.unreadNum }}</i
      >
    </div>
    <div class="session-list-box">
      <div class="session-list-info">
        <div class="session-list-info-name">
          <authBadge 
            :nickname="item.sessionName"
            :iconUrl="item.iconUrl"
            :userId="item.thirdType === 0 ? item.thirdID : null"
            :groupId="item.thirdType === 1 ? item.thirdID : null"
            :type="item.thirdType === 0 ? 'user' : 'group'"
          />
        </div>
        <span class="session-list-info-time">{{
          formatTimestamp(item.sessionTime)
        }}</span>
      </div>
      <div class="sessionMsg">
        <p class="session-list-msg">
          <span v-if="showInviteFlag" style="color: red; margin-right: 6px;">[{{getI18nPath('inviteGroup')}}]</span>
          <span style="color: red" v-if="!showInviteFlag && sessionCallIds.has(item.thirdID) && item.sessionContent">[{{ getI18nPath('atMe') }}]</span>
          <span v-if="nowSession.thirdID !== item.thirdID && item.draft && !sessionCallIds.has(item.thirdID)" style="color: red">[{{ getI18nPath('draft') }}]</span>
          <span v-if="item.disturbSetting && item.unreadNum>0">[{{item.unreadNum}}{{ getI18nPath('unreadNum') }}]</span> 
          
          <template v-if="nowSession.thirdID !== item.thirdID && item.draft && !sessionCallIds.has(item.thirdID)">
            {{ draftPreview }}
          </template>
          <template v-else>
            {{ translateSessionContent(props.allUtilsTransData,item) }}
          </template>
          
        </p>
        <div class="miandarao" v-if="item.disturbSetting == 1">
          <img src="@/assets/images/svg/mdr.svg" :alt="getI18nPath('msgRemind')" />
        </div>
      </div>
    </div>
  </li>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import SessionAvatar from '@/components/SessionAvatar.vue';
import authBadge from '@/components/authBadge.vue';
import { formatTimestamp } from '@/common/utils';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { translateSessionContent } from '@/common/utils/translate';
import { useChatStore } from '@/store/pinia';
const props = defineProps({
  item: Object,
  nowSession: Object,
  sessionCallIds: Object,
  selectSession: Function,
  showSessionMenu: Function,
  type:String,
  allUtilsTransData:Object,
  contextItem: Object,
});
const chatStore = useChatStore();
const { ipcRenderer } = window.electron;
const isDragging = ref(false);
const dragStartPos = ref({ x: 0, y: 0 });

const draftPreview = computed(() => {
  const raw = props.item?.draft?.content || '';
  if (!raw) return '';
  return raw
    .replace(/<img[^>]*>/gi, `[${getI18nPath('image')}]`)
    .replace(/<br\s*\/?>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
});

const seenKey = computed(() => `invite_seen_${props.item?.thirdID}`);

const showInviteFlag = computed(()=>{
  // 当前/非当前都显示：有横幅 + 未被本地标记“已查看” 才显示标签
  return (
    props.item?.thirdType === 1 &&
    chatStore.isGroupInviteBannerVisible(props.item.thirdID) &&
    !localStorage.getItem(seenKey.value)
  );
});

const isContextSelected = computed(() => {
  if (!props.contextItem) return false;
  return (
    String(props.contextItem.thirdID) === String(props.item.thirdID) &&
    Number(props.contextItem.thirdType) === Number(props.item.thirdType)
  );
});


const handleClick = (e) => {
  try { localStorage.setItem(seenKey.value, '1'); } catch(_) {}
  props.selectSession(props.item, props.type);
};

const handleDragStart = (e) => {
  isDragging.value = true;
  dragStartPos.value = { x: e.clientX, y: e.clientY };
  e.dataTransfer.effectAllowed = 'move';
  // 必须设置 dataTransfer 才能触发拖拽流程
  e.dataTransfer.setData('text/plain', `${props.item.thirdID}_${props.item.thirdType}`);
};

const handleDragEnd = (e) => {
  isDragging.value = false;
  const dx = Math.abs(e.clientX - dragStartPos.value.x);
  const dy = Math.abs(e.clientY - dragStartPos.value.y);
  // 接近原位置，视为选中
  if (dx <= 30 && dy <= 30) {
    props.selectSession(props.item, props.type);
    return;
  }
  // 拖拽完成，直接打开已有独立聊天窗口
  try {
    ipcRenderer.send('open-chat-window', {
      thirdID: props.item.thirdID,
      thirdType: props.item.thirdType,
      sessionName: props.item.sessionName,
      sessionPic: props.item.sessionPic,
    });
  } catch (error) {
    console.error('拖拽打开独立窗口失败:', error);
  }
};


onMounted(() => {
  // 收到新的待确认邀请时，清除该群的“已查看”标记，使列表标签重新出现
  const onBanner = (_event, data) => {
    try {
      if (String(data?.groupId) === String(props.item?.thirdID)) {
        localStorage.removeItem(seenKey.value);
      }
    } catch(_) {}
  };
  ipcRenderer.on('group-invite-banner', onBanner);
  // 存在测试事件也一并处理
  const onSpecial = (_event, data) => {
    try {
      if (data?.objectType === 10 && String(data?.groupId) === String(props.item?.thirdID)) {
        localStorage.removeItem(seenKey.value);
      }
    } catch(_) {}
  };
  ipcRenderer.on('execute-special-event', onSpecial);
  // 解绑
  onBeforeUnmount(() => {
    ipcRenderer.removeListener('group-invite-banner', onBanner);
    ipcRenderer.removeListener('execute-special-event', onSpecial);
  });
});

</script>

<style scoped lang="less">
.sessionMsg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  .miandarao {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
    img {
      width: 100%;
      height: 100%;
    }
  }
}
li{
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
  height: 74px;
  box-sizing: border-box;
  padding: 10px 15px;
  cursor: pointer;
  &.dragging{
    opacity: 0.75;
    transform: scale(0.99);
    background-color: #f0f0f0;
  }
  .img-head {
    width: 36px;
    height: 36px;
    margin-right: 10px;
    position: relative;
    img {
      width: 100%;
      height: 100%;
      border-radius: 12px;
      object-fit: cover;
    }
    .session-list-info-unread {
      position: absolute;
      top: 0;
      right: 0;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background-color: #ff0000;
      color: #fff;
      font-size: calc(var(--global-font-size) * 0.625);
      text-align: center;
      line-height: 16px;
      transform: translate(50%, -50%);

      &.special {
        background-color: #3385ff;
      }
    }
  }
  .session-list-box {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    width: calc(100% - 49px);
    height: 36px;
    .session-list-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      .session-list-info-name {
        flex: 1;
        min-width: 0;
        margin-right: 10px;
        line-height: 20px;
        font-size: var(--global-font-size);
        color: #1a1a1a;
        font-weight: 500;
        
        // authBadge 组件样式适配
        :deep(.auth-container) {
          max-width: 100%;
          // 移除 overflow: hidden，避免截断边框
          
          .nickname {
            font-size: var(--global-font-size);
            font-weight: 500;
             white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            // 移除固定颜色，让 authBadge 组件的动态颜色生效
          }
          
          // 用户认证容器样式
          &.user-auth {
            // 确保边框完整显示
            min-width: 0;
            .user-auth-icon {
              width: 16px;
              height: 16px;
              margin-right: 3px;
              flex-shrink: 0;
            }
            
            .nickname {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }
          
          // 群组认证样式
          &.group-auth {
            .nickname {
              color: #1a1a1a; // 群组昵称保持默认颜色
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }
          
          .group-auth-badge {
            width: 16px;
            height: 16px;
            margin-left: 3px;
            flex-shrink: 0;
          }
        }
      }
      .session-list-info-time {
        width: 70px;
        flex-shrink: 0;
        font-size: calc(var(--global-font-size) * 0.6875);
        color: #737373;
        text-align: right;
      }
    }
    .session-list-msg {
      width: 90%;
      line-height: 16px;
      font-size: calc(var(--global-font-size) * 0.8125);
      color: #737373;
      text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
      white-space: nowrap; /*让文字不换行*/
      overflow: hidden; /*超出要隐藏*/
      margin-top: 3px;
    }
  }
  &:hover{background-color: #eeeeee;}
  &.act {
    background-color: #dedede!important;
    &:hover{
      background-color: #dedede;
    }
  }
  &.act1 {background-color: #eaeaea;}
  &.ctx {
    background-color: #ededed;
    &:hover {
      background-color: #ededed;
    }
  }
}
:deep(.el-badge__content--danger){
  // background-color: #ff0000 !important;
  z-index: 0;
  border: none !important;
  padding: 0 !important;
  height: 8px !important;
  width: 8px !important;
  border-radius: 50% !important;

}
:deep(.el-badge__content.special .is-dot) {
  background-color: #3385ff !important;
}
</style>