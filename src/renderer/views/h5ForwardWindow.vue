<template>
  <div class="h5-forward-window">
    <div class="toolbar">
      <div class="toolbar-center">
        <!-- <span class="title">{{ getI18nPath("forwardTo") }}</span> -->
      </div>
    </div>
    <div class="forward-content">
      <div class="friendBox forward">
        <div class="content">
          <div class="contentFrientList" v-loading="pageLoading">
            <el-input ref="searchInputRef" v-model="searkey" :placeholder="getI18nPath('communtiySearch')" @input="updateSearch" clearable>
              <template #prefix>
                <el-icon class="search-icon">
                  <Search />
                </el-icon>
              </template>
            </el-input>
            <div class="recentForward" v-if="recentForwardUsers.length > 0">
              <div class="switch-container">
                <div class="switch-item">
                  <span class="switch-label">{{ getI18nPath('square') }}</span>
                  <el-switch v-model="chatEnabled" active-color="#3D8AF5" inactive-color="#DCDFE6" />
                </div>
                <div class="switch-item">
                  <span class="switch-label">{{ getI18nPath('center') }}</span>
                  <el-switch v-model="communityEnabled" active-color="#3D8AF5" inactive-color="#DCDFE6" />
                </div>
              </div>
              <div class="recentChat" v-if="displayMode === 'recent'">
                <div class="recentChatList"> 
                  <span class="chat-tab" :class="{ 'active': currentTab === 'recent' }" @click="currentTab = 'recent'">{{ getI18nPath('recentlyChat') }}</span>
                   <span class="chat-tab" :class="{ 'active': currentTab === 'community' }" @click="currentTab = 'community'">{{ getI18nPath('community') }}</span>
                </div>
                <!-- <div class="goChat" @click="openAddressBook">{{ getI18nPath('createChat') }}</div> -->
              </div>
              <div class="recentChat" v-else>
                <div class="recentChatList" @click="backToRecentChat"
                  style="cursor: pointer; display: flex; align-items: center; gap: 4px;">
                  <el-icon>
                    <ArrowLeft />
                  </el-icon>
                  <span>{{ getI18nPath('address') }}</span>
                </div>
              </div>
            </div>
            <div class="frientListArr" v-if="displayMode === 'recent'">
              <!-- 最近聊天标签：显示好友/群聊列表 -->
              <RecycleScroller v-if="currentTab === 'recent'" class="scroller" :items="filteredList" :item-size="64" key-field="uniqueKey"
                :buffer="200" :prerender="10" v-slot="{ item, index }">
                <div class="contentListItem" @click="toggleItemCheck(item, index)">
                  <div class="checkBox">
                    <el-checkbox v-model="item.checkBox" @change="checkChange(item, index)" @click.stop>
                      <div class="header-box">
                        <CommonAvatarImage class="header" :url="item.userHeadUrl || item.groupHeadUrl" :name="item.userHeadUrl
                          ? `user-${item.userId}`
                          : `group-${item.id}`
                          " style="width: 100%; height: 100%" />
                      </div>
                      <authBadge class="markNameClass" :nickname="item.markName || item.groupName || item.userNick"
                        :userId="item.userHeadUrl ? item.userId : null" :groupId="item.userHeadUrl ? null : item.id"
                        :type="item.userHeadUrl ? 'user' : 'group'" />
                    </el-checkbox>
                  </div>
                </div>
              </RecycleScroller>

              <!-- 社区标签：显示社区列表 -->
              <div v-else-if="currentTab === 'community'" class="community-container">
                <!-- 我创建的社区 -->
                <div v-if="filteredCreatedCommunitiesList.length > 0" class="community-section">
                  <div class="community-section-title">
                    <span>{{ getI18nPath('myCreated') }}</span>
                  </div>
                  <RecycleScroller class="scroller" :items="filteredCreatedCommunitiesList" :item-size="64" key-field="uniqueKey"
                    :buffer="200" :prerender="10" v-slot="{ item, index }">
                    <div class="contentListItem" @click="toggleItemCheck(item, index)">
                      <div class="checkBox">
                        <el-checkbox v-model="item.checkBox" @change="checkChange(item, index)" @click.stop>
                          <div class="header-box">
                            <CommonAvatarImage class="header" :url="item.groupHeadUrl" :name="`group-${item.id}`"
                              style="width: 100%; height: 100%" />
                          </div>
                          <authBadge class="markNameClass" :nickname="item.markName || item.groupName"
                            :groupId="item.id" :type="'group'" />
                        </el-checkbox>
                      </div>
                    </div>
                  </RecycleScroller>
                </div>

                <!-- 我加入的社区 -->
                <div v-if="filteredJoinedCommunitiesList.length > 0" class="community-section">
                  <div class="community-section-title">
                    <span>{{ getI18nPath('myJoined') }}</span>
                  </div>
                  <RecycleScroller class="scroller" :items="filteredJoinedCommunitiesList" :item-size="64" key-field="uniqueKey"
                    :buffer="200" :prerender="10" v-slot="{ item, index }">
                    <div class="contentListItem" @click="toggleItemCheck(item, index)">
                      <div class="checkBox">
                        <el-checkbox v-model="item.checkBox" @change="checkChange(item, index)" @click.stop>
                          <div class="header-box">
                            <CommonAvatarImage class="header" :url="item.groupHeadUrl" :name="`group-${item.id}`"
                              style="width: 100%; height: 100%" />
                          </div>
                          <authBadge class="markNameClass" :nickname="item.markName || item.groupName"
                            :groupId="item.id" :type="'group'" />
                        </el-checkbox>
                      </div>
                    </div>
                  </RecycleScroller>
                </div>

                <!-- 空状态 -->
                <div v-if="filteredCreatedCommunitiesList.length === 0 && filteredJoinedCommunitiesList.length === 0" class="empty-communities">
                  <p>{{ debouncedSearchKey ? getI18nPath('noMatch') : getI18nPath('noCommunity') }}</p>
                </div>
              </div>
            </div>

            <!-- 通讯录列表 -->
            <div class="frientListArr" v-else>
              <RecycleScroller class="scroller" :items="contactFilteredList" :item-size="64" key-field="uniqueKey"
                :buffer="200" :prerender="10" v-slot="{ item, index }">
                <div class="contentListItem" @click="toggleItemCheck(item, index)">
                  <div class="checkBox">
                    <el-checkbox v-model="item.checkBox" @change="checkChange(item, index)" @click.stop>
                      <div class="header-box">
                        <CommonAvatarImage class="header" :url="item.userHeadUrl" :name="`user-${item.userId}`"
                          style="width: 100%; height: 100%" />
                      </div>
                      <authBadge class="markNameClass" :nickname="item.markName || item.userNick" :userId="item.userId"
                        :type="'user'" />
                    </el-checkbox>
                  </div>
                </div>
              </RecycleScroller>
            </div>
          </div>
          <div class="selectFriient">
            <div class="selectTitle">{{ getI18nPath("sendUser") }} <span v-if="chatEnabled"> {{getI18nPath('square')}} </span><span v-if="communityEnabled"> {{ getI18nPath('center') }}</span></div>
            <div class="recentForwardContainer">
              <div class="recent-chose">
                <p class="recent-left">{{ getI18nPath('chat') }}</p>
                <!-- <p class="recent-right">完成</p> -->
              </div>
              <img v-if="canScrollLeftSelected" :src="recentLeft" alt="left" class="scroll-button scroll-left"
                @click="scrollLeftSelected" />
              <div class="recentForwardItem" ref="selectedListRef" @scroll="checkScrollButtonsSelected">
                <div v-for="(data, i) in getChatList()" :key="i" class="recent-user-item">
                  <div class="recent-user-avatar">
                    <CommonAvatarImage :url="data.userHeadUrl || data.groupHeadUrl"
                      :name="data.userHeadUrl ? `user-${data.userId}` : `group-${data.id}`"
                      style="width: 100%; height: 100%;object-fit: cover;" />
                    <div class="recent-user-check-icon" @click.stop="deleSelectFriend(data, i)">
                      <img :src="recentClose" alt="remove" width="18px" height="18px" />
                    </div>
                  </div>
                  <el-tooltip :content="data.markName || data.groupName || data.userNick" placement="bottom"
                    :show-after="500" :disabled="!isNameTooLong(data.markName || data.groupName || data.userNick)"
                    popper-class="recent-user-tooltip">
                    <authBadge class="recent-user-name" :nickname="data.markName || data.groupName || data.userNick"
                      :userId="data.userHeadUrl ? data.userId : null" :groupId="data.userHeadUrl ? null : data.id"
                      :type="data.userHeadUrl ? 'user' : 'group'" />
                  </el-tooltip>
                </div>
              </div>
              <img v-if="canScrollRightSelected" :src="recentRight" alt="right" class="scroll-button scroll-right"
                @click="scrollRightSelected" />
            </div>
            <div class="recentForwardContainer">
              <div class="recent-chose">
                <p class="recent-left">{{ getI18nPath('community') }}</p>
                <!-- <p class="recent-right">完成</p> -->
              </div>
              <img v-if="canScrollLeftCommunity" :src="recentLeft" alt="left" class="scroll-button scroll-left"
                @click="scrollLeftCommunity" />
              <div class="recentForwardItem" ref="communityListRef" @scroll="checkScrollButtonsCommunity">
                <div v-for="(data, i) in getCommunityList()" :key="i" class="recent-user-item">
                  <div class="recent-user-avatar">
                    <CommonAvatarImage :url="data.isCommunity ? data.headUrl : (data.userHeadUrl || data.groupHeadUrl)"
                      :name="data.userHeadUrl ? `user-${data.userId}` : `group-${data.id}`"
                      style="width: 100%; height: 100%;object-fit: cover;" />
                    <div class="recent-user-check-icon" @click.stop="deleSelectFriend(data, i)">
                      <img :src="recentClose" alt="remove" width="18px" height="18px" />
                    </div>
                  </div>
                  <el-tooltip :content="data.markName || data.groupName || data.userNick" placement="bottom"
                    :show-after="500" :disabled="!isNameTooLong(data.markName || data.groupName || data.userNick)"
                    popper-class="recent-user-tooltip">
                    <authBadge class="recent-user-name" :nickname="data.markName || data.groupName || data.userNick"
                      :userId="data.userHeadUrl ? data.userId : null" :groupId="data.userHeadUrl ? null : data.id"
                      :type="data.userHeadUrl ? 'user' : 'group'" />
                  </el-tooltip>
                </div>
              </div>
              <img v-if="canScrollRightCommunity" :src="recentRight" alt="right" class="scroll-button scroll-right"
                @click="scrollRightCommunity" />
            </div>
            <div>
              <!-- 转发消息列表 -->
              <!-- 单条转发 -->
              <div class="forward-msg-list" v-if="forwardMsgType == FORWARD_MSG_TYPE.SINGLE"
                :class="{ 'forward-msg-list-system': forwardMsgList.length == 1 && forwardMsgList[0].msgType == 71 }">
                <div class="forward-msg-item" v-for="(item, index) in forwardMsgList" :key="index">
                  <!-- 如果是转发的类型是25 取quteData数据 -->
                  <div v-if="item.msgType == 25">
                    <div class="contentClass">
                      {{ parsedData(item).text }}
                    </div>
                  </div>
                  <div v-else>
                    <div v-if="item.msgType == 0">
                      <el-tooltip class="item" v-model="tooltipvisible" effect="tooltip_customized1" trigger="click"
                        placement="right-start" v-if="String(item.msgContent ?? '').length > 20">
                        <div class="sessionMsg" @click="tooltipvisible = true">
                          <div class="sessionMsgContent">
                            {{ String(item.msgContent ?? '') }}
                          </div>
                          <div>
                            <el-icon>
                              <ArrowRight />
                            </el-icon>
                          </div>
                        </div>
                        <template #content>
                          <div class="notice">
                            {{ String(item.msgContent ?? '') }}
                          </div>
                        </template>
                      </el-tooltip>
                      <div class="sessionMsg" v-else>
                        {{ String(item.msgContent ?? '') }}
                      </div>
                    </div>
                    <div v-if="item.msgType == 1" class="contentClass image-content">
                      <img :src="`file://${item.localUrl}`" fit="cover"
                        style="width: 120px; height: 120px; object-fit: contain; cursor: pointer"
                        @click="handlePreviewImage(item)" />
                    </div>
                    <div v-if="item.msgType == 2" class="contentClass">
                      {{ getI18nPath("voiceMsg") }}
                    </div>
                    <div v-if="item.msgType == 131" class="contentClass">
                      {{ getI18nPath("voiceCallMsg") }}
                    </div>
                    <div v-if="item.msgType == 13" class="contentClass video-content" @click="handlePreviewVideo(item)"
                      style="cursor: pointer;">
                      <div v-if="getVideoImageUrl(item)" class="video-thumbnail">
                        <img :src="`file://${getVideoImageUrl(item)}`" fit="cover"
                          style="width: 120px; height: 120px; object-fit: cover; border-radius: 4px;"
                          @error="handleVideoImageError" />
                        <div class="video-play-icon">
                          <el-icon>
                            <VideoPlay />
                          </el-icon>
                        </div>
                      </div>
                      <div v-else class="video-placeholder">
                        <el-icon class="video-icon">
                          <VideoPlay />
                        </el-icon>
                        <span>{{ getI18nPath("audioMsg") }}</span>
                      </div>
                    </div>
                    <div v-if="item.msgType == 5" class="contentClass">
                      <div class="content-file" @click="handleFileClick(item)" style="cursor: pointer;">
                        <div class="img-filetype">
                          <img v-if="getFileTypeIcon(item)" :src="getFileTypeIcon(item)" alt="" />
                        </div>
                        <div class="content-file-info">
                          <p class="filename" v-if="getFileName(item)" :title="getFileName(item)">
                            {{ safeFormatString(getFileName(item), 20) }}
                          </p>
                          <p class="filesize" v-if="getFileSize(item)">
                            {{ formatBytes(Number(getFileSize(item))) }}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div v-if="item.msgType == 6" class="contentClass">
                      <div class="userInfoCard">
                        <div class="card-content">
                          <div class="card-header">
                            <CommonAvatarImage :url="getParseDataProp(item, 'userHeadUrl')"
                              :name="`user-${getParseDataProp(item, 'userId')}`" alt="card avatar" />
                          </div>
                          <div class="card-body">
                            <div class="card-title">{{ parsedData(item).userNick }}</div>
                            <div>ID:{{ parsedData(item).userName }}</div>
                          </div>
                        </div>
                        <div class="card-footer">
                          {{ getI18nPath("personalCard") }}
                        </div>
                      </div>
                    </div>
                    <div v-if="item.msgType == 70" class="contentClass">
                      <div class="out-link-preview" @click="handleOutLinkClick(item)">
                        <div class="out-link-title" v-if="parseOutLinkContent(item).description">
                          <p>{{ parseOutLinkContent(item).name }}</p>
                        </div>
                        <div class="out-link-card-content">
                          <p>{{ parseOutLinkContent(item).description || parseOutLinkContent(item).name }}</p>
                          <img :src="getOutLinkReferrerIcon(item, true, index)" alt="" class="out-link-card-logo"
                            @error="() => handleOutLinkLogoError(index)" />
                        </div>
                        <div class="out-link-source">
                          <img :src="getOutLinkReferrerIcon(item, false)" alt="" class="out-link-source-icon">
                          <p>{{ (!parseOutLinkContent(item).referrer || parseOutLinkContent(item).referrer ===
                            'Unknown')
                            ?
                            (getI18nPath('unknownReferrer') || 'Unknown') : parseOutLinkContent(item).referrer }}</p>
                        </div>
                      </div>
                    </div>
                    <div v-if="item.msgType == 69" class="contentClass">
                      <div class="forward-article-preview" @click="handleArticlePreview(item)">
                        <div class="forward-article-info">
                          <p class="forward-article-text">
                            {{ parseArticleContent(item).contentPreview || parseArticleContent(item).content }}
                          </p>
                          <img :src="getArticleImage(item)" alt="" class="forward-article-img" />
                        </div>
                        <div class="forward-article-userinfo"
                          v-if="parseArticleContent(item).userHeadUrl || parseArticleContent(item).userNick">
                          <img v-if="parseArticleContent(item).userHeadUrl" :src="parseArticleContent(item).userHeadUrl"
                            alt="" class="forward-article-userheader" />
                          <p class="forward-article-username" v-if="parseArticleContent(item).userNick">{{
                            parseArticleContent(item).userNick }}</p>
                        </div>
                      </div>
                    </div>
                    <div v-if="item.msgType == 71" class="contentClass">
                      <div class="system-forward-preview">
                        <div class="sys-forward-content">
                          <!-- 标题 -->
                          <div class="sys-forward-title" v-if="parseArticleContent(item).title">{{
                            parseArticleContent(item).title
                            }}</div>

                          <!-- 图片区域 -->
                          <div v-if="parseArticleContent(item).images && parseArticleContent(item).images.length > 0"
                            class="sys-forward-images">
                            <img :src="parseArticleContent(item).images[0]" @error="handleSysForwardImageError" />
                            <span class="image-count" v-if="parseArticleContent(item).images.length > 1">
                              <el-icon>
                                <Picture />
                              </el-icon>
                              {{ parseArticleContent(item).images.length }}
                            </span>
                          </div>

                          <!-- 视频区域 -->
                          <div v-else-if="parseArticleContent(item).video && parseArticleContent(item).videoCover"
                            class="sys-forward-videos">
                            <img :src="parseArticleContent(item).videoCover" @error="handleSysForwardImageError" />
                            <div class="mask">
                              <el-icon>
                                <VideoPlay />
                              </el-icon>
                            </div>
                          </div>

                          <!-- 正文 -->
                          <div class="sys-forward-mainBody"
                            v-if="parseArticleContent(item).mainBody && !(parseArticleContent(item).images && parseArticleContent(item).images.length > 0) && !(parseArticleContent(item).video && parseArticleContent(item).videoCover)">
                            {{ parseArticleContent(item).mainBody }}</div>
                        </div>

                        <!-- 底部品牌标识 -->
                        <div class="sys-forward-info">
                          <img :src="chatStore.systemNoticeConfig?.iconUrl" class="brand-icon"
                            v-if="chatStore.systemNoticeConfig?.iconUrl" />
                          <span class="brand-name">{{ chatStore.systemNoticeConfig?.name || 'SimiTalk' }}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <!-- 逐条转发 -->
              <div
                v-if="forwardMsgType == FORWARD_MSG_TYPE.ONE_BY_ONE || forwardMsgType == FORWARD_MSG_TYPE.MULTI_ONE_BY_ONE"
                class="forwardMessageClass">
                <div class="forward-msg-item">
                  <div class="contentClass">
                    {{ getI18nPath("forwardMsg1") }} {{ forwardMsgList.length }}
                    {{ getI18nPath("forwardMsg2") }}
                  </div>
                </div>
              </div>
              <!-- 合并转发 -->
              <div v-if="forwardMsgType == FORWARD_MSG_TYPE.MERGED" class="forwardMessageClass">
                <div class="forward-msg-item">
                  <div class="contentClass" style="margin: 0;">
                    <ChatItemForward v-if="mergedForwardMsg" :chatItem="mergedForwardMsg" :nowSession="nowSession"
                      :multiSelect="chatStore.multiSelect" @click="handlePreviewMergedForward"
                      style="cursor: pointer;" />
                  </div>
                </div>
              </div>
              <div v-if="shouldShowPreviewBtn" class="preview-btn">
                <span @click="handlePreviewClick()">
                  {{ getI18nPath('preview') }}
                </span>
              </div>
              <!-- 留言 -->
              <!-- <div class="messageInput">
                <el-input v-model="leaveMessage" :placeholder="getI18nPath('friendMsg')" style="border-radius: 32px">
                </el-input>
              </div> -->
            </div>
            <div class="dialog-footer">
              <el-button @click="cancle" :loading="loading" class="cancel-btn">{{ getI18nPath("cancel") }}</el-button>
              <el-button type="primary" @click="submit" :loading="loading" :disabled="selectList.length == 0 && communitySelectedList.length == 0 && !chatEnabled && !communityEnabled">{{
                getI18nPath("confirm") }}</el-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from "vue";
import { Close, Search, CircleClose, VideoPlay, ArrowLeft, ArrowRight, Picture } from "@element-plus/icons-vue";
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import ChatItemForward from "@/components/chatItems/chatItemForward.vue";
import { RecycleScroller } from "vue-virtual-scroller";
import { ElMessage } from "element-plus";
import { createMessage } from "@/common/plugins/globalMessage";
import { MESSAGE_TYPE, FORWARD_MSG_TYPE, PREVIEW_SOURCE, isSuccessCode } from "@/constants";
import { MessageManager } from "@/common/utils/message";
import { useAsyncData } from "@/api";
import { getState } from "@/store";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { getChatItemContent } from "@/common/utils";
import { formatString } from "@/common/utils";
const { getImageBase64 } = window.api;
import defaultOutLinkLogo from "@/assets/images/outlinkIcon/Unknown.png";
import recentForward1 from "@/assets/images/recentForward1.png";
import recentForward2 from "@/assets/images/recentForward2.png";
import recentClose from "@/assets/images/recentClose.png";
import recentLeft from "@/assets/images/recentLeft.png";
import recentRight from "@/assets/images/recentRight.png";
import "vue-virtual-scroller/dist/vue-virtual-scroller.css";
const { getI18nPath } = useI18nPath('message.renderer.components.forwardSession');
const chatStore = useChatStore();

// 从 URL 查询参数获取转发数据
const forwardMsgList = ref([]);
const forwardType = ref('single');
const preloadedFriendList = ref([]);

// forwardSession 组件的变量和方法
const loading = ref(false);
const searkey = ref("");
const tooltipvisible = ref(false);
const leaveMessage = ref("");
const friendList = ref([]);
const selectList = ref([]);
const pageLoading = ref(false);
const displayMode = ref('recent'); // 'recent' 或 'contacts'
const contactFriendList = ref([]);
const nowSession = ref(null);
const searchInputRef = ref(null);
const selectedListRef = ref(null);
const communityListRef = ref(null);
const recentForwardRef = ref(null);
const debouncedSearchKey = ref("");
const recentForwardUsers = ref([]);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);
const canScrollLeftSelected = ref(false);
const canScrollRightSelected = ref(false);
const canScrollLeftCommunity = ref(false);
const canScrollRightCommunity = ref(false);
const isRemoveMode = ref(false);
const chatEnabled = ref(true);
const communityEnabled = ref(true);
const currentTab = ref('recent');
const chatSelectedList = ref([]);
const communitySelectedList = ref([]);
// 社区选中状态映射，驱动左侧列表 checkBox 同步
const selectedCommunityMap = computed(() => {
  const map = new Map();
  communitySelectedList.value.forEach(item => {
    const key = item.id || item.communityId;
    if (key) {
      map.set(key, true);
    }
  });
  return map;
});
const logoLoadFailedMap = ref({});
const mergedForwardMsg = ref(null);
const sessionList = ref([]);

// 社区列表数据
const myCreatedCommunities = ref([]); // 我创建的社区 (type: 1)
const myJoinedCommunities = ref([]);   // 我加入的社区 (type: 2)

// 合并社区列表数据（用于显示）
const communityList = computed(() => {
  const map = selectedCommunityMap.value;
  const allCommunities = [
    ...(myCreatedCommunities.value || []),
    ...(myJoinedCommunities.value || [])
  ];
  
  // 为每个社区添加必要的属性以适配现有的选择逻辑
  return allCommunities.map(community => {
    const id = community.id || community.communityId;
    return {
      ...community,
      // 确保有唯一标识
      uniqueKey: id || `community-${Math.random()}`,
      // 映射社区属性到用户属性以复用现有逻辑
      userId: null, // 社区不是用户
      id,
      groupName: community.name || community.communityName,
      groupHeadUrl: community.headUrl || community.avatar || community.icon || community.coverImage,
      markName: community.name || community.communityName,
      userNick: null,
      checkBox: map.has(id),
      // 社区类型标识
      isCommunity: true
    };
  });
});

// 分别处理创建的和加入的社区数据
const createdCommunitiesList = computed(() => {
  const map = selectedCommunityMap.value;
  return (myCreatedCommunities.value || []).map(community => {
    const id = community.id || community.communityId;
    return {
      ...community,
      uniqueKey: id || `created-${Math.random()}`,
      userId: null,
      id,
      groupName: community.name || community.communityName,
      groupHeadUrl: community.headUrl || community.avatar || community.icon || community.coverImage,
      markName: community.name || community.communityName,
      userNick: null,
      checkBox: map.has(id),
      isCommunity: true,
      communityType: 'created' // 标识为创建的社区
    };
  });
});

const joinedCommunitiesList = computed(() => {
  const map = selectedCommunityMap.value;
  return (myJoinedCommunities.value || []).map(community => {
    const id = community.id || community.communityId;
    return {
      ...community,
      uniqueKey: id || `joined-${Math.random()}`,
      userId: null,
      id,
      groupName: community.name || community.communityName,
      groupHeadUrl: community.headUrl || community.avatar || community.icon || community.coverImage,
      markName: community.name || community.communityName,
      userNick: null,
      checkBox: map.has(id),
      isCommunity: true,
      communityType: 'joined' // 标识为加入的社区
    };
  });
});

// 过滤社区列表
const filteredCreatedCommunitiesList = computed(() => {
  const searchKeyLower = debouncedSearchKey.value.toLowerCase();
  if (!searchKeyLower) return createdCommunitiesList.value;
  
  return createdCommunitiesList.value.filter(community =>
    community.name?.toLowerCase().includes(searchKeyLower) ||
    community.communityName?.toLowerCase().includes(searchKeyLower) ||
    community.markName?.toLowerCase().includes(searchKeyLower) ||
    community.groupName?.toLowerCase().includes(searchKeyLower)
  );
});

const filteredJoinedCommunitiesList = computed(() => {
  const searchKeyLower = debouncedSearchKey.value.toLowerCase();
  if (!searchKeyLower) return joinedCommunitiesList.value;
  
  return joinedCommunitiesList.value.filter(community =>
    community.name?.toLowerCase().includes(searchKeyLower) ||
    community.communityName?.toLowerCase().includes(searchKeyLower) ||
    community.markName?.toLowerCase().includes(searchKeyLower) ||
    community.groupName?.toLowerCase().includes(searchKeyLower)
  );
});

// Props 定义 - 使用从 URL 获取的数据
const props = {
  forwardMsgList: forwardMsgList,
  forwardType: forwardType,
  preloadedFriendList: preloadedFriendList,
  sessionListData: sessionList
};

// 监听主进程发送的转发数据
const { ipcRenderer } = window.electron;

const handleForwardData = (event, data) => {
  if (data.msgList && Array.isArray(data.msgList)) {
    forwardMsgList.value = data.msgList;
  }

  if (data.type) {
    forwardType.value = data.type;
  }
};

// forwardSession 组件的所有方法

// 获取好友列表
const initFriendList = async () => {
  try {
    pageLoading.value = true;

    // 如果有预加载的好友列表，直接使用
    if (props.preloadedFriendList && props.preloadedFriendList.length > 0) {
      friendList.value = props.preloadedFriendList;
      return;
    }

    // 否则从API获取
    let groupListObj = await window.api.getGroupListOriginal() || [];
    const friendListObj = await window.api.getFriendListOriginal() || [];
    // 过滤掉群中被禁言的群
    groupListObj.forEach(e => {
      e.data = e.data.filter(item => item.userWordsState !== 1)
    })
    friendList.value = [...friendListObj, ...groupListObj];
  } finally {
    pageLoading.value = false;
  }
};

// 搜索防抖
let searchTimeout = null;
const updateSearch = (value) => {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }
  searchTimeout = setTimeout(() => {
    debouncedSearchKey.value = value;
  }, 300);
};

// 监听搜索输入变化
watch(
  searkey,
  (newValue) => {
    updateSearch(newValue);
  },
  { immediate: true }
);

// 检查是否可以滚动
const checkScrollButtons = () => {
  if (!recentForwardRef.value) return;

  const container = recentForwardRef.value;
  canScrollLeft.value = container.scrollLeft > 0;
  canScrollRight.value = container.scrollLeft < (container.scrollWidth - container.clientWidth - 1);
};

// 向左滚动
const scrollLeft = () => {
  if (!recentForwardRef.value) return;
  recentForwardRef.value.scrollBy({
    left: -200,
    behavior: 'smooth'
  });
  setTimeout(checkScrollButtons, 300);
};

// 向右滚动
const scrollRight = () => {
  if (!recentForwardRef.value) return;
  recentForwardRef.value.scrollBy({
    left: 200,
    behavior: 'smooth'
  });
  setTimeout(checkScrollButtons, 300);
};

// 检查右侧选中用户列表是否可以滚动
const checkScrollButtonsSelected = () => {
  if (!selectedListRef.value) return;

  const container = selectedListRef.value;
  canScrollLeftSelected.value = container.scrollLeft > 0;
  canScrollRightSelected.value = container.scrollLeft < (container.scrollWidth - container.clientWidth - 1);
};

// 右侧选中用户列表向左滚动
const scrollLeftSelected = () => {
  if (!selectedListRef.value) return;
  selectedListRef.value.scrollBy({
    left: -200,
    behavior: 'smooth'
  });
  setTimeout(checkScrollButtonsSelected, 300);
};

// 右侧选中用户列表向右滚动
const scrollRightSelected = () => {
  if (!selectedListRef.value) return;
  selectedListRef.value.scrollBy({
    left: 200,
    behavior: 'smooth'
  });
  setTimeout(checkScrollButtonsSelected, 300);
};

// 检查社区列表是否可以滚动
const checkScrollButtonsCommunity = () => {
  if (!communityListRef.value) return;

  const container = communityListRef.value;
  canScrollLeftCommunity.value = container.scrollLeft > 0;
  canScrollRightCommunity.value = container.scrollLeft < (container.scrollWidth - container.clientWidth - 1);
};

// 社区列表向左滚动
const scrollLeftCommunity = () => {
  if (!communityListRef.value) return;
  
  communityListRef.value.scrollTo({
    left: communityListRef.value.scrollLeft - 200,
    behavior: 'smooth'
  });
  setTimeout(checkScrollButtonsCommunity, 300);
};

// 社区列表向右滚动
const scrollRightCommunity = () => {
  if (!communityListRef.value) return;
  
  communityListRef.value.scrollTo({
    left: communityListRef.value.scrollLeft + 200,
    behavior: 'smooth'
  });
  setTimeout(checkScrollButtonsCommunity, 300);
};

// 从本地存储加载最近转发用户
const loadRecentForwardUsers = async () => {
  try {
    const stored = await window.api.getRecentForwardUsers?.();
    if (stored && Array.isArray(stored)) {
      recentForwardUsers.value = stored.slice(0, 20);
    }
  } catch (e) {
    console.warn('加载最近转发用户失败:', e);
  }
};

// 保存最近转发用户到本地存储
const saveRecentForwardUsers = async () => {
  try {
    // 将 Proxy 对象转换为纯 JSON 对象
    const plainUsers = JSON.parse(JSON.stringify(recentForwardUsers.value));
    const result = await window.api.saveRecentForwardUsers?.(plainUsers);
  } catch (e) {
    console.warn('保存最近转发用户失败:', e);
  }
};

// 添加用户到最近转发列表
const addToRecentForward = (user) => {
  const uniqueKey = user.userId ? `user-${user.userId}` : `group-${user.id}`;
  // 先移除已存在的相同用户（如果存在），避免重复
  recentForwardUsers.value = recentForwardUsers.value.filter(
    u => (u.userId ? `user-${u.userId}` : `group-${u.id}`) !== uniqueKey
  );

  // 只保存必要的字段，避免保存不可序列化的数据
  const userToSave = {
    uniqueKey,
    userId: user.userId || null,
    id: user.id || null,
    userHeadUrl: user.userHeadUrl || null,
    groupHeadUrl: user.groupHeadUrl || null,
    markName: user.markName || null,
    groupName: user.groupName || null,
    userNick: user.userNick || null,
  };

  // 添加到列表开头
  recentForwardUsers.value.unshift(userToSave);
  // 如果超过20个，移除最后一个（第21个）
  if (recentForwardUsers.value.length > 20) {
    const removed = recentForwardUsers.value.pop(); // 移除最后一个
  }
  saveRecentForwardUsers();
};

// 处理最近转发用户点击
const handleRecentUserClick = (user) => {
  if (!isRemoveMode.value) {
    toggleRecentUser(user);
  }
};

// 处理图标点击
const handleCheckIconClick = (user) => {
  if (isRemoveMode.value) {
    // 移除模式：移除用户
    removeRecentUser(user);
  } else {
    // 正常模式：切换选中状态
    toggleRecentUser(user);
  }
};

// 点击最近转发用户
const toggleRecentUser = (user) => {
  // 在好友列表中找到对应的用户（获取最新状态）
  const friends = friendList.value;
  let matchedFriend = null;

  friends.forEach((ele) => {
    const found = ele.data.find((res) => {
      if (user.userId) {
        return user.userId === res.userId;
      } else if (user.id) {
        return user.id === res.id;
      }
      return false;
    });

    if (found) {
      matchedFriend = found;
    }
  });

  // 使用找到的用户（最新状态）或原始用户数据
  const userToUse = matchedFriend || user;

  // 检查用户是否已经在选中列表中
  const isSelected = selectList.value.some(item => {
    if (user.userId) {
      return item.userId === user.userId;
    } else if (user.id) {
      return item.id === user.id;
    }
    return false;
  });

  // 根据当前选中状态来决定操作
  if (isSelected) {
    // 如果已选中，则取消选中
    selectList.value = selectList.value.filter((item) => {
      if (user.userId) {
        return item.userId !== user.userId;
      } else {
        return item.id !== item.id;
      }
      return true;
    });
  } else {
    // 如果未选中，则选中（使用最新数据或原始数据）
    selectList.value.push(userToUse);
  }

  // 强制触发响应式更新
  nextTick(() => {
    // DOM 已更新
  });
};

// 切换移除模式
const toggleRemoveMode = () => {
  isRemoveMode.value = !isRemoveMode.value;
};

// 移除单个最近转发用户
const removeRecentUser = (user) => {
  const uniqueKey = user.userId ? `user-${user.userId}` : `group-${user.id}`;
  recentForwardUsers.value = recentForwardUsers.value.filter(
    u => (u.userId ? `user-${u.userId}` : `group-${u.id}`) !== uniqueKey
  );
  saveRecentForwardUsers();

  // 如果列表为空，自动退出移除模式
  if (recentForwardUsers.value.length === 0) {
    isRemoveMode.value = false;
  }
};

// 判断最近转发用户是否被选中
const isRecentUserSelected = (user) => {
  return selectList.value.some(selected => {
    if (user.userId && selected.userId) {
      return user.userId === selected.userId;
    } else if (user.id && selected.id) {
      return user.id === selected.id;
    }
    return false;
  });
};

// 判断名称是否过长（超过4个字符显示tooltip）
const isNameTooLong = (name) => {
  if (!name) return false;
  // 中文字符算1个，英文字符算0.5个
  let length = 0;
  for (let i = 0; i < name.length; i++) {
    if (name.charCodeAt(i) > 127) {
      length += 1; // 中文字符
    } else {
      length += 0.5; // 英文字符
    }
  }
  return length > 4;
};

// 切换到通讯录模式
const openAddressBook = async () => {
  displayMode.value = 'contacts';
  // 加载通讯录数据
  const fiendListObj = await window.api.getFriendListOriginal();
  if (fiendListObj && fiendListObj.length > 0) {
    contactFriendList.value = fiendListObj;
  }
};

// 切换到社区模式
const switchToCommunity = () => {
  displayMode.value = 'community';
};

// 加载社区列表数据
const loadCommunityLists = async () => {
  try {
    // 加载我创建的社区 (type: 1)
    const createdResponse = await useAsyncData("myCommunityList", {
      type: 1,
      page: 1,
      size: 50
    });
    if (createdResponse && createdResponse.content && createdResponse.content.data && createdResponse.content.data.list) {
      myCreatedCommunities.value = createdResponse.content.data.list;
    }

    // 加载我加入的社区 (type: 2)
    const joinedResponse = await useAsyncData("myCommunityList", {
      type: 2,
      page: 1,
      size: 50
    });
    if (joinedResponse && joinedResponse.content && joinedResponse.content.data && joinedResponse.content.data.list) {
      myJoinedCommunities.value = joinedResponse.content.data.list;
    }
  } catch (error) {
    console.error('[h5ForwardWindow] 加载社区列表失败:', error);
  }
};

// 获取聊天选中列表
const getChatList = () => {
  return chatSelectedList.value;
};

// 获取社区选中列表
const getCommunityList = () => {
  return communitySelectedList.value;
};

// 返回最近聊天模式
const backToRecentChat = () => {
  displayMode.value = 'recent';
};

// 点击整行切换选中状态
function toggleItemCheck(item, index) {
  // 为社区直接更新源数据，避免计算属性重建导致状态丢失
  if (currentTab.value === 'community' && item.isCommunity) {
    const targetList = item.communityType === 'created' ? myCreatedCommunities.value : myJoinedCommunities.value;
    const idx = targetList.findIndex(c => (c.id || c.communityId) === item.id);
    if (idx !== -1) {
      const target = targetList[idx];
      const next = !target.checkBox;
      target.checkBox = next;
      checkChange(target, idx);
      return;
    }
  }
  // 其他情况按原逻辑
  item.checkBox = !item.checkBox;
  checkChange(item, index);
}

// 点击复选框
function checkChange(val, i) {
  if (val.checkBox) {
    // 根据当前标签添加到对应的列表
    if (currentTab.value === 'recent') {
      // 检查是否已存在（支持用户和群组）
      const isAlreadySelected = chatSelectedList.value.some(ele => {
        if (val.userId && ele.userId) {
          return ele.userId === val.userId;
        } else if (val.id && ele.id) {
          return ele.id === val.id;
        }
        return false;
      });
      
      if (!isAlreadySelected) {
        chatSelectedList.value.push(val);
      }
    } else if (currentTab.value === 'community') {
      const isCreated = myCreatedCommunities.value.some(c => (c.id || c.communityId) === (val.id || val.communityId));
      const sourceCommunity = (isCreated ? myCreatedCommunities.value : myJoinedCommunities.value)
        .find(c => (c.id || c.communityId) === (val.id || val.communityId)) || {};
      const mergedCommunity = {
        ...sourceCommunity,
        ...val,
        isCommunity: true,
        communityType: val.communityType || (isCreated ? 'created' : 'joined'),
        id: val.id || val.communityId,
        markName: val.name || val.markName || val.groupName || val.communityName || sourceCommunity.name || sourceCommunity.markName || sourceCommunity.groupName || sourceCommunity.communityName,
        groupName: val.name || val.groupName || sourceCommunity.groupName || val.communityName || sourceCommunity.communityName,
        headUrl: val.headUrl || sourceCommunity.headUrl,
        groupHeadUrl: val.headUrl || sourceCommunity.headUrl, // 社区的 groupHeadUrl 就是 headUrl
        checkBox: true
      };
      if (!communitySelectedList.value.some(ele => (ele.id || ele.communityId) === mergedCommunity.id)) {
        communitySelectedList.value.push(mergedCommunity);
      }
      // 保持 val 引用也拥有完整名称，防止模板取名为空
      val.markName = mergedCommunity.markName;
      val.groupName = mergedCommunity.groupName;
      val.isCommunity = true;
      val.communityType = mergedCommunity.communityType;
      val.id = mergedCommunity.id;
    }
    // 保持原有的 selectList 逻辑用于提交
    const merged = val.isCommunity || currentTab.value === 'community'
      ? {
          ...val,
          isCommunity: true,
          communityType: val.communityType || (myCreatedCommunities.value.some(c => (c.id || c.communityId) === (val.id || val.communityId)) ? 'created' : 'joined'),
          id: val.id || val.communityId,
          markName: val.name || val.markName || val.groupName || val.communityName,
          checkBox: true
        }
      : val;
    if (!selectList.value.some(ele => (ele.id || ele.communityId || ele.userId) === (merged.id || merged.communityId || merged.userId))) {
      selectList.value.push(merged);
    }
  } else {
    // 从所有列表中移除
    chatSelectedList.value = chatSelectedList.value.filter((ele) => {
      if (val.isCommunity) {
        // 社区使用 id 匹配
        return val.id !== ele.id;
      } else if (val.userId) {
        // 聊天使用 userId 匹配
        return val.userId !== ele.userId;
      } else if (val.id) {
        return val.id !== ele.id;
      }
      return true;
    });
    
    communitySelectedList.value = communitySelectedList.value.filter((ele) => {
      if (val.isCommunity) {
        // 社区使用 id 匹配
        return val.id !== ele.id;
      } else if (val.userId) {
        // 聊天使用 userId 匹配
        return val.userId !== ele.userId;
      } else if (val.id) {
        return val.id !== ele.id;
      }
      return true;
    });
    
    // 使用 filter 替代 forEach + splice，避免索引问题
    selectList.value = selectList.value.filter((ele) => {
      if (val.isCommunity) {
        // 社区使用 id 匹配
        return val.id !== ele.id;
      } else if (val.userId) {
        // 聊天使用 userId 匹配
        return val.userId !== ele.userId;
      } else if (val.id) {
        return val.id !== ele.id;
      }
      return true;
    });
  }
  nextTick(() => {
    if (selectedListRef.value) {
      selectedListRef.value.scrollTop = selectedListRef.value.scrollHeight;
    }
  });
}

// 点击删除左侧取消选中并且右边删除
function deleSelectFriend(data, i) {
  const isCommunity = data.isCommunity || (!data.userId && data.id);
  if (isCommunity) {
    const type = data.communityType || (myCreatedCommunities.value.some(c => (c.id || c.communityId) === data.id) ? 'created' : 'joined');
    const targetList = type === 'created' ? myCreatedCommunities.value : myJoinedCommunities.value;
    const idx = targetList.findIndex(c => (c.id || c.communityId) === data.id);
    if (idx !== -1) {
      targetList[idx].checkBox = false;
    }
  } else {
    // 提取 friendList 的数据
    const friends = friendList.value;
    friends.forEach((ele) => {
      const matchedFriend = ele.data.find((res) => {
        if (!data.checkBox) {
          return false;
        }
        if (data.userId) {
          return data.userId == res.userId;
        } else if (data.id) {
          return data.id == res.id;
        } else {
          return false;
        }
      });
      if (matchedFriend) {
        matchedFriend.checkBox = false; // 取消选中
      }
    });
  }
  
  // 从聊天和社区列表中移除
  chatSelectedList.value = chatSelectedList.value.filter((ele) => {
    if (data.isCommunity) {
      // 社区使用 id 匹配
      return data.id !== ele.id;
    } else if (data.userId) {
      // 聊天使用 userId 匹配
      return data.userId !== ele.userId;
    } else if (data.id) {
      return data.id !== ele.id;
    }
    return true;
  });
  
  communitySelectedList.value = communitySelectedList.value.filter((ele) => {
    if (data.isCommunity) {
      // 社区使用 id 匹配
      return data.id !== ele.id;
    } else if (data.userId) {
      // 聊天使用 userId 匹配
      return data.userId !== ele.userId;
    } else if (data.id) {
      return data.id !== ele.id;
    }
    return true;
  });
  
  // 更新 selectList，根据实际的数据ID来移除对应的项
  selectList.value = selectList.value.filter((ele) => {
    if (data.isCommunity) {
      // 社区使用 id 匹配
      return data.id !== ele.id;
    } else if (data.userId) {
      // 聊天使用 userId 匹配
      return data.userId !== ele.userId;
    } else if (data.id) {
      return data.id !== ele.id;
    }
    return true;
  });
  nextTick(() => {
    if (selectedListRef.value) {
      selectedListRef.value.scrollTop = selectedListRef.value.scrollHeight;
    }
  });
}

// 创建选中状态的映射，提高查找性能
const selectedMap = computed(() => {
  const map = new Map();
  selectList.value.forEach((selected) => {
    const key = selected.userId || selected.id;
    if (key) {
      map.set(key, true);
    }
  });
  return map;
});

// 过滤好友列表
const filteredList = computed(() => {
  const searchKeyLower = debouncedSearchKey.value.toLowerCase();
  const selectedMapValue = selectedMap.value;

  const fList = friendList.value
    .map((item) => {
      // 保留原始选中状态
      let filteredData = item.data
        .map((ele) => {
          const key = ele.userId || ele.id;
          return {
            ...ele,
            checkBox: selectedMapValue.has(key),
            // 为虚拟滚动添加唯一key
            uniqueKey: ele.userId ? `user-${ele.userId}` : `group-${ele.id}`,
          };
        })
        .filter(
          (ele) =>
            !searchKeyLower ||
            ele.markName?.toLowerCase().includes(searchKeyLower) ||
            ele.groupName?.toLowerCase().includes(searchKeyLower) ||
            ele.userNick?.toLowerCase().includes(searchKeyLower)
        );

      if (props.forwardMsgList.length == 1 && props.forwardMsgList[0].msgType == 6) {
        const userInfo = JSON.parse(props.forwardMsgList[0].msgContent);
        filteredData = filteredData.filter(ele => ele.userId != userInfo.userId);
      }

      return filteredData;
    })
    .reduce((p, c) => p.concat(c), []);

  // 优化排序逻辑
  const sessionMap = new Map();

  // 如果会话列表存在且不为空，使用会话列表排序
  if (sessionList.value && sessionList.value.length > 0) {
    sessionList.value.forEach((session, index) => {
      sessionMap.set(session.thirdID, { index, session });
    });

    const result = fList.sort((a, b) => {
      const aKey = a.userId || a.id;
      const bKey = b.userId || b.id;

      const aSession = sessionMap.get(aKey);
      const bSession = sessionMap.get(bKey);

      // 如果都在会话列表中
      if (aSession && bSession) {
        // 先按置顶排序
        if (aSession.session.isTop !== bSession.session.isTop) {
          return bSession.session.isTop - aSession.session.isTop;
        }
        // 再按时间排序
        return bSession.session.sessionTime - aSession.session.sessionTime;
      }

      // 会话列表中的项目优先
      if (aSession && !bSession) return -1;
      if (!aSession && bSession) return 1;

      // 都不在会话列表中，保持原顺序
      return 0;
    });

    return result;
  } else {
    // 如果没有会话列表，优先按最近转发排序，再按名称排序
    const result = fList.sort((a, b) => {
      const aRecentKey = a.userId ? `user-${a.userId}` : `group-${a.id}`;
      const bRecentKey = b.userId ? `user-${b.userId}` : `group-${b.id}`;
      const aRecentIndex = recentMap.get(aRecentKey);
      const bRecentIndex = recentMap.get(bRecentKey);

      const aRecentValid = aRecentIndex !== undefined;
      const bRecentValid = bRecentIndex !== undefined;
      if (aRecentValid && bRecentValid && aRecentIndex !== bRecentIndex) {
        return aRecentIndex - bRecentIndex;
      }
      if (aRecentValid && !bRecentValid) return -1;
      if (!aRecentValid && bRecentValid) return 1;

      const aName = a.markName || a.groupName || a.userNick || '';
      const bName = b.markName || b.groupName || b.userNick || '';
      return aName.localeCompare(bName);
    });
    return result;
  }
});

// 过滤通讯录列表
const contactFilteredList = computed(() => {
  const searchKeyLower = debouncedSearchKey.value.toLowerCase();
  const selectedMapValue = selectedMap.value;

  const fList = contactFriendList.value
    .map((item) => {
      // 保留原始选中状态
      let filteredData = item.data
        .map((ele) => {
          const key = ele.userId;
          return {
            ...ele,
            checkBox: selectedMapValue.has(key),
            // 为虚拟滚动添加唯一key
            uniqueKey: `user-${ele.userId}`,
          };
        })
        .filter(
          (ele) =>
            !searchKeyLower ||
            ele.markName?.toLowerCase().includes(searchKeyLower) ||
            ele.userNick?.toLowerCase().includes(searchKeyLower)
        );

      // 过滤掉名片转发时的本人
      if (props.forwardMsgList.length == 1 && props.forwardMsgList[0].msgType == 6) {
        const userInfo = JSON.parse(props.forwardMsgList[0].msgContent);
        filteredData = filteredData.filter(ele => ele.userId != userInfo.userId);
      }

      return filteredData;
    })
    .reduce((p, c) => p.concat(c), []);

  return fList;
});

// 转发消息类型
const forwardMsgType = computed(() => {
  const ft = props.forwardType;
  // props.forwardType 在本组件里是一个 ref，需要解包
  if (ft && typeof ft === 'object' && 'value' in ft) {
    return ft.value || chatStore.forwardMsgType;
  }
  return ft || chatStore.forwardMsgType;
});

// 计算属性：判断是否应该显示预览按钮
const shouldShowPreviewBtn = computed(() => {
  // 逐条转发不显示预览按钮
  if (forwardMsgType.value === FORWARD_MSG_TYPE.ONE_BY_ONE) {
    return false;
  }

  // 合并转发：直接显示预览按钮
  if (forwardMsgType.value === FORWARD_MSG_TYPE.MERGED) {
    return true;
  }

  // 单条转发：除了文本消息（msgType 0）、语音消息（msgType 2）、语音通话（msgType 131）外，其他所有类型都显示预览按钮
  return forwardMsgList.value.some(item =>
    item.msgType !== 0 && // 排除文本消息
    item.msgType !== 2 && // 排除语音消息
    item.msgType !== 25 && // 排除引用消息（引用消息会转为文本）
    item.msgType !== 131 // 排除语音通话消息
    && item.msgType !== 71
  );
});

// 关闭对话框
const cancle = async () => {
  handleClose();
  // 重置显示模式
  displayMode.value = 'recent';
};

// 提交转发
const submit = async () => {
  loading.value = true;
  try {
    // 分别处理社区转发和聊天转发
    const hasCommunitySelected = communitySelectedList.value.length > 0;
    const hasChatSelected = chatSelectedList.value.length > 0;
    const hasSwitchEnabled = chatEnabled.value || communityEnabled.value;
    
    // 1. 先处理社区转发
    let communityOk = true;
    if (hasCommunitySelected) {
      communityOk = await submitCommunityForward();
    } else if (hasSwitchEnabled) {
      // 如果没有选中社区但开启了开关，也需要处理转发
      communityOk = await submitCommunityForward();
    }

    if (communityOk === false) {
      return;
    }
    
    // 2. 再处理聊天转发（只有选中好友时才执行）
    if (hasChatSelected) {
      // 临时将 selectList 设置为只包含聊天选中项
      const originalSelectList = [...selectList.value];
      selectList.value = [...chatSelectedList.value];
      
      // 将选中的好友添加到最近转发列表
      chatSelectedList.value.forEach(user => {
        addToRecentForward(user);
      });
      
      if (forwardMsgType.value == FORWARD_MSG_TYPE.MULTI_ONE_BY_ONE) {
        submitForwardMultiOneByOne();
      } else if (forwardMsgType.value == FORWARD_MSG_TYPE.MERGED) {
        submitForwardMerged();
      } else {
        submitForwardOneByOne();
      }
      
      // 恢复原始 selectList
      selectList.value = originalSelectList;
    }
    
    // 如果都没有选中任何内容且开关都关闭，给出提示
    if (!hasCommunitySelected && !hasChatSelected && !hasSwitchEnabled) {
      return;
    }
    
  } finally {
    loading.value = false;
  }
};

// 社区转发
const submitCommunityForward = async () => {
  try {
    // 获取文章ID
    let articleId = null;
    
    // 从转发消息中查找文章消息 (msgType 69)
    const articleMsg = forwardMsgList.value.find(item => item.msgType === 69);
    if (articleMsg) {
      const parsedData = JSON.parse(articleMsg.msgContent);
      articleId = parsedData.articleId;
      
      // 如果没有直接的 articleId，尝试从 URL 中提取
      if (!articleId && parsedData.content) {
        const match = parsedData.content.match(/articledetail\/(\d+)/);
        if (match && match[1]) {
          articleId = match[1];
        }
      }
    }

    if (!articleId) {
      createMessage(getI18nPath('forwardPostFailed'));
      return false;
    }

    // 获取社区ID列表（如果选中了社区）或使用空数组（只转发到广场/个人中心）
    const communityIdList = communitySelectedList.value.map(community => community.id);
    
    // 构建请求参数
    const requestParams = {
      sourceId: articleId,
      toSquare: chatEnabled.value,    // 使用开关状态
      toPersonalCenter: communityEnabled.value  // 使用开关状态
    };
    
    // 只有选中了社区才添加 communityIdList 参数
    if (communityIdList.length > 0) {
      requestParams.communityIdList = communityIdList;
    }
    
    let result;
    try {
      result = await useAsyncData("forwardPost", requestParams);
    } catch (error) {
      const errorMessage = error?.resultDesc || getI18nPath('forwardPostFailed2');
      createMessage(errorMessage);
      return false;
    }

    // 接口本身未抛异常，但返回了错误码的情况
    if (!isSuccessCode(result?.resultCode)) {
      const code = result?.resultNewCode || result?.resultCode;
      let errorMessage = getI18nPath('forwardPostFailed');
      switch (code) {
        case "ER504":
          errorMessage = getI18nPath('noSay');
          break;
        case "ER641":
        case "ER643":
          errorMessage = getI18nPath('noPost');
          break;
        case "ER505":
          errorMessage = getI18nPath('waitTry');
          break;
        case "ER642":
          errorMessage = getI18nPath('forwardPosted');
          break;
        default:
          errorMessage = result?.resultDesc || getI18nPath('forwardPostFailed2');
      }
      createMessage(errorMessage);
      return false;
    }

    // 清空社区选中列表
    communitySelectedList.value = [];
    
    // 根据转发结果显示不同的成功消息
    let successMessage = getI18nPath('forwardSuccess');
    if (communityIdList.length === 0) {
      if (chatEnabled.value && communityEnabled.value) {
        successMessage = getI18nPath('forwardToBoth');
      } else if (chatEnabled.value) {
        successMessage = getI18nPath('forwardToSquare');
      } else if (communityEnabled.value) {
        successMessage = getI18nPath('forwardToHome');
      }
    } else {
      successMessage = getI18nPath('forwardToCommunity');
    }
    
    createMessage(successMessage);

    // 通知 H5 刷新页面数据（多通道保证送达）
    window.api?.dispatchRendererMessage?.({
      channel: 'forward-success-refresh-h5',
      broadcast: true,
      includeSender: false,
    });
    window.electron?.ipcRenderer?.send?.('forward-success-refresh-h5');
    window.thirdPartyAPI?.forwardSuccessRefresh?.();
    // 转发成功后延迟1秒关闭窗口，让用户看到成功消息
    setTimeout(() => {
      cancle();
    }, 1500);
    return true;
  } catch (error) {
    createMessage(getI18nPath("forwardToCommunityFailed"))
    return false;
  }
};

// 转发相关的核心方法
const submitForwardMultiOneByOne = async () => {
  forwardMsgList.value.forEach(item => {
    if (item.isMerged) {
      sendForwardMerged(item.data);
    } else {
      sendForwardOneByOne(item.data);
    }
  })
  sendLeaveMessage()
  chatStore.setMultiSelect(false);
  createMessage(getI18nPath("forwardSuccess"))
  setTimeout(() => {
    cancle();
  }, 1000);
};
// 转发单个好友或群聊的方法
const submitForwardOneByOne = async () => {
  if (selectList.value.length === 0) {
    return;
  }
  sendForwardOneByOne(forwardMsgList.value);
  sendLeaveMessage()
  chatStore.setMultiSelect(false);
  createMessage(getI18nPath("forwardSuccess"))
  setTimeout(() => {
    cancle();
  }, 1000);
};

const submitForwardMerged = async () => {
  sendForwardMerged(forwardMsgList.value);
  sendLeaveMessage()
  chatStore.setMultiSelect(false);
  createMessage(getI18nPath("forwardSuccess"))
  setTimeout(() => {
    cancle();
  }, 1000);
};

const buildOriginAuthor = (src) => {
  if (!src) return null;
  const originStr = src.messageOriginAuthor || src.messageOrigin || src?.messageBody?.messageOriginAuthor;
  if (originStr) {
    if (typeof originStr === 'string') {
      try {
        return JSON.parse(originStr);
      } catch (e) {
        return { name: originStr };
      }
    }
    return originStr;
  }
  return null;
};

const fillOriginAuthor = (originAuthor, userInfo, src) => {
  if (!originAuthor || typeof originAuthor !== 'object') return originAuthor;
  const info = userInfo || chatStore?.userInfo || {};
  const pickFirstNonEmpty = (...values) => {
    for (const value of values) {
      if (value != null && String(value).trim() !== '') return value;
    }
    return '';
  };
  const name = pickFirstNonEmpty(
    originAuthor.name,
    info.userNick,
    info.userName,
    info.name,
    src?.senderUserNick,
    src?.senderUserName,
    src?.userNick,
    src?.nickName,
    src?.userName
  );
  const avatar = pickFirstNonEmpty(
    originAuthor.avatar,
    info.userHeadUrl,
    info.avatar,
    src?.senderUserHeadUrl,
    src?.userHeadUrl,
    src?.avatar
  );
  const userId = pickFirstNonEmpty(
    originAuthor.userId,
    info.id,
    info.userId,
    src?.senderID,
    src?.userId
  );
  return {
    ...originAuthor,
    name,
    avatar,
    userId
  };
};

const sendForwardOneByOne = async (propsData) => {
  const messageManager = new MessageManager();

  const userInfo = await getState(`state.userInfo`).catch(() => ({}));

  //获取转发消息
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  // 使用独立副本，避免修改 props - 先转为纯对象再复制
  const messageList = propsData.map(msg => {
    // 将 Proxy 对象转为纯对象
    const plainMsg = JSON.parse(JSON.stringify(msg));
    // 手动恢复 thumbnailImagesPreview（因为它可能在序列化时丢失）
    if (msg.thumbnailImagesPreview) {
      plainMsg.thumbnailImagesPreview = Array.isArray(msg.thumbnailImagesPreview)
        ? [...msg.thumbnailImagesPreview]
        : msg.thumbnailImagesPreview;
    }
    return plainMsg;
  });

  for (let i = 0; i < messageList.length; i++) {
    const { msgContent, msgType, localUrl, thumbnailImagesPreview } = messageList[i];
    const originAuthor = fillOriginAuthor(buildOriginAuthor(messageList[i]), userInfo, messageList[i]);
    const originAuthorJson = originAuthor ? JSON.stringify(originAuthor) : null;

    // 获取转发消息的类型和内容
    sendForwardMessage.messageList.push([]);
    selectList.value.forEach((ele, index) => {
      // 判断是群还是好友聊天
      const data = {
        msgType,
        msgContent,
        localUrl,
        thumbnailImagesPreview: thumbnailImagesPreview || [], // 确保是纯数组
      };
      if (ele.markName || ele.userNick) {
        // 好友聊天
        data.chartType = 0;
        data.targetID = ele.userId;
      } else if (ele.groupName) {
        // 群聊
        data.chartType = 1;
        data.targetID = ele.id;
      }

      // const message = getMessage(data);
      if (msgType === 25) {
        data.msgType = 0;
        data.msgContent = JSON.parse(data.msgContent).text;
      }

      if (msgType === 2) {
        data.msgType = 0;
        data.msgContent = `[${getI18nPath('voiceMsg')}]`;
      }

      if (msgType === 131) {
        data.msgContent = getChatItemContent(data);
        data.msgType = 0;
      }

      if (msgType === 71) {
        data.msgType = 71;
        data.msgContent = msgContent;
      }

      const message = messageManager.getMessage(data);
      if (originAuthorJson && message?.messageBody?.messageOriginAuthor == null) {
        message.messageBody.messageOriginAuthor = originAuthorJson;
      }
      sendForwardMessage.messageList[i].push(message);
    });
  }

  //发送消息（逐条转发）
  messageManager.sendMessage(sendForwardMessage);
};

const sendForwardMerged = async (propsData) => {
  const messageManager = new MessageManager();
  const userInfo = await getState(`state.userInfo`).catch(() => ({}));
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  const messageList = propsData.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  
  for (let i = 0; i < messageList.length; i++) {
    const item = messageList[i];
    const { msgType } = item;
    const originAuthor = fillOriginAuthor(buildOriginAuthor(item), userInfo, item);
    const data = {
      ...item,
    };
    
    if (originAuthor) {
      data.messageOrigin = JSON.stringify(originAuthor);
    } else {
      delete data.messageOrigin;
      delete data.messageOriginAuthor;
    }

    if (msgType === MESSAGE_TYPE.QUOTE) {
      data.msgType = 0;
      data.msgContent = JSON.parse(data.msgContent).text;
    }
    sendForwardMessage.messageList.push(data);
  }
  const userList = selectList.value.map((item) => {
    return {
      ...item,
      targetID: item.userId || item.id,
      chartType: item.userId ? 0 : 1,
      msgType: item.msgType,
      clientMessageId: messageIdGenerator(),
      messageId: messageIdGenerator(),
    };
  });

  sendForwardMessage.userList = userList;
  sendForwardMessage.forwardMsgType = FORWARD_MSG_TYPE.MERGED;
  messageManager.sendMessage(JSON.parse(JSON.stringify(sendForwardMessage)));
};

// 判断文本是否为空（支持全角空格、零宽空格等）
const normalizeBlank = (text) => {
  const raw = (text ?? "").toString();
  // 去除常见不可见字符与零宽字符，然后再 trim
  return raw.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
};

const sendLeaveMessage = async () => {
  // 单独发送留言为普通文本，避免走30通道导致回执不匹配
  const trimmedLeaveMessage = (leaveMessage && leaveMessage.value)
    ? normalizeBlank(leaveMessage.value)
    : "";
  if (trimmedLeaveMessage) {
    const leaveMsgManager = new MessageManager();
    // 为每个目标单独发送一条文本消息（0）
    selectList.value.forEach((ele) => {
      const data = {
        msgType: MESSAGE_TYPE.TEXT,
        msgContent: trimmedLeaveMessage,
      };
      if (ele.markName || ele.userNick) {
        data.chartType = 0;
        data.targetID = ele.userId;
      } else if (ele.groupName) {
        data.chartType = 1;
        data.targetID = ele.id;
      }
      const textMsg = leaveMsgManager.getMessage(data);
      leaveMsgManager.sendMessage(textMsg);
    });
  }
  // 清空留言
  leaveMessage.value = "";
};

// 获取合并转发消息
const getMergedForwardMsg = async () => {
  const messageList = [...forwardMsgList.value].sort(
    (a, b) => a.msgTime - b.msgTime
  );
  const userInfo = await getState(`state.userInfo`);
  const msgList = messageList.map((item) => {
    let user = {};
    // 自己发的
    if (item.msgBelong === 0) {
      user = {
        _id: userInfo.id,
        name: userInfo.userName,
        avatar: userInfo.userHeadUrl,
        userGroupNick: "",
        userNick: userInfo.userNick,
      };
    } else {
      // 别人发的
      user = {
        _id: item.userId ? item.userId : item.senderID,
        name: item.userName ?? item.nickName,
        avatar: item.userHeadUrl ?? item.avatar,
        userGroupNick: item.userGroupNick ?? "",
        userNick: item.userNick ?? "",
      };
    }
    if (item.msgType === MESSAGE_TYPE.QUOTE) {
      item.msgType = 0;
      item.msgContent = JSON.parse(item.msgContent).text;
    }

    const target = {
      _id: item.clientMsgID || item.messageId,
      messageType: item.msgType,
      text: item.msgType === 0 ? item.msgContent : "",
      user,
      quoteData: item.quoteData ? JSON.stringify(item.quoteData) : null,
      createdAt: item.msgTime || Date.now(),
    };

    return target;
  });
  const forwardMsg = {
    objectType: "1",
    msgType: 30,
    msgContent: JSON.stringify(msgList),
  };
  return forwardMsg;
};

// 处理文件点击事件
const handleFileClick = async (item) => {
  if (!item || !item.localUrl) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview"),
    });
    return;
  }

  try {
    // 检查文件是否存在
    const result = await window.api.checkFileExists(item.localUrl);
    if (result && result.exists) {
      // 使用系统默认应用打开文件
      const openResult = await window.electron.ipcRenderer.invoke('open-file', item.localUrl);
      if (openResult.success) {
      } else {
        throw new Error(openResult.error);
      }
    } else {
      createMessage({
        type: "warning",
        message: getI18nPath("downloadPreview"),
      });
    }
  } catch (error) {
    console.error("打开文件失败:", error);
    createMessage({
      type: "warning",
      message: getI18nPath("openFileFailed"),
    });
  }
};

// 处理合并转发预览
const handlePreviewMergedForward = () => {
  try {
    // 解析合并转发消息内容
    const msgContent = JSON.parse(mergedForwardMsg.value.msgContent);

    // 获取标题（第一个用户的昵称）
    const title = msgContent[0]?.user?.userNick || '聊天记录';

    // 设置合并消息数据到 store
    chatStore.setHebingMsgData({
      show: true,
      title: title,
      messages: msgContent,
      data: props.forwardMsgList,
      nowSession: nowSession?.value ?? nowSession
    });
  } catch (error) {
    console.error('预览合并转发失败:', error);
    ElMessage({
      type: "error",
      message: "预览失败",
    });
  }
};

// 解析外链消息内容
const parseOutLinkContent = (item) => {
  try {
    if (item.msgContent) {
      const parsed = JSON.parse(item.msgContent);
      // 如果 referrer 是 Unknown 或不存在，尝试使用 sendUserName
      if (!parsed.referrer || parsed.referrer === 'Unknown') {
        if (item.sendUserName) {
          parsed.referrer = item.sendUserName;
        }
      }
      return parsed;
    }
    return {};
  } catch (e) {
    console.error('解析外链消息失败:', e);
    return {};
  }
};

// 处理外链点击
const handleOutLinkClick = (item) => {
  const content = parseOutLinkContent(item);
  if (content.content) {
    window.api.openExternal(content.content);
  }
};

// 获取外链referrer图标
const getOutLinkReferrerIcon = (item, useDefaultLogo = false, index = null) => {
  const content = parseOutLinkContent(item);
  // 当用于卡片大图时，优先尝试使用外链自带的 logo（如果未标记加载失败）
  if (useDefaultLogo) {
    const userLogo = content.logo;
    if (userLogo && !(index !== null && logoLoadFailedMap.value[index])) {
      return userLogo;
    }
  }
  let referrer = content.referrer || 'Unknown';

  // 特殊处理：当 referrer 为 Unknown 且需要大图时，直接返回 defaultLogo
  if (referrer === 'Unknown' && useDefaultLogo) {
    return defaultOutLinkLogo;
  }

  // 特殊处理：今日头条使用 news_Icon
  if (referrer === '今日头条') {
    referrer = 'news_Icon';
  }

  try {
    // 尝试加载对应的图标
    return new URL(`../assets/images/outlinkIcon/${referrer}.png`, import.meta.url).href;
  } catch (error) {
    // 如果图标不存在，根据参数返回不同的默认图片
    if (useDefaultLogo) {
      return defaultOutLinkLogo;
    } else {
      try {
        return new URL('../assets/images/outlinkIcon/Unknown.png', import.meta.url).href;
      } catch {
        return defaultOutLinkLogo;
      }
    }
  }
};

// 处理外链卡片大图加载失败，标记对应 index 的失败状态
const handleOutLinkLogoError = (index) => {
  logoLoadFailedMap.value[index] = true;
};

// 解析文章消息内容
const parseArticleContent = (item) => {
  console.log('解析文章消息结果:', item);
  const normalizeOriginAuthor = (originAuthor) => {
    if (!originAuthor) return null;
    let originObj = originAuthor;
    if (typeof originObj === 'string') {
      try {
        originObj = JSON.parse(originObj);
      } catch (e) {
        originObj = { name: originObj };
      }
    }
    if (!originObj || typeof originObj !== 'object') return null;
    const sourceType = Number(originObj.sourceType);
    const currentUser = chatStore?.userInfo || {};
    const base = {
      name: originObj.name || currentUser.userNick || currentUser.userName || currentUser.name || '',
      avatar: originObj.avatar || currentUser.userHeadUrl || currentUser.avatar || '',
      userId: originObj.userId || currentUser.id || currentUser.userId || ''
    };
    if (sourceType === 2) {
      return {
        ...base,
        sourceType: 2
      };
    }
    if (sourceType === 1 || sourceType === 3) {
      return {
        ...base,
        sourceType,
        information: originObj.information,
        id: originObj.id
      };
    }
    return originObj;
  };

  try {
    const originAuthor = item?.messageBody?.messageOriginAuthor ?? item?.messageOriginAuthor;
    const normalized = normalizeOriginAuthor(originAuthor);
    if (normalized) {
      if (!item.messageBody) item.messageBody = {};
      item.messageBody.messageOriginAuthor = normalized;
      item.messageOriginAuthor = normalized;
    }
    if (item.msgContent) {
      return JSON.parse(item.msgContent);
    }
    return {};
  } catch (e) {
    console.error('解析文章消息失败:', e);
    return {
      content: item.msgContent || '',
      contentPreview: item.msgContent || '',
      userHeadUrl: '',
      userNick: '未知作者'
    };
  }
};

// 获取文章图片
const getArticleImage = (item) => {
  if (item.thumbnailImagesPreview && item.thumbnailImagesPreview.length > 0) {
    return item.thumbnailImagesPreview[0];
  }
  // 使用默认图片
  try {
    return new URL('../assets/images/simitalk.png', import.meta.url).href;
  } catch {
    return '';
  }
};

// 处理文章预览点击
const handleArticlePreview = async (item) => {
  try {
    // 解析文章消息内容
    let parsedData = {};
    try {
      if (typeof item.msgContent === 'string') {
        parsedData = JSON.parse(item.msgContent);
      } else {
        parsedData = item.msgContent || {};
      }
    } catch (e) {
      console.error('解析文章消息失败:', e);
      parsedData = {};
    }

    // 获取文章链接和ID
    const articleUrl = parsedData.content;
    const articleId = parsedData.articleId;

    if (!articleId && !articleUrl) {
      ElMessage({
        type: "warning",
        message: getI18nPath("articleInfoMissing"),
      });
      return;
    }

    // 优先使用 articleId，如果没有则从 URL 中提取
    let finalArticleId = articleId;
    if (!finalArticleId && articleUrl) {
      // 从 URL 中提取 articleId，例如：http://xxx/articledetail/12345
      const match = articleUrl.match(/articledetail\/(\d+)/);
      if (match && match[1]) {
        finalArticleId = match[1];
      }
    }

    // 打开社区窗口并跳转到文章详情页
    await window.electron.ipcRenderer.invoke('open-community-window', {
      articleId: finalArticleId
    });
  } catch (error) {
    console.error('打开文章详情失败:', error);
    ElMessage({
      type: "error",
      message: getI18nPath("openArticleFailed"),
    });
  }
};

// 获取视频缩略图URL
const getVideoImageUrl = (item) => {
  try {
    if (item.msgType === 13) {
      const msgContent = JSON.parse(item.msgContent);
      const result = msgContent.videoImageLocalUrl || msgContent.videoImageUrl;
      return result;
    }
    return null;
  } catch (e) {
    console.error('解析视频消息内容失败:', e);
    return null;
  }
};

// 处理视频缩略图加载错误
const handleVideoImageError = (event) => {
  // 隐藏错误的图片，显示占位符
  const imgElement = event.target;
  if (imgElement) {
    imgElement.style.display = 'none';
    const parent = imgElement.parentElement;
    if (parent) {
      const placeholder = parent.querySelector('.video-placeholder');
      if (placeholder) {
        placeholder.style.display = 'flex';
      }
    }
  }
};

// 处理系统转发图片加载错误
const handleSysForwardImageError = (event) => {
  event.target.src = new URL("@/assets/images/emptyImg.png", import.meta.url).href;
  event.target.style.objectFit = 'none';
};

// 处理图片预览
const handlePreviewImage = async (item) => {
  if (!item || !item.localUrl) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview"),
    });
    return;
  }
  try {
    const result = await window.api.checkFileExists(item.localUrl);
    if (result && result.exists) {
      window.electron.ipcRenderer.send("open-media-preview", {
        clientMsgID: item.clientMsgID,
        url: item.localUrl,
        type: "image",
        nowSession: JSON.parse(JSON.stringify(nowSession?.value ?? nowSession)),
        source: PREVIEW_SOURCE.CHAT,
      });
    } else {
      createMessage({
        type: "warning",
        message: getI18nPath("downloadPreview"),
      });
    }
  } catch (e) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview"),
    });
  }
};

// 处理视频预览
const handlePreviewVideo = async (item) => {
  if (!item || !item.localUrl) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview"),
    });
    return;
  }
  try {
    const result = await window.api.checkFileExists(item.localUrl);
    if (result && result.exists) {
      window.electron.ipcRenderer.send("open-media-preview", {
        clientMsgID: item.clientMsgID,
        url: item.localUrl,
        type: "video",
        nowSession: JSON.parse(JSON.stringify(nowSession?.value ?? nowSession)),
        source: PREVIEW_SOURCE.CHAT,
      });
    } else {
      createMessage({
        type: "warning",
        message: getI18nPath("downloadPreview"),
      });
    }
  } catch (e) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview"),
    });
  }
};

// 解析数据
const parsedData = (item) => {
  try {
    if (item?.msgType == 25 || item?.msgType == 6 || item?.msgType == 2) {
      return JSON.parse(item?.msgContent);
    }
  } catch (e) {
    return item?.msgContent;
  }
};

// 获取解析数据属性
const getParseDataProp = (item, prop) => {
  return parsedData(item)[prop];
};

// 安全的格式化文件名
const safeFormatString = (str, length) => {
  if (!str) return '';
  return formatString(str, length);
};

// 处理预览点击 - 根据消息类型选择合适的预览方式
const handlePreviewClick = () => {
  // 如果是合并转发类型，直接调用合并转发预览
  if (forwardMsgType.value === FORWARD_MSG_TYPE.MERGED) {
    handlePreviewMergedForward();
    return;
  }

  // 优先级：图片 > 视频 > 合并转发消息 > 文件 > 外链 > 文章
  if (forwardMsgList.value.some(item => item.msgType === 1)) {
    handlePreviewImage(forwardMsgList.value.find(item => item.msgType === 1));
  } else if (forwardMsgList.value.some(item => item.msgType === 13)) {
    handlePreviewVideo(forwardMsgList.value.find(item => item.msgType === 13));
  } else if (forwardMsgList.value.some(item => item.msgType === 30)) {
    handlePreviewMergedForward();
  } else if (forwardMsgList.value.some(item => item.msgType === 5)) {
    const fileMsg = forwardMsgList.value.find(item => item.msgType === 5);
    if (fileMsg) {
      handleFileClick(fileMsg);
    }
  } else if (forwardMsgList.value.some(item => item.msgType === 70)) {
    const outLinkMsg = forwardMsgList.value.find(item => item.msgType === 70);
    if (outLinkMsg) {
      handleOutLinkClick(outLinkMsg);
    }
  } else if (forwardMsgList.value.some(item => item.msgType === 69)) {
    const articleMsg = forwardMsgList.value.find(item => item.msgType === 69);
    if (articleMsg) {
      handleArticlePreview(articleMsg);
    }
  }
};

// 获取文件类型图标
const getFileTypeIcon = (item) => {
  if (!item || !item.msgContent) return null;

  try {
    const content = typeof item.msgContent === 'string' ? JSON.parse(item.msgContent) : item.msgContent;
    const fileName = content.fileName || item.fileName || '';
    const fileType = content.fileType || item.fileType || '';

    if (fileType) {
      return getFileTypeImagesByUrlOrType(fileType);
    }

    // 从文件名推断类型
    if (fileName) {
      const ext = fileName.split('.').pop()?.toLowerCase();
      if (ext) {
        return getFileTypeImagesByUrlOrType(ext);
      }
    }
  } catch (e) {
    console.error('解析文件信息失败:', e);
  }

  return null;
};

// 获取文件名
const getFileName = (item) => {
  if (!item || !item.msgContent) return null;

  try {
    const content = typeof item.msgContent === 'string' ? JSON.parse(item.msgContent) : item.msgContent;
    return content.fileName || item.fileName || '';
  } catch (e) {
    return item.fileName || '';
  }
};

// 获取文件大小
const getFileSize = (item) => {
  if (!item || !item.msgContent) return null;

  try {
    const content = typeof item.msgContent === 'string' ? JSON.parse(item.msgContent) : item.msgContent;
    return content.fileSize || item.fileSize || '';
  } catch (e) {
    return item.fileSize || '';
  }
};

// 监听完整数据更新
const handleForwardDataUpdate = (event, data) => {
  // 设置会话列表
  if (data.sessionList) {
    sessionList.value = data.sessionList;
    chatStore.sessionList = data.sessionList;
  }

  // 设置好友群组列表
  if (data.friendList) {
    preloadedFriendList.value = data.friendList;
  }
};

// 监听对话框显示状态，打开时聚焦搜索框
watch(
  () => true, // 始终监听，因为现在没有 props.forwardSessionShow
  () => {
    nextTick(() => {
      try {
        if (searchInputRef.value) {
          searchInputRef.value.focus();
          const inputElement = searchInputRef.value.$el?.querySelector("input");
          if (inputElement && inputElement.focus) {
            inputElement.focus();
          }
        }
      } catch (error) {
        console.warn("聚焦搜索框失败:", error);
      }
    }, 200); // 增加延迟时间
  },
  { immediate: true }
);

// 监听最近转发用户列表变化，更新滚动按钮状态
watch(recentForwardUsers, () => {
  nextTick(() => {
    setTimeout(checkScrollButtons, 100);
  });
}, { deep: true });

// 监听 chatSelectedList 变化
watch(
  chatSelectedList,
  (newList) => {
    // 监听变化
  },
  { deep: true }
);

// 监听选中用户列表变化，更新滚动按钮状态
watch(selectList, () => {
  nextTick(() => {
    setTimeout(checkScrollButtonsSelected, 100);
    setTimeout(checkScrollButtonsCommunity, 100);
  });
}, { deep: true });

// 监听标签切换，重置左侧选中状态
watch(currentTab, (newTab, oldTab) => {
  if (newTab !== oldTab) {
    // 根据当前标签更新 selectList，这样 selectedMap 会重新计算
    if (newTab === 'recent') {
      // 切换到最近聊天，显示聊天选中列表的复选框
      selectList.value = [...chatSelectedList.value];
    } else if (newTab === 'community') {
      // 切换到社区，显示社区选中列表的复选框
      selectList.value = [...communitySelectedList.value];
    }
  }
});

onMounted(async () => {
  // 监听转发数据 - 必须在最前面
  ipcRenderer.on('forward-data', handleForwardData);

  // 监听完整数据更新
  ipcRenderer.on('forward-data-update', handleForwardDataUpdate);

  // 请求获取完整数据
  ipcRenderer.send('get-session-list-for-forward');

  // 初始化好友列表
  await initFriendList();

  // 获取合并转发消息
  mergedForwardMsg.value = await getMergedForwardMsg();

  // 加载最近转发用户
  await loadRecentForwardUsers();

  // 加载社区列表
  await loadCommunityLists();

  // 延迟检查滚动按钮状态，确保 DOM 已渲染
  nextTick(() => {
    setTimeout(checkScrollButtons, 100);
    setTimeout(checkScrollButtonsSelected, 100);
    setTimeout(checkScrollButtonsCommunity, 100);
  });
});

onUnmounted(() => {
  // 组件卸载时移除监听器
  ipcRenderer.removeListener('forward-data', handleForwardData);
  ipcRenderer.removeListener('forward-data-update', handleForwardDataUpdate);
});

const handleClose = () => {
  // 关闭窗口的逻辑
  window.electron.ipcRenderer.send('close-h5-forward-window');
};

const handleForwardSessionClose = () => {
  // forwardSession 组件请求关闭时，关闭整个窗口
  handleClose();
};

const handleForwardComplete = () => {
  // 转发完成后关闭窗口
  handleClose();
};
</script>

<style scoped>
.h5-forward-window {
  height: 100vh;
  background-color: #f5f5f5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.toolbar {
  height: 35px;
  width: 100%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 15px;
  -webkit-app-region: drag;
  /* background: #fff; */

  .toolbar-center {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;

    .title {
      font-size: 16px;
      font-weight: 500;
      color: #333;
    }
  }

  .toolbar-right {
    margin-left: auto;
    -webkit-app-region: no-drag;

    .close-btn {
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      cursor: pointer;
      color: #666;
      transition: all 0.2s ease;

      &:hover {
        background-color: #f0f0f0;
        color: #333;
      }
    }
  }
}

.forward-content {
  flex: 1;
  overflow: hidden;
}

/* forwardSession 组件样式 */
::-webkit-scrollbar {
  width: 8px;
  /* 滚动条宽度 */
}

.friendBox {
  border-radius: 12px;
  width: 100%;
  overflow: hidden;
}

.markNameClass {
  color: #000;
  padding-bottom: 2px;
}

/* authBadge 组件样式 - 边框宽度跟随昵称长度 */
:deep(.auth-container) {
  display: inline-flex !important;
  width: auto !important;
  margin-left: 5px;
  max-width: 165px;
}

:deep(.auth-container .nickname) {
  white-space: nowrap !important;
  overflow: hidden;
  text-overflow: ellipsis;
}

.deleicon {
  margin-left: auto;
}

.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  height: 550px;
}

.contentFrientList {
  width: 45%;
  height: 100%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
  display: flex;
  flex-direction: column;
  padding: 0px 15px 30px 15px;
}

/* 最近转发样式 */
.recentForward {
  width: 100%;
}

.recentForwardTitle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
}

.recentForwardTitle .recentTitle {
  font-size: 16px;
  color: #1a1a1a;
  font-weight: 500;
}

.recentForwardTitle .recentDelete {
  font-size: 14px;
  color: #5B6B92;
  cursor: pointer;
}

.recentForwardContainer {
  position: relative;
  width: 100%;
}

.switch-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 0;
}

.switch-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.switch-label {
  font-size: 14px;
  color: #191919;
  font-weight: 500;
}

.chat-tab {
  cursor: pointer;
  margin-right: 16px;
  font-size: 14px;
  color: #666;
  transition: none;
}

.chat-tab.active {
  color: #3D8AF5;
  font-weight: 500;
}

.scroll-button {
  position: absolute;
  top: 58%;
  transform: translateY(-58%);
  cursor: pointer;
  z-index: 10;
}

.scroll-left {
  left: -12px;
  width: 20px;
  height: 20px;
}

.scroll-right {
  right: -12px;
  width: 20px;
  height: 20px;
}

.recentForwardItem {
  display: flex;
  gap: 0px;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: smooth;

  /* 完全隐藏滚动条 */
  scrollbar-width: none;
  /* Firefox */
  -ms-overflow-style: none;
  /* IE 10+ */
}

.recentForwardItem::-webkit-scrollbar {
  display: none;
  /* Chrome, Safari, Opera */
}

.recentForwardItem .recent-user-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 72px;
  min-width: 72px;
  flex: 0 0 72px;
  cursor: pointer;
  padding: 4px 0px;
  border-radius: 8px;
  transition: background-color 0.2s ease;
}

.recentForwardItem .recent-user-item .recent-user-avatar {
  position: relative;
  width: 40px;
  height: 40px;
  margin-bottom: 4px;
  overflow: visible;
}

/* 头像图片容器需要圆角裁剪 */
.recentForwardItem .recent-user-item .recent-user-avatar :deep(.el-image),
.recentForwardItem .recent-user-item .recent-user-avatar img {
  border-radius: 12px;
}

.recentForwardItem .recent-user-item .recent-user-avatar .recent-user-check-icon {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 18px;
  height: 18px;
  z-index: 1;
  cursor: pointer;
  border-radius: 50%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
}

.recentForwardItem .recent-user-item .recent-user-avatar .recent-user-check-icon img {
  width: 100%;
  height: 100%;
  display: block;
}

/* 移除模式下的悬停效果 */
.recentForwardItem .recent-user-item .recent-user-avatar .recent-user-check-icon:hover img {
  transform: scale(1.1);
  transition: transform 0.2s ease;
}

.recentForwardItem .recent-user-item .recent-user-name {
  font-size: 12px;
  text-align: center;
  max-width: 60px;
  width: 60px;
}

/* authBadge 组件样式覆盖 */
.recentForwardItem .recent-user-item .recent-user-name :deep(.auth-container) {
  display: flex !important;
  width: 100% !important;
  max-width: 60px;
  justify-content: center;
  align-items: center;
  flex-direction: column;
}

.recentForwardItem .recent-user-item .recent-user-name :deep(.auth-container .nickname) {
  font-size: 12px !important;
  color: #606266 !important;
  white-space: nowrap !important;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  text-align: center;
}

.recentForwardItem .recent-user-item .recent-user-name :deep(.auth-container .auth-badge) {
  display: none !important;
  /* 隐藏认证图标，节省空间 */
}

.recentChat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 8px;
}

.recentChat .goChat {
  font-size: 14px;
  color: #5B6B92;
  cursor: pointer;
}

.recentChat .recentChatList {
  color: #1a1a1a;
  font-size: 16px;
  font-weight: 500;
  display: flex;
  gap: 10px;
}

.contentFrientMsg {
  padding: 0 54px;
  border-left: #ffffff 1px solid;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.el-button {
  width: 95%;
}

.contentList img {
  width: 30px;
  height: 30px;
  border-radius: 20px;
}

.contentCheckbox {
  width: 32px;
  height: 32px;
}

.header-box {
  width: 36px;
  height: 36px;
  margin-right: 2px;
}

.header {
  border-radius: 12px;
  margin-bottom: 12px;
  object-fit: cover;
}

.contentListItem {
  display: flex;
  align-items: center;
  max-width: 100%;
  /* 确保不超出父容器 */
  overflow: hidden;
  padding: 8px 10px;
  border-radius: 8px;
  transition: background-color 0.2s ease;
  cursor: pointer;
}

.contentListItem:hover {
  background-color: #eaeaea;
}

/* 隐藏超出部分 */
.contentListItem span {
  white-space: nowrap;
  /* 不换行 */
  overflow: hidden;
  /* 隐藏超出部分 */
  text-overflow: ellipsis;
  /* 超出部分显示为省略号 */
  display: inline-block;
  /* 使得 text-overflow 生效 */
  max-width: 165px;
  /* 设置最大宽度，根据需要调整 */
  flex: 1;
  margin-left: 10px;
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
  width: 100%;
}

.frientListArr {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
}

.frientListArr .scroller {
  height: 100%;
}

/* 优化虚拟滚动的性能 */
.frientListArr .scroller :deep(.vue-recycle-scroller__item-wrapper) {
  overflow: visible;
}

.frientListArr .scroller :deep(.vue-recycle-scroller__item-view) {
  overflow: visible;
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  padding: 30px 20px 20px 20px;
  border-radius: 0px 12px 12px 0;
}

/* 右侧选中用户列表的 recentForwardItem 样式调整 */
.selectFriient .recentForwardContainer {
  display: flex;
  flex-direction: column;
  width: 100%;
  position: relative;
  height: 100%;
}

.selectFriient .recent-chose {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 0;
  flex-shrink: 0;
}

.selectFriient .recent-left {
  font-size: 14px;
  color: #191919;
}

.selectFriient .recent-right {
  font-size: 14px;
  color: #3D8AF5;
}

.selectFriient .recentForwardItem {
  display: flex;
  gap: 0px;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-behavior: smooth;
  flex: 1;
}

.selectFriient .selectTitle {
  padding-bottom: 20px;
  color: #000;
}

.selectFriient .selectTitle span {
  color: #3D8AF5;
}

.selectFriient .frientListArr {
  height: 150px;
  overflow-x: hidden;
  overflow-y: auto;
}

:deep(.el-checkbox__label) {
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}

.sessionMsg {
  border-top: 1px #ffffff solid;
  padding: 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sessionMsg .sessionMsgContent {
  line-height: 1.5;
  /* 确保文本在一行内显示 */
  overflow: hidden;
  /* 隐藏超出div范围的文本 */
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  /* 超出的文本部分显示为点点点 */
}

.notice {
  margin-bottom: 10px;
  max-height: 300px;
  overflow-y: scroll;
}

.contentClass {
  margin-top: 10px;
  min-height: 30px;
  border-top: solid 1px #eaeaea;
}

.image-content {
  text-align: center;
}

.image-content .el-image {
  border: 1px solid #e4e4e4;
  padding: 10px;
  border-radius: 5px;
}

.content-file {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  justify-content: space-between;
  z-index: 1;
  width: 100%;
  min-width: 200px;
  padding: 12px;
  box-sizing: border-box;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 12px;
}

.content-file .content-file-info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  margin-right: 20px;
}

.content-file .content-file-info .filename {
  font-size: calc(var(--global-font-size) * 0.9375);
  color: #191919;
  line-height: 20px;
  margin-bottom: 10px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: break-spaces;
}

.content-file .content-file-info .filesize {
  font-size: var(--global-font-size);
  color: #b2b2b2;
}

.content-file .img-filetype {
  width: 35px;
  height: 46px;
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
}

.content-file .img-filetype img {
  width: 100%;
  height: 100%;
}

.video-content {
  text-align: center;
  margin-top: 10px;
}

.video-content .video-thumbnail {
  position: relative;
  display: inline-block;
}

.video-content .video-thumbnail .video-play-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: rgba(0, 0, 0, 0.3);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.video-content .video-thumbnail .video-play-icon .el-icon {
  color: white;
  font-size: 20px;
}

.video-content .video-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 90px;
  background-color: #f5f5f5;
  border-radius: 4px;
  margin: 0 auto;
}

.video-content .video-placeholder .video-icon {
  font-size: 24px;
  color: #999;
  margin-bottom: 8px;
}

.video-content .video-placeholder span {
  font-size: 12px;
  color: #666;
}

.friendBox .el-dialog {
  background-color: #f7f7f7;
  padding: 0 !important;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
  margin-bottom: 12px;
}

.header-box .el-image {
  border-radius: 3px;
  width: 36px;
  height: 36px;
  object-fit: cover;
}

.forward-msg-list {
  max-height: 120px;
}

.forward-msg-list.forward-msg-list-system {
  max-height: 200px;
}

.messageInput {
  padding: 10px 0;
}

:deep(.forward-message) {
  padding: 10px;
  width: 220px;
}

:deep(.el-checkbox__inner) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  /* 设置为圆形 */
  border: 1px solid #b0b0b0;
}

.forwardMessageClass {
  border: #f2f2f2 solid 1px;
  margin-top: 10px;
}

.userInfoCard {
  width: 200px;
  border: #eaeaea solid 1px;
  border-radius: 10px;
  padding: 10px;
  margin: 0 auto;
}

.userInfoCard .card-content {
  display: flex;
}

.userInfoCard .card-header {
  width: 40px;
  height: 40px;
  border-radius: 13px;
  overflow: hidden;
  min-width: 40px;
}

.userInfoCard .card-header img {
  width: 100%;
  height: 100%;
}

.userInfoCard .card-body {
  margin-left: 10px;
  color: #999;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.userInfoCard .card-body .card-title {
  color: #000;
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 160px;
}

.userInfoCard .card-body .card-id {
  font-size: 14px;
  color: #999;
}

.userInfoCard .card-body .card-name {
  font-size: 16px;
  font-weight: bold;
}

.userInfoCard .card-footer {
  font-size: 14px;
  color: #999;
  text-align: left;
  margin-top: 10px;
  border-top: #eaeaea solid 1px;
  padding-top: 10px;
}
</style>

<style>
/* 搜索图标样式 */
.search-icon {
  color: #909399;
  font-size: 16px;
}

.preview-btn {
  color: #000;
  text-align: center;
  cursor: pointer;
  margin-top: 20px;
}

.preview-btn span {
  color: #000;
  font-size: calc(var(--el-font-size-base) * 0.8);
  text-align: center;
  margin-top: 20px;
  cursor: pointer;
}

/* 最近转发用户名 tooltip 样式 */
.recent-user-tooltip {
  font-size: 12px !important;
  padding: 6px 10px !important;
  max-width: 230px !important;
  border-radius: 6px !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
  background-color: rgba(0, 0, 0, 0.8) !important;
}

.recent-user-tooltip .el-popper__arrow::before {
  background-color: rgba(0, 0, 0, 0.8) !important;
}

/* 外链预览样式 */
.out-link-preview {
  background-color: #fff;
  padding: 10px;
  border-radius: 10px;
  cursor: pointer;
  border: 1px solid #e4e7ed;
}

.out-link-title {
  width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: pre-wrap;
  word-break: break-all;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 17px;
  font-size: 14px;
  color: #191919;
}

.out-link-card-content {
  width: 100%;
  font-size: 14px;
  color: #191919;
  max-height: 48px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 6px 0;
  border-bottom: 1px #EBEBEB solid;
  padding-bottom: 10px;
}

.out-link-card-content p {
  width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: pre-wrap;
  word-break: break-all;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 17px;
  font-size: 14px;
  color: #737373;
  line-height: 1.3;
}

.out-link-card-logo {
  width: 38px;
  height: 38px;
  object-fit: cover;
}

.out-link-source {
  display: flex;
  align-items: center;
  justify-self: start;
  font-size: 12px;
  color: #737373;
  gap: 6px;
}

.out-link-source-icon {
  width: 16px;
  height: 16px;
  object-fit: contain;
}

/* 转发对话框中的文章预览样式 */
.forward-article-preview {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  cursor: pointer;
  max-width: 220px;
  background-color: #fff;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid #e4e7ed;
  margin-top: 10px;
}

.forward-article-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.forward-article-text {
  max-width: 160px;
  height: 48px;
  font-size: 14px;
  line-height: 24px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  word-wrap: break-word;
  white-space: normal;
  margin-right: 10px;
  color: #191919;
}

.forward-article-img {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 4px;
}

.forward-article-userinfo {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  border-top: 1px solid #a0a0a82f;
  padding-top: 10px;
  margin-top: 10px;
}

.forward-article-userheader {
  width: 16px;
  height: 16px;
  border-radius: 12px;
}

.forward-article-username {
  font-size: 12px;
  color: #191919;
  margin-left: 5px;
}

/* 系统转发预览样式 - 参照 chatItemSystemForward.vue */
.system-forward-preview {
  background-color: #fff;
  border-radius: 10px;
  width: 100%;
  overflow: hidden;
  border: 1px solid #e4e7ed;
}

.system-forward-preview .sys-forward-content {
  padding: 12px;
  padding-bottom: 8px;
}

.system-forward-preview .sys-forward-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 社区列表样式 */
.community-container {
  height: 100%;
  overflow-y: auto;
  
  /* 隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE 10+ */
}

.community-container::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Edge */
}

.community-section {
  margin-bottom: 0px;
}

.community-section-title {
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 500;
  color: #666;
  background-color: #f5f5f5;
  border-bottom: 1px solid #eaeaea;
  position: sticky;
  top: 0;
  z-index: 1;
}

.community-section-title span {
  color: #409eff;
  font-weight: 600;
}

.empty-communities {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #999;
  font-size: 14px;
}

.community-section .scroller {
  height: auto;
  max-height: 300px;
}

.system-forward-preview .sys-forward-mainBody {
  font-size: 13px;
  color: #666;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.system-forward-preview .sys-forward-images,
.system-forward-preview .sys-forward-videos {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  height: 100px;
  width: 100%;
}

.system-forward-preview .sys-forward-images img,
.system-forward-preview .sys-forward-videos img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.system-forward-preview .sys-forward-images .image-count,
.system-forward-preview .sys-forward-videos .image-count {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background-color: rgba(0, 0, 0, 0.5);
  color: #fff;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.system-forward-preview .sys-forward-images .image-count .el-icon,
.system-forward-preview .sys-forward-videos .image-count .el-icon {
  font-size: 14px;
}

.system-forward-preview .sys-forward-images .mask,
.system-forward-preview .sys-forward-videos .mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
}

.system-forward-preview .sys-forward-images .mask .el-icon,
.system-forward-preview .sys-forward-videos .mask .el-icon {
  font-size: 36px;
  color: #fff;
}

.system-forward-preview .sys-forward-info {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-top: 1px solid #f0f0f0;
}

.system-forward-preview .sys-forward-info .brand-icon {
  width: 18px;
  height: 18px;
  border-radius: 4px;
}

.system-forward-preview .sys-forward-info .brand-name {
  font-size: 12px;
  color: #999;
}

/* 补充缺失的样式 */
.friendBox .el-dialog {
  background-color: #f7f7f7;
  padding: 0 !important;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}

.header-box .el-image {
  border-radius: 20px;
}

/* forward 相关样式 */
.forward :deep(.el-dialog) {
  background: #c8c8c8 !important;
  padding: 0;
}

.forward :deep(.el-dialog__header) {
  padding: 0 !important;
  margin: 0 !important;
}

/* 备用方案，增加更高的优先级 */
.forward :deep(.el-dialog .el-dialog__header) {
  padding: 0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

/* 强制设置 dialog header 的 padding */
.forward .el-dialog .el-dialog__header {
  padding: 0 !important;
  margin: 0 !important;
}

:deep(.el-input__wrapper) {
  border-radius: 15px !important;
}

.el-popper.is-tooltip_customized1 {
  max-width: 20%;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-left: 10px;
  max-height: 400px;
  border: 1px solid #e4e7ed;
}

.el-popper.is-tooltip_customized1 .el-popper__arrow::before {
  border: 1px solid #e4e7ed;
  background: #ffffff;
}
</style>
