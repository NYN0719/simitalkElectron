<script setup>
import { computed } from "vue";
import { Search } from "@element-plus/icons-vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import GroupUserList from "@/components/groupUserList.vue";

const props = defineProps({
  visible: { type: Boolean, default: false },
  groupDetails: { type: Boolean, default: false },
  showGroupUserListDialog: { type: Boolean, default: false },
  searchGroupName: { type: String, default: "" },
  groupNameInputRef: { type: Object, default: null },
  currentUserId: { type: [String, Number], default: null },
  nowSession: { type: Object, default: () => ({}) },
  nowGroup: { type: Object, default: () => ({}) },
  moredrawerObj: { type: Object, default: () => ({}) },
  filteredList: { type: Array, default: () => [] },
  visibleMembers: { type: Array, default: () => [] },
  typeShow: { type: Boolean, default: false },
  visibleCount: { type: Number, default: 0 },
  showMoreLoading: { type: Boolean, default: false },
  communityDisplayName: { type: String, default: "" },
  isCommunityPending: { type: Boolean, default: false },
  communityButtonText: { type: String, default: "" },
  communityActionLoading: { type: Boolean, default: false },
  hasCommunityBound: { type: Boolean, default: false },
  groupQrCodeVisible: { type: Boolean, default: false },
  groupNameCardVisible: { type: Boolean, default: false },
  groupManagementVisible: { type: Boolean, default: false },
  newGroupName: { type: String, default: "" },
  inputMarkName: { type: Boolean, default: false },
  noDrawerTransition: { type: Boolean, default: false },
  getI18nPath: { type: Function, required: true },
});

const emit = defineEmits([
  "update:visible",
  "update:searchGroupName",
  "update:newGroupName",
  "before-close",
  "community-button-click",
  "delete-group",
  "show-group-user-list",
  "handle-user-head-click",
  "show-session-card",
  "add-friend-click",
  "increase-visible",
  "toggle-mark-name-input",
  "handle-blur",
  "handle-input",
  "handle-enter",
  "announcement-click",
  "show-group-qr-code",
  "show-group-name-card",
  "show-group-management",
  "report-click",
  "open-history",
  "change-group-user-setting",
  "delete-session",
  "exit-chat",
  "clear-msg",
  "handle-overlay-click",
  "close-group-user-list",
  "back-to-more-drawer",
]);

const visibleProxy = computed({
  get: () => props.visible,
  set: (val) => emit("update:visible", val),
});

const searchGroupNameProxy = computed({
  get: () => props.searchGroupName,
  set: (val) => emit("update:searchGroupName", val),
});

const newGroupNameProxy = computed({
  get: () => props.newGroupName,
  set: (val) => emit("update:newGroupName", val),
});

const handleBeforeClose = () => emit("before-close");
</script>

<template>
  <el-drawer
    v-model="visibleProxy"
    size="300px"
    :show-close="false"
    :with-header="false"
    :before-close="handleBeforeClose"
    :destroy-on-close="false"
    :duration="0"
    :class="{ 'no-transition': noDrawerTransition }"
    :modal-class="noDrawerTransition ? 'no-transition' : ''"
    append-to="#main-chat-contain"
  >
    <div class="moredrawer" v-if="!groupDetails">
      <template v-if="!showGroupUserListDialog">
        <div class="moredrawer-input">
          <el-input
            class="moredrawer-top-search"
            v-model="searchGroupNameProxy"
            :placeholder="getI18nPath('searchGroupUser')"
            :prefix-icon="Search"
            v-if="nowSession.thirdType === 1"
          />
        </div>
        <div v-custom-scroll class="moredrawer-content">
          <div class="group-info" v-if="nowSession.thirdType === 1">
            <div class="group-number">
              {{ getI18nPath("groupMember") }}
            </div>
            <div class="group-item" @click="emit('show-group-user-list')">
              {{ nowGroup?.groupCurrenPersonNum || 0 }}
              {{ getI18nPath("groupMemberNum") }}
              <img src="@/assets/images/icon_arrow.png" class="group-arrow" />
            </div>
          </div>
          <div class="moredrawer-top">
            <ul class="moredrawer-userlist">
              <template v-if="!showMoreLoading">
                <li
                  v-for="(item, index) in visibleMembers"
                  :key="item.userId || index"
                  @click.stop="emit('handle-user-head-click', { event: $event, user: item })"
                >
                  <div class="userHead">
                    <CommonAvatarImage
                      class="header"
                      :style="{
                        border: item.isDeputyGroupMaster
                          ? '3px solid #07C160'
                          : item.isGroupMaster
                            ? '3px solid #EF872B'
                            : '3px solid transparent',
                      }"
                      :url="item.userHeadUrl"
                      :name="`user-${item.userId}`"
                    />
                    <div class="notActive" v-if="item.notActive == 1">
                      {{ getI18nPath("notReg") }}
                    </div>
                  </div>
                  <authBadge
                    :nickname="item.userMarkName || item.userNick"
                    :userId="item.userId"
                    type="user"
                    :border-radius="12"
                  />
                </li>
              </template>
              <template v-else>
                <li
                  v-for="i in 14"
                  :key="`skeleton-${i}`"
                  class="skeleton-item"
                >
                  <div class="skeleton-avatar"></div>
                  <div class="skeleton-text"></div>
                </li>
              </template>
              <li
                class="add"
                v-if="nowSession.thirdType == 0"
                  @click="emit('show-session-card', { event: $event, thirdID: nowSession.thirdID })"
              >
                <CommonAvatarImage
                  class="header"
                  :url="nowSession.sessionPic"
                  :name="`user-${nowSession.thirdID}`"
                  alt=""
                />
                <authBadge
                  :nickname="nowSession.sessionName"
                  :userId="nowSession.thirdType === 0 ? nowSession.thirdID : null"
                  :groupId="nowSession.thirdType === 1 ? nowSession.thirdID : null"
                  :type="nowSession.thirdType === 0 ? 'user' : 'group'"
                  class="session-list-info-name"
                />
              </li>
              <li
                class="add"
                @click="emit('add-friend-click', { thirdType: nowSession.thirdType, opType: 0 })"
              >
                <img
                  src="@/assets/images/icon_add.png"
                  alt=""
                  style="border: 1px dashed #b3b3b3"
                />
                <span>{{ getI18nPath("add") }}</span>
              </li>
              <li
                class="add"
                @click="emit('add-friend-click', { thirdType: nowSession.thirdType, opType: 1 })"
                v-if="
                  moredrawerObj.isGroupMaster ||
                  (filteredList &&
                    filteredList.some(
                      (item) =>
                        item.isDeputyGroupMaster == 1 &&
                        item.userId == currentUserId
                    ))
                "
              >
                <img
                  src="@/assets/images/sc@2x.png"
                  alt=""
                  style="border: none; width: 37px; height: 37px"
                />
                <span>{{ getI18nPath("deletePeople") }}</span>
              </li>
              <div
                v-if="typeShow && (filteredList?.length || 0) > visibleCount"
                class="viewMore"
                @click="emit('increase-visible')"
              >
                {{ getI18nPath("seeMore") }}
                <img
                  src="@/assets/images/icon_arrow.png"
                  alt=""
                  style="width: 12px; height: 12px; transform: rotate(90deg)"
                />
              </div>
            </ul>
            <div class="moredrawer-top-box">
              <template v-if="!showMoreLoading">
                <div
                  v-if="nowSession.thirdType === 1 && moredrawerObj.isGroupMaster"
                  class="community-bind"
                >
                  <p class="top-box-title">
                    {{ getI18nPath("groupCommunity") }}
                  </p>
                  <div class="community-bind-row">
                    <p class="community-bind-name" :class="{ 'no-bind-relation': !hasCommunityBound }">
                      {{ communityDisplayName }}
                      <el-tag round v-if="isCommunityPending">{{ getI18nPath("communityPending") }}</el-tag>
                    </p>
                    <el-link
                      underline="never"
                      class="community-bind-btn"
                      :loading="communityActionLoading"
                      @click="emit('community-button-click')"
                    >
                      {{ communityButtonText }}
                    </el-link>
                  </div>
                </div>
                <div
                  v-if="nowSession.thirdType === 1"
                  class="groupNameContainer"
                >
                  <div class="top-box-title">
                    {{ getI18nPath("groupName") }}
                  </div>
                  <div style="justify-content: flex-end">
                    <div v-if="!inputMarkName" class="seesionName-container">
                      <p class="seesionName">
                        {{ nowSession.sessionName }}
                      </p>
                      <el-icon
                        size="16"
                        v-show="moredrawerObj.isGroupMaster"
                        style="cursor: pointer; color: #7f7f7f"
                        @click="emit('toggle-mark-name-input')"
                      ><Edit /></el-icon>
                    </div>
                    <input
                      v-else
                      v-model="newGroupNameProxy"
                      :placeholder="getI18nPath('inputRemark')"
                      class="remark-input"
                      style="width: 100%"
                      size="small"
                      :ref="groupNameInputRef"
                      @blur="emit('handle-blur')"
                      @input="emit('handle-input')"
                      @keyup.enter="emit('handle-enter')"
                    />
                  </div>
                </div>
              </template>
              <div
                v-if="showMoreLoading && nowSession.thirdType === 1"
                class="skeleton-box"
              >
                <div class="skeleton-title"></div>
                <div class="skeleton-content"></div>
              </div>
              <template v-if="!showMoreLoading">
                <div
                  v-if="nowSession.thirdType === 1"
                  @click="emit('announcement-click', { type: 1, item: {} })"
                >
                  <div style="overflow: hidden">
                    <p class="top-box-title">
                      {{ getI18nPath("groupAnnouncement") }}
                    </p>
                    <p
                      class="top-box-content"
                      v-if="moredrawerObj.groupNoticeLog && !moredrawerObj.groupNoticeLog.noticeContent"
                    >
                      {{ getI18nPath("ownerNotSet") }}
                    </p>
                    <p class="top-box-content" v-else-if="moredrawerObj.groupNoticeLog">
                      {{
                        moredrawerObj.groupNoticeLog.noticeContent.replace(
                          /\\n/g,
                          "\n"
                        )
                      }}
                    </p>
                  </div>
                  <img src="@/assets/images/icon_arrow.png" alt="" />
                </div>
              </template>
              <div
                v-if="showMoreLoading && nowSession.thirdType === 1"
                class="skeleton-box"
              >
                <div>
                  <div
                    class="skeleton-title"
                    style="margin-bottom: 8px"
                  ></div>
                  <div class="skeleton-content" style="width: 180px"></div>
                </div>
                <div class="skeleton-arrow"></div>
              </div>
              <div v-if="groupQrCodeVisible" @click="emit('show-group-qr-code')">
                <div>
                  <p class="top-box-title">
                    {{ getI18nPath("groupQrCode") }}
                  </p>
                </div>
                <img src="@/assets/images/icon_arrow.png" alt="" />
              </div>
              <div v-if="groupNameCardVisible" @click="emit('show-group-name-card')">
                <div>
                  <p class="top-box-title">
                    {{ getI18nPath("groupNameCard") }}
                  </p>
                </div>
                <img src="@/assets/images/icon_arrow.png" alt="" />
              </div>
              <div v-if="groupManagementVisible" @click="emit('show-group-management')">
                <div>
                  <p class="top-box-title">
                    {{ getI18nPath("groupManagement") }}
                  </p>
                </div>
                <img src="@/assets/images/icon_arrow.png" alt="" />
              </div>
              <div @click="emit('report-click')">
                <div>
                  <p class="top-box-title">{{ getI18nPath("report") }}</p>
                </div>
                <img src="@/assets/images/icon_arrow.png" alt="" />
              </div>
            </div>
            <div class="moredrawer-top-box">
              <div style="cursor: pointer" @click="emit('open-history')">
                <div>
                  <p class="top-box-title">{{ getI18nPath("searchChatHistory") }}</p>
                </div>
                <img src="@/assets/images/icon_arrow.png" alt="" />
              </div>
            </div>
            <div class="moredrawer-top-box">
              <div>
                <div>
                  <p class="top-box-title">{{ getI18nPath("pinChat") }}</p>
                </div>
                <el-switch
                  :model-value="nowSession.isTop == 1"
                  @change="emit('change-group-user-setting', 1)"
                />
              </div>
              <div>
                <div>
                  <p class="top-box-title">
                    {{ getI18nPath("msgNoRemind") }}
                  </p>
                </div>
                <el-switch
                  :model-value="nowSession.disturbSetting == 1"
                  @change="emit('change-group-user-setting', 2)"
                />
              </div>
            </div>
          </div>
          <p class="moredrawer-btn" @click="emit('delete-session')">
            {{ getI18nPath("deleteSession") }}
          </p>
          <p
            class="moredrawer-btn"
            v-if="nowSession.thirdType === 1 && !moredrawerObj.isGroupMaster"
            @click="emit('exit-chat')"
          >
            {{ getI18nPath("exitGroup") }}
          </p>
          <p class="moredrawer-btn" @click="emit('clear-msg')">
            {{ getI18nPath("cleanMsgHistory") }}
          </p>
        </div>
      </template>
      <template v-else>
        <div
          class="group-user-list-overlay"
          @click.self="emit('handle-overlay-click')"
        >
          <div class="group-user-list-panel">
            <GroupUserList
              :groupId="nowSession.thirdID"
              :visible="showGroupUserListDialog"
              @close="emit('close-group-user-list')"
              @back="emit('back-to-more-drawer', $event)"
            />
          </div>
        </div>
      </template>
    </div>
    <div class="moredrawer" v-else>
      <div class="groupNameClass">
        <div class="groupTitle">{{ getI18nPath("groupName") }}</div>
        <div class="groupNameMsg">{{ nowSession.sessionName }}</div>
      </div>
      <div class="deleteGroup">
        <p class="moredrawer-btn" @click="emit('delete-group')">
          {{ getI18nPath("deleteGroup") }}
        </p>
      </div>
    </div>
  </el-drawer>
</template>

<style scoped lang="less">
.moredrawer {
  width: 100%;
  line-height: 1.1;
  app-region: no-drag;
  .moredrawer-content {
    height: calc(100vh - 160px);
  }
  .moredrawer-input {
    padding: 20px 18px 0;
    box-sizing: border-box;
    background: #fff;
    position: sticky;
    top: 0;
    z-index: 2020;
  }
  .moredrawer-top {
    padding: 0px 10px 0px;
    box-sizing: border-box;
    position: relative;
    z-index: 2019;
    .moredrawer-userlist {
      width: 100%;
      padding-top: 15px;
      box-sizing: border-box;
      border-bottom: 1px solid #ebebeb;
      display: flex;
      align-items: center;
      flex-wrap: wrap;

      li {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        width: 25%;
        margin-bottom: 12px;
        position: relative;
        cursor: pointer;
        box-sizing: border-box;
        img {
          width: 33px;
          height: 33px;
          border-radius: 10px;
        }

        span {
          display: inline-block;
          width: 65px;
          text-align: center;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: calc(var(--global-font-size) * 0.875);
          color: #7f7f7f;
          margin-top: 8px;
          padding-bottom: 2px;
        }

        :deep(.auth-container) {
          justify-content: center;
          margin-top: 2px;
          max-width: 90%;
          min-height: 20px;
          display: flex;
          align-items: center;

          .nickname {
            font-size: 12px;
            text-align: center;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            line-height: 16px;
          }

          &.user-auth {
            padding: 0.5px 4px;
            box-sizing: border-box;
            min-height: 20px;
          }

          .user-auth-icon {
            width: 12px;
            height: 12px;
            margin-right: 2px;
            padding-bottom: 1px;
            flex-shrink: 0;
          }
        }
      }

      li:nth-child(4n) {
        margin-right: 0;
      }

      li.add {
        img {
          border-radius: 10px;
        }
        .session-list-info-name {
          font-size: 13px;
          margin-top: 5px;
          text-overflow: ellipsis;
          overflow: hidden;
          white-space: nowrap;

          :deep(.auth-container) {
            max-width: 100%;
            overflow: hidden;

            .nickname {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }
        }
      }
    }

    .moredrawer-top-box {
      width: 100%;
      padding: 10px 0;
      border-bottom: 1px solid #ebebeb;

      .top-box-title {
        font-weight: 600;
        flex-shrink: 0;
      }
      div {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 0;
        overflow: hidden;
        div {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          padding: 0;
          flex-grow: 0;
          font-size: calc(var(--global-font-size) * 0.875);
          color: #191919;
          max-width: 90%;

          .seesionName-container {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            width: 100%;
            cursor: pointer;
            transition: all 0.2s ease;
            padding: 4px 8px;
            border-radius: 4px;

            &:hover {
              background-color: rgba(0, 0, 0, 0.05);
            }
          }

          .seesionName {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-size: 14px;
            color: #7f7f7f;
            text-align: right;
            flex: 1;
            margin-right: 8px;
          }

          .top-box-content {
            width: 250px;
            font-weight: 400;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #7f7f7f;
            margin-top: 9px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }

        img {
          width: 20px;
          height: 20px;
        }
      }
      .community-bind {
        display: block;
        .top-box-title {
          font-size: calc(var(--global-font-size) * 0.875);
          color: #191919;
          margin-bottom: 10px;
        }
      }
      .community-bind-row {
        width: 100%;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        max-width: 100%;
        .community-bind-name {
          user-select: text;
          color: #409eff;
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .no-bind-relation {
          color: #7f7f7f;
        }
      }
      .community-bind-btn {
        padding: 0 8px;
        color: #409eff;
        font-size: 14px;
      }
      .groupNameContainer {
        display: block;
        .top-box-title {
          margin-bottom: 10px;
        }
        .seesionName-container {
          align-items: start;
          padding: 0;
          flex-direction: row;
          justify-content: start;
          .seesionName {
            max-width: 90%;
          }
          p {
            flex: none !important;
          }
          &:hover {
            background-color: transparent;
          }
        }
        input {
          padding: 0;
          border: none;
          font-size: 14px;
          background: rgba(0, 0, 0, 0.05);
          &:focus {
            outline: none;
          }
        }
      }

      .moredrawer-top-box:last-child {
        border-bottom: none;
      }
    }
  }

  .moredrawer-btn {
    width: 100%;
    font-size: calc(var(--global-font-size) * 0.875);
    color: #e55e58;
    text-align: center;
    line-height: 56px;
    border-top: 1px solid #ebebeb;
    cursor: pointer;
  }
  .group-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0px 18px 0px;
    margin-top: 15px;

    .group-number {
      font-family: PingFang SC;
      font-weight: 500;
      font-size: 14px;
      color: #000000;
    }
    .group-item {
      font-family: PingFang SC;
      font-weight: 400;
      font-size: 14px;
      color: #7f7f7f;
      display: flex;
      align-items: center;
      cursor: pointer;
      transition: all 0.2s ease;
      padding: 4px 8px;
      border-radius: 4px;

      &:hover {
        background-color: rgba(0, 0, 0, 0.05);
        color: #333;
      }
    }
    .group-arrow {
      width: 12px;
      height: 12px;
    }
  }
}

.viewMore {
  width: 100%;
  font-weight: 400;
  font-size: calc(var(--global-font-size) * 0.875);
  color: #7f7f7f;
  padding-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.groupNameClass {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  .groupTitle {
    flex-shrink: 0;
    margin-right: 10px;
  }
  .groupNameMsg {
    font-size: calc(var(--global-font-size) * 0.875);
    color: #7f7f7f;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

:deep(.el-drawer__body) {
  padding: 0 !important;
}

.group-user-list-overlay {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  top: 0;
  background: rgba(0, 0, 0, 0.02);
}

.group-user-list-panel {
  width: 100%;
  height: 100%;
  background: transparent;
}

.userHead {
  position: relative;
}

.header {
  object-fit: cover;
}

.notActive {
  width: 100%;
  color: #fff;
  font-size: calc(var(--global-font-size) * 0.5625);
  position: absolute;
  bottom: 0;
  text-align: center;
  left: 0;
  background: #000;
  padding: 2px 0;
  opacity: 0.7;
  border-radius: 0px 0px 10px 10px;
}

.skeleton-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 25%;
  margin-bottom: 17px;
}

.skeleton-avatar {
  width: 33px;
  height: 33px;
  border-radius: 10px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-text {
  width: 50px;
  height: 12px;
  margin-top: 8px;
  border-radius: 3px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  width: 100%;
}

.skeleton-title {
  width: 80px;
  height: 16px;
  border-radius: 3px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-content {
  width: 120px;
  height: 16px;
  border-radius: 3px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-arrow {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
