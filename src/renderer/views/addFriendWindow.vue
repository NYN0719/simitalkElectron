<template>
  <div class="setup-window">
    <div class="toolbar">
      <div class="window-title">{{ getI18nPath("friendBoxtittle") }}</div>
    </div>
    <div class="main-content">
      <div class="content-area">
        <!-- 窗口模式：页内展示添加好友内容（逻辑保持不变） -->
        <div class="friendBox">
          <div class="searInput">
            <el-input
              v-model="keyWord"
              class="addFriend-search"
              :placeholder="getI18nPath('searchTips')"
              prefix-icon="Search"
              clearable
              @clear="fnkeyWordChange"
              @keyup.enter="fnkeyWordChange"
            />
            <el-button type="primary" @click="fnkeyWordChange">
              {{ getI18nPath("search") }}
            </el-button>
          </div>

          <div
            class="add-friend-list"
            v-if="addFriendSearchResultList?.length > 0"
          >
            <div
              v-for="item in addFriendSearchResultList"
              :key="item.userId"
              class="user-info"
            >
              <div class="user-info-top">
                <el-image
                  class="img-head"
                  :src="item.userHeadUrl"
                  fit="cover"
                />
                <div class="id-sign-desc">
                  <p class="username">
                    <authBadge
                      :nickname="friendMarkNames[item.userId] || item.userNick"
                      type="user"
                      :user-id="item.userId"
                      :search-keyword="keyWord"
                    />
                  </p>
                  <p class="userdesc">
                    {{ getI18nPath("nickName") }}：{{ item.userNick }}
                  </p>
                  <p class="userdesc">ID：{{ item.userName }}</p>
                  
                  <p class="userdesc">
                    {{ getI18nPath("sign") }}：{{
                      item.userSign || getI18nPath("noSign")
                    }}
                  </p>
                </div>
              </div>
              <div class="line" v-if="item.isFriend == 1"></div>
              <div class="remarks" v-if="item.isFriend == 1">
                {{ getI18nPath("remark") }}
                <div class="remarks-text">
                  {{ friendMarkNames[item.userId] || getI18nPath("noRemark") }}
                </div>
              </div>
              <div class="line" v-if="item.isFriend == 1"></div>
              <div class="remarks" v-if="item.isFriend == 1">
                {{ getI18nPath("label") }}
                <div
                  class="remarks-text"
                  :title="
                    item.labels && item.labels.length > 0
                      ? item.labels.map((label) => label.labelName).join(', ')
                      : getI18nPath('noLabel')
                  "
                >
                  {{
                    item.labels && item.labels.length > 0
                      ? item.labels.map((label) => label.labelName).join(", ")
                      : getI18nPath("noLabel")
                  }}
                </div>
              </div>
              <div class="line" v-if="item.isFriend == 1"></div>

              <!-- 个人中心入口 -->
              <div
                class="personal-center-entry"
                @click="openPersonManagement(item)"
                :style="{marginTop:item.isFriend==1?'20px':'0'}"
              >
                <p class="entry-title">{{ getI18nPath("personalCenter") }}</p>
                <div class="personal-center-preview">
                  <div
                    v-for="img in previewImagesMap"
                    :key="img.thumbnailImages"
                    class="personal-center-preview__item"
                  >
                    <img
                      :src="img"
                      :alt="img.description || ''"
                    />
                  </div>
                </div>
                <img
                  src="../assets/images/icon_arrow.png"
                  alt=""
                  class="icon-arrow"
                />
              </div>
              <div class="personal-center-entry recent-active" v-if="lastActiveCommunityList?.length>0">
                <p class="entry-title">{{ getI18nPath("recentlyActive") }}</p>
                <div class="active-community-list" :style="{ gridTemplateColumns: activeCommunityColumns }">
                  <el-tooltip
                    v-for="item in lastActiveCommunityList"
                    :key="item.communityId"
                    effect="light"
                    placement="top-start"
                    :content="item.communityName"
                    :show-after="200"
                    popper-class="recent-active-tooltip"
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
                      :style="{ width: lastActiveCommunityList.length === 1 ? 'auto' : '100%' }"
                      @click="goToCommunity(item.communityId)"
                    >
                      <span class="name">{{ item.communityName }}</span>
                    </button>
                  </el-tooltip>
                </div>
              </div>

              <!-- 已是好友时显示操作列表 -->
              <ul
                class="friend-operating-list"
                v-if="item.isFriend == 1"
                :class="{ 'is-me': userInfo.id === item.userId }"
              >
                <li @click="goSendMsg(item)" v-if="userInfo.id !== item.userId">
                  <img
                    src="../assets/images/xiaoxi.png"
                    alt=""
                    class="icon-operating"
                  />
                  <p>{{ getI18nPath("sendMsg") }}</p>
                </li>
                <li
                  @click="startVoiceCall(item)"
                  v-if="userInfo.id !== item.userId"
                >
                  <img
                    src="../assets/images/dianhua.png"
                    alt=""
                    class="icon-operating"
                  />
                  <p>{{ getI18nPath("startVoiceCall") }}</p>
                </li>
              </ul>

              <el-button
                v-if="item.isFriend == 0 && userInfo.id !== item.userId"
                round
                class="notification-btn"
                @click="openAddFriendDialog(item)"
              >
                {{ getI18nPath("addFriend") }}
              </el-button>
            </div>
          </div>
          <div v-else>
            <el-empty :description="getI18nPath('noUser')" />
          </div>

          <!-- 发送验证信息弹窗（保持原逻辑） -->
          <el-dialog
            v-if="sendAddFriendDialogTableVisible"
            v-model="sendAddFriendDialogTableVisible"
            :title="getI18nPath('sendAddFriedn')"
            append-to-body
            align-center
            style="width: 60%; border-radius: 10px"
          >
            <el-space direction="vertical" alignment="start">
              <el-input
                v-model="greetWord"
                :placeholder="getI18nPath('sendGreet')"
                maxlength="32"
              >
                <template #prepend>{{ getI18nPath("greeting") }}</template>
              </el-input>
              <el-input
                v-model="notesWord"
                :placeholder="getI18nPath('setFriendNotes')"
                maxlength="15"
              >
                <template #prepend>{{ getI18nPath("friendNotes") }}</template>
              </el-input>
            </el-space>
            <template #footer>
              <div class="dialog-footer">
                <el-button @click="sendAddFriendDialogTableVisible = false">
                  {{ getI18nPath("cancel") }}
                </el-button>
                <el-button type="primary" @click="addFriendSend">
                  {{ getI18nPath("send") }}
                </el-button>
              </div>
            </template>
          </el-dialog>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { useAsyncData } from "@/api";
import { getState } from "@/store";
import { useChatStore } from "@/store/pinia";
import { ElMessage } from "element-plus";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import useNowSession from "@/hook/useNowSeesion";
import useI18nPath from "@/hook/useI18n";
import authBadge from "@/components/authBadge.vue";
import { getFriendList } from "@/common/utils/init";
import { createMessage } from "@/common/plugins/globalMessage";
import { useOnline } from "@/store/store";

const chatStore = useChatStore();
const { getNowSessionItem } = useNowSession();
const { getI18nPath, code2Translate } = useI18nPath(
  "message.renderer.components.addFriend",
);
const ipcRenderer = window.electron?.ipcRenderer;
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline;

// 获取用户个人信息
const userInfo = ref({});
async function getUserInfo() {
  const global = await getState();
  userInfo.value = Object.assign({}, global.userInfo);
}
getUserInfo();

// 搜索与列表
const keyWord = ref("");
const addFriendSearchResultList = ref([]);
const friendMarkNames = ref({}); // 存储好友备注
const previewImagesMap = ref([]); // 存储个人中心预览图
const lastActiveCommunityList = ref([]); // 最近活跃社区
const activeCommunityColumns = computed(() => {
  const len = lastActiveCommunityList.value?.length || 0;
  if (len <= 1) return "max-content";
  const cols = Math.min(Math.max(len, 1), 3);
  return `repeat(${cols}, minmax(0, 1fr))`;
});

const goToCommunity = async (communityId) => {
  await ipcRenderer.invoke('open-community-window', {
        communityHomeId: communityId,
      });
}
// 获取好友备注
const getFriendMarkName = async (userId) => {
  try {
    if (ipcRenderer) {
      const markName = await ipcRenderer.invoke("getFriendMarkName", userId);
      friendMarkNames.value[userId] = markName;
      return markName;
    }
    return "";
  } catch (error) {
    console.error("获取好友备注失败:", error);
    return "";
  }
};

const fnkeyWordChange = async () => {
  addFriendSearchResultList.value = [];
  const reData = {
    myUserId: userInfo.value.id,
    searchContent: keyWord.value,
  };
  const userInfoByUserNameOrUserAccountObj = await useAsyncData(
    "userInfoByUserNameOrUserAccount",
    reData,
  );
 
  // 确保 list 是数组，如果不是则设为空数组
  const list = userInfoByUserNameOrUserAccountObj?.content?.list;
  addFriendSearchResultList.value = Array.isArray(list) ? list : [];

  // 为已添加的好友获取备注
  if (Array.isArray(addFriendSearchResultList.value)) {
    for (const item of addFriendSearchResultList.value) {
       await loadPreviewImages(item.userId);
      if (item.isFriend == 1) {
        await getFriendMarkName(item.userId);
        
      }
    }
  }
};

// 发送验证信息相关状态
const sendAddFriendDialogTableVisible = ref(false);
const greetWord = ref("");
const notesWord = ref("");
const friendUserId = ref(-99);
const source = ref("");

// 打开发送验证弹窗
const openAddFriendDialog = async (item) => {
  if (userInfo.value.id == item.userId) {
    return ElMessage.error(getI18nPath("addMyselfFriend"));
  }
  sendAddFriendDialogTableVisible.value = true;
  friendUserId.value = item.userId;
  source.value = item.source;
  greetWord.value = "";
  notesWord.value = "";
};

// 去聊天
const goSendMsg = async (item) => {
  const thirdID = item.userId;
  const data = await getNowSessionItem(thirdID);
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 0,
    sessionPic: item.userHeadUrl,
    sessionName: item.userNick,
    sessionContent: "",
    sessionTime: data.length > 0 ? data[0].sessionTime : new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };
  // 写入/更新会话
  ipcRenderer?.send("insertOrReplaceSessionToTable", sessionItem);
  // 双通道通知主窗口跳转，并聚焦主窗口
  ipcRenderer?.send("open-chat-session", { thirdID, sessionItem });
  ipcRenderer?.send("navigate-to-session", {
    id: thirdID,
    type: "private",
    name: item.userNick,
  });
  ipcRenderer?.send("focus-main-window");
  // 关闭当前“添加好友”子窗口
  window.close();
};

// 发送好友请求
const addFriendSend = async () => {
  if (friendUserId.value == -99) {
    sendAddFriendDialogTableVisible.value = false;
    return false;
  }
  const reData = {
    userId: userInfo.value.id,
    friendUserId: friendUserId.value,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
    requestSource: source.value,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    sendMessage({
      messageType: 21,
      targetID: friendUserId.value,
      chartType: 0,
    });
    ElMessage.success(getI18nPath("sendSuccess"));
    // 保持窗口模式：发送完成不强制关闭窗口
    sendAddFriendDialogTableVisible.value = false;
    if (userAddFriendObj.content.friendAutoProcessStrategy === 1) {
      addFriendSearchResultList.value.find(
        (item) => item.userId === friendUserId.value,
      ).isFriend = 1;
      getFriendList();
      // await loadPreviewImages(friendUserId.value);
      // friendMarkNames.value[friendUserId.value] = notesWord.value;
      // getFriendMarkName(friendUserId.value);
    }
  } else if (userAddFriendObj.resultCode === "ER624") {
    ElMessage.error(getI18nPath("notAcceptFriendReq"));
  } else {
    createMessage(
      code2Translate(
        userAddFriendObj.resultCode,
        userAddFriendObj.resultDesc,
        userAddFriendObj.content.data,
      ),
    );
  }
};

// 语音通话
const startVoiceCall = (item) => {
  if (!online.value) {
    return createMessage(getI18nPath("netWorkTip"));
  }
  ipcRenderer?.send("voice-call-start", {
    thirdID: item.userId,
  });
};

// 获取个人中心预览图（缓存，防止重复请求）
const loadPreviewImages = async (userId) => {
  if (!userId) return;

  try {
    const [previewRes, communityRes] = await Promise.all([
      useAsyncData("listOfPreviewImagesInUserCenter", { userId, size: 3 }),
      useAsyncData("lastActiveCommunity", { userId, size: 3 }),
    ]);

    if (previewRes?.resultCode == "200") {
      const rawList = previewRes.content?.data || [];
      const flatImages = rawList.flatMap((item) => item?.reduceImages || []);
      previewImagesMap.value = flatImages.slice(0, 3).map((img) => (typeof img === "string" ? img.replace(/^\[/, "") : img));
    }
    if (communityRes?.resultCode == "200") {
      lastActiveCommunityList.value = communityRes.content?.data || [];
    }
  } catch (error) {
    console.error("loadPreviewImages failed", error);
    previewImagesMap.value = [];
    lastActiveCommunityList.value = [];
  }
};

// 打开个人中心
const openPersonManagement = async (item) => {
  try {
    const result = await ipcRenderer.invoke("open-community-window", {
      openPersonalCenter: true,
      userId: item.userId,
    });
  } catch (error) {
    console.error("打开个人中心失败:", error);
  }
};
</script>

<style scoped lang="less">
.setup-window {
  width: 100vw;
  height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;

  .toolbar {
    width: 100%;
    height: 40px;
    padding-left: 80px;
    display: flex;
    align-items: center;
    -webkit-app-region: drag;
    background: #f5f5f5;
    justify-content: flex-start;
    z-index: 10;
    position: relative;
    border-bottom: 1px solid #dcdfe6;

    .window-title {
      -webkit-app-region: no-drag;
      position: absolute;
      left: 42%;
      transform: translateX(-50%);
      font-size: 14px;
      font-weight: 600;
      color: #000;
    }

    &::after {
      content: "";
      position: absolute;
      top: 0;
      left: 100%;
      width: calc(100vw - 170px);
      height: 100%;
      background: transparent;
      -webkit-app-region: drag;
      pointer-events: auto;
    }
  }

  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;

    .content-area {
      flex: 1;
      background: #f5f5f5;
      overflow-y: auto;
      -webkit-app-region: no-drag;
      padding: 16px;

      .friendBox {
        .addFriend-search {
          margin-bottom: 16px;
          margin-right: 10px;
        }
        .add-friend-list {
          width: 100%;
          //   max-height: 360px;
          overflow-y: auto;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background-color: #fff;
          border-radius: 6px;
          padding: 10px 0;
          .user-info {
            width: 90%;
            padding: 10px 0px;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .user-info-top {
            display: flex;
            flex-direction: row;
            align-items: flex-start;
            justify-content: flex-start;
            margin-bottom: 25px;
            width: 100%;
            margin-top: -15px;
          }
          .id-sign-desc {
            flex: 1;
            min-width: 0; // 允许内容在父级内收缩，避免溢出
            display: flex;
            flex-direction: column;
            gap: 5px;
            margin-top: 15px;
            overflow: hidden;
            :deep(.auth-container) {
              max-width: 90%;
              min-width: 0;
            }
          }
          .userdesc {
            font-size: 12px;
            color: #7f7f7f;
            word-break: break-all;
            overflow-wrap: break-word;
            white-space: pre-wrap;
            line-height: 1.2;
          }
          .line {
            width: 100%;
            height: 1px;
            background-color: #ebebeb;
          }
          .remarks {
            margin-top: 20px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            width: 100%;
            font-family: PingFang SC;
            font-weight: 400;
            font-size: 16px;
            color: #7f7f7f;
          }
          .remarks-text {
            margin-left: 30px;
            font-family: PingFang SC;
            font-weight: 400;
            font-size: 16px;
            color: #1a1a1a;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            max-width: 200px;
          }

          // 个人中心入口样式
          .personal-center-entry {
            // margin-top: 20px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            cursor: pointer;
            padding: 0;
            padding-bottom: 20px;
            border-bottom: 1px solid #ebebeb;
            display: flex;
            &:hover {
              opacity: 0.8;
            }
            .id-sign-desc{ 
                display: flex;
                flex-direction: column;
                gap: 5px;
                margin-top: 15px;
                width: 60%;
            }
            .entry-title {
              font-family: PingFang SC;
              font-weight: 400;
              font-size: 16px;
              color: #7f7f7f;
              // margin: 0;
              flex-shrink: 0;
            }

            .personal-center-preview {
              display: grid;
              grid-auto-flow: column;
              grid-auto-columns: 36px;
              gap: 8px;
              flex: 1;
              align-items: center;
              min-height: 36px;
              padding: 0 12px;
              box-sizing: border-box;
            }

            .user-sign-clamp{
                display: -webkit-box;
                -webkit-box-orient: vertical;
                -webkit-line-clamp: 2;
                line-clamp: 2;
                line-height: 1.6;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            :global(.user-sign-tooltip) {
                max-width: 300px;
            }

            :global(.user-sign-tooltip .el-tooltip__popper) {
                max-width: 300px;
            }
            .line{
              width: 100%;
              height: 1px;
              background-color: #EBEBEB;;
            }
            .remarks{
              margin-top: 20px;
              margin-bottom: 20px;

            }
            .personal-center-preview__item {
              width: 36px;
              height: 36px;
              border-radius: 6px;
              overflow: hidden;
              background: #e2e2e2;
              display: flex;
              align-items: center;
              justify-content: center;
            }

            .personal-center-preview__item img {
              width: 100%;
              height: 100%;
              object-fit: cover;
              display: block;
            }

            .icon-arrow {
              width: 18px;
              height: 18px;
            }
          }

          .recent-active {
            align-items: flex-start;
            display: flex;
            align-items: center;
            justify-content: center;
            .entry-title {
              margin-top: 2px;
              margin-right: 10px;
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
              color: #1a1a1a;
              font-size: 12px;
              min-height: 32px;
              line-height: 1.3;
              overflow: hidden;
              white-space: nowrap;
              text-overflow: ellipsis;
              box-sizing: border-box;

              &:hover {
                background: #eef3ff;
                border-color: #d2defe;
              }

              .name {
                flex: 1;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
              }
            }
          }

          :deep(.recent-active-tooltip) {
            z-index: 2147483647 !important;
            max-width: 320px;
            white-space: normal;
            word-break: break-word;
            line-height: 1.5;
            padding: 10px 12px;
          }

          .img-head {
            width: 60px;
            height: 60px;
            border-radius: 6px;
            margin-right: 10px;
            flex: 0 0 auto;
            margin-top: 18px;
          }
          :deep(.notification-btn) {
            background: #f2f2f2;
            border-radius: 6px;
            border: none;
            padding: 20px;
            margin-top: 15px;
          }

          // 好友操作列表样式
          .friend-operating-list {
            // width: 100%;
            display: flex;
            align-items: center;
            padding-bottom: 20px;
            padding-top: 10px;
            justify-content: space-between;

            &.is-me {
              padding-bottom: 10px;

              li .icon-operating {
                width: 24px;
                height: 24px;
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
                width: 22px;
                height: 22px;
                margin-bottom: 7px;
              }

              p {
                font-size: calc(var(--global-font-size) * 0.725);
                color: #5b6b92;
              }
            }
          }
        }
        .searInput {
          display: flex;

          :deep(.el-input__inner) {
            padding: 18px 0px;
          }
          :deep(.el-button) {
            padding: 18px 15px;
          }
          :deep(.el-button--primary) {
            background-color: #5388f4;
            border-color: #5388f4;
          }
        }
      }
    }
  }
}
</style>
