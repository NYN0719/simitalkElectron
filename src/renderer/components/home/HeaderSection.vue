<script setup>
import { computed } from "vue";
import authBadge from "@/components/authBadge.vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";

const props = defineProps({
  nowSession: { type: Object, default: () => ({}) },
  nowGroup: { type: Object, default: () => ({}) },
  groupDetail: { type: Object, default: () => ({}) },
  groupLog: { type: Array, default: () => [] },
  pinnedMessages: { type: Array, default: () => [] },
  hasRevokePermission: { type: Boolean, default: false },
  isMac: { type: Boolean, default: false },
  showInviteBanner: { type: Boolean, default: false },
  systemNoticeConfig: { type: Object, default: () => ({}) },
  formatPinnedMessageDisplay: { type: Function, default: (item) => item?.messageContent || "" },
  newInviteGroupText: { type: String, default: "" },
  allText: { type: String, default: "" },
  numberText: { type: String, default: "" },
});

const emit = defineEmits([
  "show-more",
  "open-history",
  "locate-msg",
  "remove-pinned",
  "announcement-click",
  "banner-click",
  "system-notice-click",
]);

const afterText = computed(() => {
  if (props.nowSession?.thirdType !== 1) return null;
  const groupKey = String(props.nowSession?.thirdID || "");
  const keyMatched =
    String(props.nowGroup?.groupId || props.nowGroup?.groupID || props.nowGroup?.id || "") ===
    groupKey;
  if (!keyMatched) return null;
  const count = Number(props.nowGroup?.groupCurrenPersonNum ?? props.groupDetail?.groupCurrenPersonNum ?? 0);
  return count > 0 ? `(${count})` : null;
});

const topMargin = computed(() =>
  props.groupLog?.length > 0 && props.nowSession?.thirdType === 1 ? "10px" : "0px"
);

const showNotice = computed(() => props.nowSession?.thirdType === 1 && props.groupLog?.length > 0);
const showPinnedList = computed(() => Array.isArray(props.pinnedMessages) && props.pinnedMessages.length > 1);
const showPinnedSingle = computed(() => Array.isArray(props.pinnedMessages) && props.pinnedMessages.length === 1);

const handleLocateMsg = (id) => emit("locate-msg", id);
const handleRemovePinned = (event, item) => {
  event?.stopPropagation?.();
  emit("remove-pinned", event, item);
};
const handleAnnouncementClick = (type, item) => emit("announcement-click", { type, item });
const handleShowMore = () => emit("show-more");
const handleOpenHistory = () => emit("open-history");
const handleBannerClick = () => emit("banner-click");
const handleSystemNoticeClick = () => emit("system-notice-click");
</script>

<template>
  <div class="main-box-top">
    <div
      class="disFix"
      :style="{
        marginBottom: topMargin,
      }"
    >
      <div class="main-box-top-title-system-config" v-if="nowSession.thirdID === 'system'" @click="handleSystemNoticeClick">
        <div class="infos">
          <span class="main-box-top-title-text">
            {{ nowSession.sessionName }}
            <img
              class="iconUrlSystem"
              :src="systemNoticeConfig.iconUrl"
              alt=""
            />
          </span>
          <span class="infoSystem">{{ systemNoticeConfig.info }}</span>
        </div>
      </div>
      <p class="main-box-top-title" @click="handleShowMore" v-else>
        <authBadge
          :nickname="nowSession.sessionName"
          :userId="nowSession.thirdType === 0 ? nowSession.thirdID : null"
          :groupId="nowSession.thirdType === 1 ? nowSession.thirdID : null"
          :type="nowSession.thirdType === 0 ? 'user' : 'group'"
          :afterText="afterText"
          :showAuthText="true"
        />
      </p>
      <div class="rightOprates">
        <img v-if="nowSession.thirdType != 2" class="history" src="@/assets/images/chat.png" alt="" @click="handleOpenHistory" />
        <img
          v-if="nowSession.thirdType != 2"
          src="@/assets/images/icon_more.png"
          alt=""
          class="icon_more"
          @click="handleShowMore"
          :style="{ marginTop: !isMac ? '10px' : '0px' }"
        />
      </div>
    </div>
    <div class="banner-and-messages-container">
      <div
        class="group-invite-tips"
        v-if="showInviteBanner"
        @click="handleBannerClick"
        @touchstart="handleBannerClick"
        @touchend="handleBannerClick"
        style="app-region: no-drag"
      >
        <img
          src="@/assets/images/group-invite.png"
          class="group-invite-icon"
        />
        <span>{{ newInviteGroupText }}</span>
      </div>
      <div class="topmessageAndNotice">
        <el-tooltip
          effect="tooltip_customized"
          placement="bottom"
          popper-class="sub-poper-class"
          v-if="showPinnedList"
        >
          <div class="topmessage">
            <div
              style="background: #fff"
              v-for="(item, index) in pinnedMessages"
              :key="index"
              v-show="index === pinnedMessages.length - 1"
            >
              <img src="@/assets/images/session/icon_message.png" alt="" />
              <span>{{ formatPinnedMessageDisplay(item) }}</span>
              <span class="pinnedCount">共{{ pinnedMessages.length }}条</span>
            </div>
          </div>
          <template #content>
            <div class="topmessage topmessageList">
              <div
                class="tipItem"
                v-for="(item, index) in [...pinnedMessages].reverse()"
                :key="item.messageId || index"
                @click="handleLocateMsg(item.messageId)"
              >
                <img src="@/assets/images/session/icon_message.png" alt="" />
                <span>{{ formatPinnedMessageDisplay(item) }}</span>
                <span
                  class="remove"
                  @click="(event) => handleRemovePinned(event, item)"
                  v-if="hasRevokePermission"
                >移除</span>
              </div>
            </div>
          </template>
        </el-tooltip>
        <div class="topmessage" v-else-if="showPinnedSingle">
          <div
            style="background: #fff"
            v-for="(item, index) in pinnedMessages"
            :key="index"
            @click="handleLocateMsg(item.messageId)"
          >
            <img src="@/assets/images/session/icon_message.png" alt="" />
            <span>{{ formatPinnedMessageDisplay(item) }}</span>
            <span
              class="remove"
              style="margin-left: 8px;  color: #3988ff;"
              @click="(event) => handleRemovePinned(event, item)"
              v-if="hasRevokePermission"
            >移除</span>
          </div>
        </div>
        <el-tooltip
          effect="tooltip_customized"
          placement="bottom"
          popper-class="sub-poper-class"
          v-if="showNotice"
        >
          <div class="notice">
            <div
              style="background: #fff"
              v-for="(item, index) in groupLog"
              :key="index"
              v-show="index < 1"
            >
              <img src="@/assets/images/session/icon_notice.png" alt="" />
              <span class="noticeMsg">
                {{ item.groupNotice.replace(/\\n/g, "\n") }}</span
              >
              <span class="sumNotice">
                {{ allText }} {{ groupLog.length }} {{ numberText }}
              </span>
            </div>
          </div>
          <template #content>
            <div class="notice noticeList" style="margin-bottom: 10px">
              <div
                v-for="(item, index) in groupLog"
                :key="index"
                class="tipItem"
                @click="handleAnnouncementClick(2, item)"
              >
                <img src="@/assets/images/icon@2x.png" alt="" />
                <span> {{ item.groupNotice.replace(/\\n/g, "\n") }}</span>
              </div>
            </div>
          </template>
        </el-tooltip>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.main-box-top {
  app-region: drag;
  width: 99%;
  background-color: #f3f3f3;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  justify-content: flex-start;
  position: relative;
  flex-direction: column;
  padding: 20px 0 5px 25px;
  min-height: 39px;
}

.main-box-top-title {
  line-height: 22px;
  font-weight: 500;
  font-size: calc(var(--global-font-size) * 1.125);
  color: #000;
  max-width: calc(100% - 65px);
  display: inline-block;
  cursor: pointer;

  :deep(.auth-container) {
    max-width: 100%;
    display: inline-flex;
    align-items: center;

    &.user-auth {
      max-width: calc(100% - 4px);
      margin: 0 2px;
    }

    .nickname {
      text-overflow: ellipsis;
      white-space: nowrap;
      overflow: hidden;
      flex: 1;
      min-width: 0;
    }

    .user-auth-icon {
      flex-shrink: 0;
    }
  }
}

.main-box-top-title-system-config {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  app-region: no-drag;

  .main-box-top-title-text {
    color: #5388f4;
    font-size: 16px;
  }

  .infos {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    gap: 5px;
  }

  .iconUrlSystem {
    width: 15px;
    height: 15px;
  }

  .infoSystem {
    font-size: 13px;
    color: #737373;
  }
}

.rightOprates {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;

  .history {
    cursor: pointer;
    width: 24px;
    height: 24px;
    app-region: no-drag;

    &:hover {
      background: rgba(0, 0, 0, 0.05);
    }
  }
}

.icon_more {
  width: 24px;
  height: 24px;
  margin-left: auto;
  margin-right: 30px;
  cursor: pointer;
  app-region: no-drag;
}

.disFix {
  display: flex;
  align-items: center;

  p,
  span {
    app-region: no-drag;
  }

  span {
    font-weight: 500;
    font-size: calc(var(--global-font-size) * 1.125);
    color: #1a1a1a;
  }
}

.group-invite-tips {
  display: flex;
  align-items: center;
  background-color: #fff;
  font-family: PingFang SC;
  font-weight: 400;
  font-size: 13px;
  color: #000000;
  border-radius: 8px;
  padding: 5px 15px 5px 5px;
  cursor: pointer;
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0.1);
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
  touch-action: manipulation;
}

.group-invite-icon {
  width: 24px;
  height: 24px;
  margin-right: 5px;
  margin-left: 6px;
}

.banner-and-messages-container {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-start;
  padding-right: 20px;
  width: 100%;
}

.topmessageAndNotice {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-right: 20px;
}

.notice,
.topmessage {
  border-radius: 4px;
  max-width: 300px;
  min-width: 180px;
  max-height: 300px;
  overflow-y: auto;
  app-region: no-drag;
  cursor: pointer;
  flex-grow: 1;

  :deep::-webkit-scrollbar {
    width: 8px;
  }

  div {
    display: flex;
    padding: 8px 12px;
    background: #dadada;
    align-items: center;
    font-weight: 400;
    font-size: calc(var(--global-font-size) * 0.8125);
    color: #9e9e9e;

    span {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }

    .noticeMsg {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      width: 74%;
    }

    .pinnedCount {
      margin-left: auto;
      flex-shrink: 0;
      padding-left: 8px;
      flex: none;
    }

    img {
      width: 18px;
      height: 18px;
      margin-right: 10px;
      flex-shrink: 0;
    }

    .remove {
      text-align: right;
      margin-left: 12px;
      flex-shrink: 0;
    }
  }

  .sumNotice {
    margin-left: auto;
  }

  .tipItem {
    background: #fff;
    border-radius: 4px;
    margin-top: 10px;
    cursor: pointer;
    display: flex;

    span {
      display: inline-block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .remove {
      margin-left: auto;
      color: #3988ff;
      flex-shrink: 0;
      padding-left: 8px;
    }
  }
}
</style>
