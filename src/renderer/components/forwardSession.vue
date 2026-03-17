<template>
  <div class="friendBox forward">
    <el-dialog
      :model-value="forwardSessionShow"
      width="600px"
      center
      style="border-radius: 15px"
      :show-close="false"
      @close="cancle"
    >
      <div class="content">
        <div class="contentFrientList" v-loading="pageLoading">
          <el-input
            ref="searchInputRef"
            v-model="searkey"
            :placeholder="getI18nPath('search')"
            @input="updateSearch"
          >
            <template #prefix>
              <el-icon class="search-icon">
                <Search />
              </el-icon>
            </template>
          </el-input>
          <div class="recentForward" v-if="recentForwardUsers.length > 0 && displayMode === 'recent'"> 
            <div class="recentForwardTitle">       
              <div class="recentTitle">
                {{getI18nPath('recentForward')}}
              </div>
              <div class="recentDelete" @click="toggleRemoveMode">
                {{ isRemoveMode ? getI18nPath('recentForwardDone') : getI18nPath('recentForwardDelete') }}
              </div>
            </div>
            <div class="recentForwardContainer">
              <img 
                v-if="canScrollLeft"
                :src="recentLeft" 
                alt="left"
                class="scroll-button scroll-left"
                @click="scrollLeft"
              />
              <div class="recentForwardItem" ref="recentForwardRef" @scroll="checkScrollButtons">
              <div 
                v-for="user in recentForwardUsers" 
                :key="user.uniqueKey"
                class="recent-user-item"
                @click="handleRecentUserClick(user)"
              >
                <div class="recent-user-avatar">
                  <CommonAvatarImage
                    :url="user.userHeadUrl || user.groupHeadUrl"
                    :name="user.userId ? `user-${user.userId}` : `group-${user.id}`"
                    style="width: 100%; height: 100%;object-fit: cover;"
                  />
                  <!-- 移除模式显示关闭图标，否则显示选中状态图标 -->
                  <div 
                    class="recent-user-check-icon"
                    @click.stop="handleCheckIconClick(user)"
                  >
                    <img 
                      v-if="isRemoveMode"
                      :src="recentClose" 
                      alt="remove"
                      width="18px"
                      height="18px"
                    />
                    <img 
                      v-else
                      :src="isRecentUserSelected(user) ? recentForward2 : recentForward1" 
                      alt="check"
                    />
                  </div>
                </div>
                <el-tooltip
                  :content="user.markName || user.groupName || user.userNick"
                  placement="bottom"
                  :show-after="500"
                  :disabled="!isNameTooLong(user.markName || user.groupName || user.userNick)"
                  popper-class="recent-user-tooltip"
                >
                  <authBadge 
                    class="recent-user-name"
                    :nickname="user.markName || user.groupName || user.userNick"
                    :userId="user.userId"
                    :groupId="user.id"
                    :type="user.userId ? 'user' : 'group'"
                  />
                </el-tooltip>
              </div>
            </div>
            <img 
              v-if="canScrollRight"
              :src="recentRight" 
              alt="right"
              class="scroll-button scroll-right"
              @click="scrollRight"
            />
          </div>
        </div>
          <div class="recentChat" v-if="displayMode === 'recent'">
            <div class="recentChatList"> {{ getI18nPath('recentlyChat') }}</div>
            <div class="goChat" @click="openAddressBook">{{getI18nPath('createChat')}}</div>
          </div>
          <div class="recentChat" v-else>
            <div class="recentChatList" @click="backToRecentChat" style="cursor: pointer; display: flex; align-items: center; gap: 4px;">
              <el-icon><ArrowLeft /></el-icon>
              <span>{{getI18nPath('address')}}</span>
            </div>
          </div>
          <div class="frientListArr" v-if="displayMode === 'recent'">
            <RecycleScroller
              class="scroller"
              :items="filteredList"
              :item-size="64"
              key-field="uniqueKey"
              :buffer="200"
              :prerender="10"
              v-slot="{ item, index }"
            >
              <div
                class="contentListItem"
                @click="toggleItemCheck(item, index)"
              >
                <div class="checkBox">
                  <el-checkbox
                    v-model="item.checkBox"
                    @change="checkChange(item, index)"
                    @click.stop
                  >
                    <div class="header-box">
                      <CommonAvatarImage
                        class="header"
                        :url="item.userHeadUrl || item.groupHeadUrl"
                        :name="
                          item.userHeadUrl
                            ? `user-${item.userId}`
                            : `group-${item.id}`
                        "
                        style="width: 100%; height: 100%"
                      />
                    </div>
                    <authBadge 
                      class="markNameClass"
                      :nickname="item.markName || item.groupName || item.userNick"
                      :userId="item.userHeadUrl ? item.userId : null"
                      :groupId="item.userHeadUrl ? null : item.id"
                      :type="item.userHeadUrl ? 'user' : 'group'"
                    />
                  </el-checkbox>
                </div>
              </div>
            </RecycleScroller>
          </div>
          
          <!-- 通讯录列表 -->
          <div class="frientListArr" v-else>
            <RecycleScroller
              class="scroller"
              :items="contactFilteredList"
              :item-size="64"
              key-field="uniqueKey"
              :buffer="200"
              :prerender="10"
              v-slot="{ item, index }"
            >
              <div
                class="contentListItem"
                @click="toggleItemCheck(item, index)"
              >
                <div class="checkBox">
                  <el-checkbox
                    v-model="item.checkBox"
                    @change="checkChange(item, index)"
                    @click.stop
                  >
                    <div class="header-box">
                      <CommonAvatarImage
                        class="header"
                        :url="item.userHeadUrl"
                        :name="`user-${item.userId}`"
                        style="width: 100%; height: 100%"
                      />
                    </div>
                    <authBadge 
                      class="markNameClass"
                      :nickname="item.markName || item.userNick"
                      :userId="item.userId"
                      :type="'user'"
                    />
                  </el-checkbox>
                </div>
              </div>
            </RecycleScroller>
          </div>
        </div>
        <div class="selectFriient">
          <div class="selectTitle">{{ getI18nPath("sendUser") }}</div>
          <div class="frientListArr" ref="selectedListRef" style="border-bottom:solid 1px #eaeaea;">
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem"
            >
              <div class="header-box">
                <!-- <el-image
                  class="header"
                  :src="data.userHeadUrl || data.groupHeadUrl"
                  style="width: 100%; height: 100%"
                /> -->
                <CommonAvatarImage
                  class="header"
                  :url="data.userHeadUrl || data.groupHeadUrl"
                  :name="
                    data.userHeadUrl
                      ? `user-${data.userId}`
                      : `group-${data.id}`
                  "
                  style="width: 100%; height: 100%"
                />
              </div>
              <authBadge 
                class="markNameClass"
                :nickname="data.markName || data.groupName || data.userNick"
                :userId="data.userHeadUrl ? data.userId : null"
                :groupId="data.userHeadUrl ? null : data.id"
                :type="data.userHeadUrl ? 'user' : 'group'"
              />
              <div class="deleicon" @click="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
          <div>
            <!-- 转发消息列表 -->
            <!-- 单条转发 -->
            <div
              class="forward-msg-list"
              v-if="forwardMsgType == FORWARD_MSG_TYPE.SINGLE"
              :class="{ 'forward-msg-list-system': forwardMsgList.length == 1 && forwardMsgList[0].msgType == 71 }"
            >
              <div
                class="forward-msg-item"
                v-for="(item, index) in forwardMsgList"
                :key="index"
              >
                <!-- 如果是转发的类型是25 取quteData数据 -->
                <div v-if="item.msgType == 25">
                  <div class="contentClass">
                    {{ parsedData(item).text }}
                  </div>
                </div>
                <div v-else>
                  <div v-if="item.msgType == 0">
                    <el-tooltip
                      class="item"
                      v-model="tooltipvisible"
                      effect="tooltip_customized1"
                      trigger="click"
                      placement="right-start"
                      v-if="item.msgContent.length > 20"
                    >
                      <div class="sessionMsg" @click="tooltipvisible = true">
                        <div class="sessionMsgContent">
                          {{ item.msgContent }}
                        </div>
                        <div>
                          <el-icon>
                            <ArrowRight />
                          </el-icon>
                        </div>
                      </div>
                      <template #content>
                        <div class="notice">
                          {{ item.msgContent }}
                        </div>
                      </template>
                    </el-tooltip>
                    <div class="sessionMsg" v-else>
                      {{ item.msgContent }}
                    </div>
                  </div>
                  <div
                    v-if="item.msgType == 1"
                    class="contentClass image-content"
                  >
                    <div class="media-container">
                      <img
                        :src="`file://${item.localUrl}`"
                        fit="cover"
                        style="width: 120px; height: 120px; object-fit: contain; cursor: pointer"
                        @click="handlePreviewImage(item)"
                      />
                    </div>
                  </div>
                  <div v-if="item.msgType == 2" class="contentClass">
                    {{ getI18nPath("voiceMsg") }}
                  </div>
                  <div v-if="item.msgType == 131" class="contentClass">
                    {{ getI18nPath("voiceCallMsg") }}
                  </div>
                  <div v-if="item.msgType == 13" class="contentClass video-content" @click="handlePreviewVideo(item)" style="cursor: pointer;">
                    <div class="media-container">
                      <div v-if="getVideoImageUrl(item)" class="video-thumbnail">
                        <img
                          :src="`file://${getVideoImageUrl(item)}`"
                          fit="cover"
                          style="width: 120px; height: 120px; object-fit: cover; border-radius: 4px;"
                          @error="handleVideoImageError"
                        />
                        <div class="video-play-icon">
                          <el-icon><VideoPlay /></el-icon>
                        </div>
                      </div>
                      <div v-else class="video-placeholder">
                        <el-icon class="video-icon"><VideoPlay /></el-icon>
                        <span>{{ getI18nPath("audioMsg") }}</span>
                      </div>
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
                          <CommonAvatarImage 
                            :url="getParseDataProp(item,'userHeadUrl')" 
                            :name="`user-${getParseDataProp(item,'userId')}`" 
                            alt="card avatar" 
                          />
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
                        <img :src="getOutLinkReferrerIcon(item, true, index)" alt="" class="out-link-card-logo" @error="() => handleOutLinkLogoError(index)"/>
                      </div>
                      <div class="out-link-source">
                        <img :src="getOutLinkReferrerIcon(item, false)" alt="" class="out-link-source-icon">
                        <p>{{ (!parseOutLinkContent(item).referrer || parseOutLinkContent(item).referrer === 'Unknown') ? (getI18nPath('unknownReferrer') || 'Unknown') : parseOutLinkContent(item).referrer }}</p>
                      </div>
                    </div>
                  </div>
                  <div v-if="item.msgType == 69" class="contentClass">
                    <div class="forward-article-preview" @click="handleArticlePreview(item)">
                      <div class="forward-article-info">
                        <p class="forward-article-text">
                          {{ parseArticleContent(item).contentPreview || parseArticleContent(item).content }}
                        </p>
                        <img
                          :src="getArticleImage(item)"
                          alt=""
                          class="forward-article-img"
                        />
                      </div>
                      <div class="forward-article-userinfo" v-if="parseArticleContent(item).userHeadUrl || parseArticleContent(item).userNick">
                        <img
                          v-if="parseArticleContent(item).userHeadUrl"
                          :src="parseArticleContent(item).userHeadUrl"
                          alt=""
                          class="forward-article-userheader"
                        />
                        <p class="forward-article-username" v-if="parseArticleContent(item).userNick">{{ parseArticleContent(item).userNick }}</p>
                      </div>
                    </div>
                  </div>
                  <div v-if="item.msgType == 71" class="contentClass">
                    <div class="system-forward-preview">
                      <div class="sys-forward-content">
                        <!-- 标题 -->
                        <div class="sys-forward-title" v-if="parseArticleContent(item).title">{{ parseArticleContent(item).title }}</div>
                        
                        <!-- 图片区域 -->
                        <div v-if="parseArticleContent(item).images && parseArticleContent(item).images.length > 0" class="sys-forward-images">
                          <img :src="parseArticleContent(item).images[0]" @error="handleSysForwardImageError" />
                          <span class="image-count" v-if="parseArticleContent(item).images.length > 1">
                            <el-icon><Picture /></el-icon>
                            {{ parseArticleContent(item).images.length }}
                          </span>
                        </div>
                        
                        <!-- 视频区域 -->
                        <div v-else-if="parseArticleContent(item).video && parseArticleContent(item).videoCover" class="sys-forward-videos">
                          <img :src="parseArticleContent(item).videoCover" @error="handleSysForwardImageError" />
                          <div class="mask">
                            <el-icon><VideoPlay /></el-icon>
                          </div>
                        </div>
                        
                        <!-- 正文 -->
                        <div class="sys-forward-mainBody" v-if="parseArticleContent(item).mainBody && !(parseArticleContent(item).images && parseArticleContent(item).images.length > 0) && !(parseArticleContent(item).video && parseArticleContent(item).videoCover)">{{ parseArticleContent(item).mainBody }}</div>
                      </div>
                      
                      <!-- 底部品牌标识 -->
                      <div class="sys-forward-info">
                        <img :src="chatStore.systemNoticeConfig?.iconUrl" class="brand-icon" v-if="chatStore.systemNoticeConfig?.iconUrl" />
                        <span class="brand-name">{{ chatStore.systemNoticeConfig?.name || 'SimiTalk' }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <!-- 逐条转发 -->
            <div v-if="forwardMsgType == FORWARD_MSG_TYPE.ONE_BY_ONE||forwardMsgType == FORWARD_MSG_TYPE.MULTI_ONE_BY_ONE" class="forwardMessageClass">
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
                  <ChatItemForward
                    v-if="mergedForwardMsg"
                    :chatItem="mergedForwardMsg"
                    :nowSession="nowSession"
                    :multiSelect="chatStore.multiSelect"
                    @click="handlePreviewMergedForward"
                    style="cursor: pointer;"
                  />
                </div>
              </div>
            </div>
            <div v-if="shouldShowPreviewBtn" class="preview-btn">
              <span @click="handlePreviewClick()">
                {{getI18nPath('preview')}}
              </span>
            </div>
            <!-- 留言 -->
            <div class="messageInput">
              <el-input
                v-model="leaveMessage"
                :placeholder="getI18nPath('friendMsg')"
                style="border-radius: 32px"
              >
              </el-input>
            </div>
          </div>
          <span slot="footer" class="dialog-footer">
        <el-button @click="cancle" :loading="loading" class="cancel-btn">{{
          getI18nPath("cancel")
        }}</el-button>
        <el-button
          type="primary"
          @click="submit"
          :loading="loading"
          :disabled="selectList.length == 0"
          >{{ getI18nPath("confirm") }}</el-button
        >
      </span>
        </div>
      </div>
      
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, nextTick, watch } from "vue";
import { getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { ElMessage } from "element-plus";
import { Search, CircleClose, VideoPlay, ArrowLeft, ArrowRight, Picture } from "@element-plus/icons-vue";
import { MessageManager } from "@/common/utils/message";
import { FORWARD_MSG_TYPE, MESSAGE_TYPE } from "@/constants";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { RecycleScroller } from "vue-virtual-scroller";
import "vue-virtual-scroller/dist/vue-virtual-scroller.css";
const { getImageBase64 } = window.api;
import useNowSession from "@/hook/useNowSeesion";
const { nowSession } = useNowSession();
import ChatItemForward from "@/components/chatItems/chatItemForward.vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { getI18nPath: geCollectI18nPath } = useI18nPath('message.renderer.components.collect.index');
// 导入选中状态图标
import recentForward1 from "@/assets/images/recentForward1.png";
import recentForward2 from "@/assets/images/recentForward2.png";
import recentClose from "@/assets/images/recentClose.png";
import recentLeft from "@/assets/images/recentLeft.png";
import recentRight from "@/assets/images/recentRight.png";
// 导入外链默认图标
import defaultOutLinkLogo from '@/assets/outlink.png';
import { PREVIEW_SOURCE } from "@/constants/index";
import { getChatItemContent, formatBytes, formatString } from "@/common/utils/index";
import { getFileTypeImagesByUrlOrType } from "@/common/utils/file";
import { createMessage } from "../common/plugins/globalMessage";
// 记录每条外链的大图 logo 加载失败状态，key 使用转发列表的 index
const logoLoadFailedMap = ref({});

const props = defineProps({
  forwardSessionShow: {
    type: Boolean,
    default: false,
  },
  forwardMsgList: {
    type: Array,
    default: [],
  },
  forwardType:{
    type:String,
    default:''
  },
  preloadedFriendList: {
    type: Array,
    default: null
  },
  sessionListData:{
    type:Array,
    default:()=>[]
  },
});
const searkey = ref(""); // 搜索
const debouncedSearchKey = ref(""); // 防抖后的搜索关键字
const searchInputRef = ref(null); // 搜索输入框的引用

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

const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);
const pageLoading = ref(true);
const leaveMessage = ref(""); // 给朋友留言
// 判断文本是否为空（支持全角空格、零宽空格等）
const normalizeBlank = (text) => {
  const raw = (text ?? "").toString();
  // 去除常见不可见字符与零宽字符，然后再 trim
  return raw.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
};
const chatStore = useChatStore();
const tooltipvisible = ref(false);
// 获取当前会话列表 - 改为 computed 以响应 chatStore 的变化
const sessionList = computed(() => props.sessionListData.length > 0 ? props.sessionListData : chatStore.sessionList);
const selectedListRef = ref(null);
const recentForwardRef = ref(null);

// 最近转发用户列表（最多20个）
const recentForwardUsers = ref([]);
const MAX_RECENT_USERS = 20;
// 移除模式状态
const isRemoveMode = ref(false);

// 滚动相关
const canScrollLeft = ref(false);
const canScrollRight = ref(false);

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


// 显示模式：'recent' 最近聊天模式，'contacts' 通讯录模式
const displayMode = ref('recent');
// 通讯录好友列表
const contactFriendList = ref([]);

// 从本地存储加载最近转发用户
const loadRecentForwardUsers = async () => {
  try {
    const stored = await window.api.getRecentForwardUsers?.();
    if (stored && Array.isArray(stored)) {
      recentForwardUsers.value = stored.slice(0, MAX_RECENT_USERS);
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
  if (recentForwardUsers.value.length > MAX_RECENT_USERS) {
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
        return item.id !== user.id;
      }
      return true;
    });
  } else {
    // 如果未选中，则选中（使用最新数据或原始数据）
    selectList.value.push(userToUse);
  }
  
  // 强制触发响应式更新
  nextTick(() => {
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

// 获取文件类型图标
const getFileTypeIcon = (item) => {
  let fileURL = item?.fileURL;
  let fileType = item?.fileType;
  
  // 如果没有直接的字段，尝试从 msgContent 解析
  if (!fileURL || !fileType) {
    try {
      if (typeof item.msgContent === 'string') {
        const parsed = JSON.parse(item.msgContent);
        fileURL = fileURL || parsed.fileURL;
        fileType = fileType || parsed.fileType;
      }
    } catch (e) {
      // 解析失败，使用原值
    }
  }
  
  return getFileTypeImagesByUrlOrType(fileURL, fileType);
};

// 获取文件名（支持从 msgContent 解析）
const getFileName = (item) => {
  if (item.fileName) return item.fileName;
  
  // 尝试从 msgContent 解析
  try {
    if (typeof item.msgContent === 'string') {
      const parsed = JSON.parse(item.msgContent);
      return parsed.fileName || '';
    }
  } catch (e) {
    // 解析失败，返回空
  }
  return '';
};

// 获取文件大小（支持从 msgContent 解析）
const getFileSize = (item) => {
  if (item.fileSize && typeof item.fileSize === 'number') return item.fileSize;
  
  // 尝试从 msgContent 解析
  try {
    if (typeof item.msgContent === 'string') {
      const parsed = JSON.parse(item.msgContent);
      const fileSize = parsed.fileSize;
      
      // 如果 fileSize 是字符串（如 "678.46 KB"），需要解析回字节数
      if (typeof fileSize === 'string') {
        // 移除单位，提取数字
        const match = fileSize.match(/([\d.]+)\s*(KB|MB|GB|B)?/i);
        if (match) {
          const value = parseFloat(match[1]);
          const unit = (match[2] || 'B').toUpperCase();
          
          // 转换回字节
          switch (unit) {
            case 'GB':
              return value * 1024 * 1024 * 1024;
            case 'MB':
              return value * 1024 * 1024;
            case 'KB':
              return value * 1024;
            default:
              return value;
          }
        }
      }
      
      return fileSize || 0;
    }
  } catch (e) {
    // 解析失败，返回 0
  }
  return 0;
};

// 安全的格式化文件名
const safeFormatString = (str, length) => {
  if (!str) return '';
  return formatString(str, length);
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
  try {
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
        message: getI18nPath("articleInfoMissing") || "文章信息缺失",
      });
      return;
    }
    
    // 优先使用 articleId，如果没有则从 URL 中提取
    let finalArticleId = articleId;
    if (!finalArticleId && articleUrl) {
      // 从 URL 中提取 articleId，例如：http://xxx/articledetail/123456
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
      message: getI18nPath("openArticleFailed") || "打开文章失败",
    });
  }
};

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
    let groupListObj = await window.api.getGroupListOriginal()||[];
    const friendListObj = await window.api.getFriendListOriginal()||[];
    // 过滤掉群中被禁言的群
    groupListObj.forEach(e=>{
      e.data = e.data.filter(item=>item.userWordsState!==1)
    })
    friendList.value = [...friendListObj, ...groupListObj];
  } finally{
    pageLoading.value = false;
  }
};


initFriendList();


const emit = defineEmits(["update:forwardSessionShow", "submitForwardComplete"]);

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
  return props.forwardMsgList.some(item => 
    item.msgType !== 0 && // 排除文本消息
    item.msgType !== 2 && // 排除语音消息
    item.msgType !== 25 && // 排除引用消息（引用消息会转为文本）
    item.msgType !== 131 // 排除语音通话消息
    && item.msgType !== 71
  );
});

// 计算属性：判断是否有图片消息
const hasImageMessage = computed(() => {
  return props.forwardMsgList.some(item => item.msgType === 1);
});

// 计算属性：判断是否有视频消息
const hasVideoMessage = computed(() => {
  return props.forwardMsgList.some(item => item.msgType === 13);
});

// 获取第一个图片消息
const getFirstImageMessage = () => {
  return props.forwardMsgList.find(item => item.msgType === 1);
};

// 获取第一个视频消息
const getFirstVideoMessage = () => {
  return props.forwardMsgList.find(item => item.msgType === 13);
};

// 获取第一个文件消息
const getFirstFileMessage = () => {
  return props.forwardMsgList.find(item => item.msgType === 5);
};

// 获取第一个外链消息
const getFirstOutLinkMessage = () => {
  return props.forwardMsgList.find(item => item.msgType === 70);
};

// 获取第一个合并转发消息
const getFirstMergedMessage = () => {
  return props.forwardMsgList.find(item => item.msgType === 30);
};

// 获取第一个文章消息
const getFirstArticleMessage = () => {
  return props.forwardMsgList.find(item => item.msgType === 69);
};

// 处理预览点击 - 根据消息类型选择合适的预览方式
const handlePreviewClick = () => {
  // 如果是合并转发类型，直接调用合并转发预览
  if (forwardMsgType.value === FORWARD_MSG_TYPE.MERGED) {
    handlePreviewMergedForward();
    return;
  }
  
  // 优先级：图片 > 视频 > 合并转发消息 > 文件 > 外链 > 文章
  if (hasImageMessage.value) {
    handlePreviewImage(getFirstImageMessage());
  } else if (hasVideoMessage.value) {
    handlePreviewVideo(getFirstVideoMessage());
  } else if (props.forwardMsgList.some(item => item.msgType === 30)) {
    handlePreviewMergedForward();
  } else if (props.forwardMsgList.some(item => item.msgType === 5)) {
    const fileMsg = getFirstFileMessage();
    if (fileMsg) {
      handleFileClick(fileMsg);
    }
  } else if (props.forwardMsgList.some(item => item.msgType === 70)) {
    const outLinkMsg = getFirstOutLinkMessage();
    if (outLinkMsg) {
      handleOutLinkClick(outLinkMsg);
    }
  } else if (props.forwardMsgList.some(item => item.msgType === 69)) {
    const articleMsg = getFirstArticleMessage();
    if (articleMsg) {
      handleArticlePreview(articleMsg);
    }
  }
};

// 监听对话框显示状态，打开时聚焦搜索框
watch(
  () => props.forwardSessionShow,
  async (newValue, oldValue) => {
    if (newValue) {
      // 对话框打开时，重新加载最近转发用户
      await loadRecentForwardUsers();
      
      // 延迟聚焦搜索框
      setTimeout(() => {
        try {
          if (searchInputRef.value) {
            // Element Plus 输入框需要通过 input 属性访问原生输入框
            const inputElement =
              searchInputRef.value.input ||
              searchInputRef.value.$el?.querySelector("input");
            if (inputElement && inputElement.focus) {
              inputElement.focus();
            } 
          }
        } catch (error) {
          console.warn("聚焦搜索框失败:", error);
        }
      }, 200); // 增加延迟时间
    }
  },
  { immediate: true }
);

const parsedData = (item) => {
  try {
    if (item?.msgType == 25 || item?.msgType == 6 || item?.msgType == 2) {
      return JSON.parse(item?.msgContent);
    }
  } catch (e) {
    return item?.msgContent;
  }
};

const getParseDataProp = (item,prop) => {
  return parsedData(item)[prop];
}

const getUrl = async (localUrl) => {
  const message = await getImageBase64(localUrl);
  if (message.code == 200) {
    return message.data;
  } else {
    return "";
  }
};
const handlePreviewImage = async (item) => {
  if (!item || !item.localUrl) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview") ,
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
         message: getI18nPath("downloadPreview") ,
      });
    }
  } catch (e) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview") ,
    });
  }
};
const handlePreviewVideo = async (item) => {
  if (!item || !item.localUrl) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview") ,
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
         message: getI18nPath("downloadPreview") ,
      });
    }
  } catch (e) {
    createMessage({
      type: "warning",
      message: getI18nPath("downloadPreview") ,
    });
  }
};

// 获取视频缩略图URL
const getVideoImageUrl = (item) => {
  try {
    if (item.msgType === 13) {
      const msgContent = JSON.parse(item.msgContent);
      const result= msgContent.videoImageLocalUrl|| msgContent.videoImageUrl;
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
// const imgUrl = ref("");
// watchEffect(async () => {
//   if (props.picOriginalURL) {
//     imgUrl.value = props.picOriginalURL;
//   } else {
//     imgUrl.value = await getUrl(props.item.localUrl);
//   }
// });

const cancle = async () => {
  emit("update:forwardSessionShow", false);
  // 重置显示模式
  displayMode.value = 'recent';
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

// 返回最近聊天模式
const backToRecentChat = () => {
  displayMode.value = 'recent';
};

// 点击整行切换选中状态
function toggleItemCheck(item, index) {
  item.checkBox = !item.checkBox;
  checkChange(item, index);
}

// 点击复选框
function checkChange(val, i) {
  if (val.checkBox) {
    selectList.value.push(val);
  } else {
    // 使用 filter 替代 forEach + splice，避免索引问题
    selectList.value = selectList.value.filter((ele) => {
      if (val.userId && val.userId == ele.userId) {
        return false;
      }
      if (val.id && val.id == ele.id) {
        return false;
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
  // 提取 friendList 的数据
  const friends = friendList.value;
  // 遍历每个 friendList 项
  friends.forEach((ele) => {
    // 查找匹配的用户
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
    // 如果找到了匹配的用户
    if (matchedFriend) {
      matchedFriend.checkBox = false; // 取消选中
    }
  });
  // 更新 selectList，移除对应的项
  selectList.value = selectList.value.filter((_, index) => index !== i);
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

      if(props.forwardMsgList.length == 1 && props.forwardMsgList[0].msgType == 6){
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
    // 如果没有会话列表，使用默认排序（按名称排序）
    const result = fList.sort((a, b) => {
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
      if(props.forwardMsgList.length == 1 && props.forwardMsgList[0].msgType == 6){
        const userInfo = JSON.parse(props.forwardMsgList[0].msgContent);
        filteredData = filteredData.filter(ele => ele.userId != userInfo.userId);
      }

      return filteredData;
    })
    .reduce((p, c) => p.concat(c), []);

  return fList;
});

// 调用社区帖子转发统计接口
const callForwardCountApi = async () => {
  try {
    // 检查转发消息列表中是否包含文章类型（msgType 69）
    const articleMsg = props.forwardMsgList.find(msg => msg.msgType === 69);
    
    if (articleMsg) {
      // 解析文章内容获取 articleId
      let articleId = null;
      
      try {
        const parsedContent = typeof articleMsg.msgContent === 'string' 
          ? JSON.parse(articleMsg.msgContent) 
          : articleMsg.msgContent;
        
        articleId = parsedContent.articleId;
        
        // 如果没有直接的 articleId，尝试从 URL 中提取
        if (!articleId && parsedContent.content) {
          const match = parsedContent.content.match(/articledetail\/(\d+)/);
          if (match && match[1]) {
            articleId = match[1];
          }
        }
      } catch (e) {
        console.warn('解析文章内容失败:', e);
      }
      
      // 如果获取到 articleId，调用统计接口
      if (articleId) {
        await useAsyncData('countOfForwardToDialogue', { articleId });
      }
    }
  } catch (error) {
    console.warn('调用转发统计接口失败:', error);
    // 不阻断转发流程，只记录错误
  }
};

const submit = async () => {
  // 将选中的用户添加到最近转发列表
  selectList.value.forEach(user => {
    addToRecentForward(user);
  });
  
  // 调用社区帖子转发统计接口
  await callForwardCountApi();
  
 
  // 在发送转发前禁止自动滚动，避免在转发过程中当前会话被意外滚动
  chatStore.setSuppressForwardAutoScroll(true);
  try {
    // 收藏多选转发中使用
    if(forwardMsgType.value == FORWARD_MSG_TYPE.MULTI_ONE_BY_ONE){
    submitForwardMultiOneByOne();
    }else if (forwardMsgType.value == FORWARD_MSG_TYPE.MERGED) {
      submitForwardMerged();
    } else {
      submitForwardOneByOne();
    }
  } finally {
    // 发送完成后短延时恢复自动滚动
    setTimeout(() => {
      chatStore.setSuppressForwardAutoScroll(false);
    }, 800);
    emit('submitForwardComplete');
  }
};
const submitForwardMultiOneByOne = async () => {
  props.forwardMsgList.forEach(item=>{
  if(item.isMerged){
      sendForwardMerged(item.data);
   }else{
      sendForwardOneByOne(item.data);
   }
  })
  sendLeaveMessage()
  cancle(); 
  chatStore.setMultiSelect(false);
  createMessage(getI18nPath("forwardSuccess"))
};

const submitForwardOneByOne = async () => {
  sendForwardOneByOne(props.forwardMsgList);
  sendLeaveMessage()
  cancle(); 
  chatStore.setMultiSelect(false);
  createMessage(getI18nPath("forwardSuccess"))
};

const submitForwardMerged = async () => {
  sendForwardMerged(props.forwardMsgList);
  sendLeaveMessage()
  cancle();
  chatStore.setMultiSelect(false);
  createMessage(getI18nPath("forwardSuccess"))
};

const buildOriginAuthor = async (src, forceGenerate = false) => {
  const userInfo = await getState(`state.userInfo`).catch(() => ({}));
  // 收藏转发出来的消息不需要添加转发来源信息
  if (src.__skipOriginAuthor) return null;
  // 如果消息已经有 messageOriginAuthor 或 messageOrigin，直接返回它（保留原始转自信息）
  const originStr = src.messageOriginAuthor || src.messageOrigin;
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
  
  // 如果没有转自信息且不强制生成，则返回 null
  if (!forceGenerate) return null;

  // 如果强制生成（逐条转发场景），则根据消息发送者构建
  // 如果消息来自 SimiTalk 官方会话，转自为当前用户（是用户在转发官方消息）
  if (String(nowSession?.value?.thirdID) === 'system' && src.msgType === MESSAGE_TYPE.SYSTEM_FORWARD) {
    if (!userInfo?.id) return null;
    return {
      avatar: userInfo.userHeadUrl,
      name: userInfo.userNick || userInfo.userName || "",
      userId: userInfo.id,
    };
  }
  const isSelf = src.msgBelong === 0 || src.isSelf === true;
  if (isSelf) {
    if (!userInfo?.id) return null;
    return {
      avatar: userInfo.userHeadUrl,
      name: userInfo.userNick || userInfo.userName || "",
      userId: userInfo.id,
    };
  }
  
  // 增加对 src.user 的判断，适配从合并转发列表中提取的消息结构
  const user = src.user || {};
  const userId = src.userId ?? src.senderID ?? src.senderId ?? src.sendUserId ?? user._id ?? user.userId ?? user.id;
  const avatar = src.userHeadUrl ?? src.avatar ?? user.avatar ?? user.userHeadUrl ?? "";
  const name =
    src.markName ||
    src.userGroupNick ||
    src.userNick ||
    src.userName ||
    src.nickName ||
    user.userNick ||
    user.name ||
    user.userName ||
    "";
    
  if (!userId && !name && !avatar) return null;
  return { avatar, name, userId };
};

const sendForwardOneByOne = async (propsData) => {
  const messageManager = new MessageManager();
  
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
    const originAuthor = await buildOriginAuthor(messageList[i], true);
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
        data.msgContent =`[${getI18nPath('voiceMsg')}]`;
      }
      
      if (msgType === 131) {
        data.msgContent = getChatItemContent(data);
        data.msgType = 0;
      }

      if(msgType === 71){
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
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  const messageList = propsData.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  
  for (let i = 0; i < messageList.length; i++) {
    const item = messageList[i];
    const { msgType } = item;
    const originAuthor = await buildOriginAuthor(item);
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
    if (msgType === MESSAGE_TYPE.SYSTEM_FORWARD && nowSession?.value.thirdID === 'system') {
      data.userNick = geCollectI18nPath('systemForward');
      data.userHeadUrl = chatStore.systemNoticeConfig?.head_url || '';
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
  const finalMergedMsg = JSON.parse(JSON.stringify(sendForwardMessage));
  messageManager.sendMessage(finalMergedMsg);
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
// 转发消息类型
const forwardMsgType = computed(() => {
  return props.forwardType || chatStore.forwardMsgType;
});
// 合并转发消息 给组件展示使用
const mergedForwardMsg = ref(null);

// 辅助函数：解析文件大小（支持字符串格式如 "678.46 KB"）
const parseFileSize = (fileSize) => {
  if (typeof fileSize === 'number') return fileSize;
  
  if (typeof fileSize === 'string') {
    // 如果是字符串（如 "678.46 KB"），需要解析回字节数
    const match = fileSize.match(/([\d.]+)\s*(KB|MB|GB|B)?/i);
    if (match) {
      const value = parseFloat(match[1]);
      const unit = (match[2] || 'B').toUpperCase();
      
      // 转换回字节
      switch (unit) {
        case 'GB':
          return value * 1024 * 1024 * 1024;
        case 'MB':
          return value * 1024 * 1024;
        case 'KB':
          return value * 1024;
        default:
          return value;
      }
    }
  }
  
  return 0;
};

const getMergedForwardMsg = async () => {
  const messageList = props.forwardMsgList.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  const userInfo = await getState(`state.userInfo`);
  const msgList = [];
  
  for (let i = 0; i < messageList.length; i++) {
    const item = messageList[i];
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
      let userNick = item.userNick || "";
      let avatar = item.userHeadUrl ?? item.avatar
      if(item.msgType === MESSAGE_TYPE.SYSTEM_FORWARD && nowSession?.value.thirdID === 'system' ){
        userNick = geCollectI18nPath('systemForward');
        avatar = chatStore.systemNoticeConfig?.head_url || '';
      }
      // 别人发的
      user = {
        _id: item.userId ? item.userId : item.senderID,
        name: item.userName ?? item.nickName,
        avatar: avatar,
        userGroupNick: item.userGroupNick ?? "",
        userNick: userNick,
      };
    }
    
    const originAuthor = await buildOriginAuthor(item);
    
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
      messageOrigin: originAuthor ? JSON.stringify(originAuthor) : null,
    };
    
    // 为文件消息添加完整的数据结构
    if (item.msgType === 5) {
      // 尝试从 msgContent 解析文件信息
      let fileInfo = {};
      try {
        if (typeof item.msgContent === 'string') {
          fileInfo = JSON.parse(item.msgContent);
        } else if (item.msgContent) {
          fileInfo = item.msgContent;
        }
      } catch (e) {
        console.error('解析文件消息 msgContent 失败:', e);
      }
      
      // 解析文件大小（支持字符串格式）
      const rawFileSize = item.fileSize || fileInfo.fileSize || 0;
      const parsedFileSize = parseFileSize(rawFileSize);
      
      target.msgContentJson = {
        fileName: item.fileName || fileInfo.fileName || '',
        fileSize: parsedFileSize,
        fileType: item.fileType || fileInfo.fileType || '',
        fileState: item.fileState || fileInfo.fileState || 1,
        localUrl: item.localUrl || fileInfo.localUrl || '',
        percentage: item.percentage || fileInfo.percentage || 100,
        fileURL: item.fileURL || fileInfo.fileURL || '',
      };
      target.File = {
        uri: item.fileURL || fileInfo.fileURL || '',
        fileName: item.fileName || fileInfo.fileName || '',
        fileSize: parsedFileSize,
      };
      target.fileURL = item.fileURL || fileInfo.fileURL || '';
    }
    
    // 为图片消息添加数据
    if (item.msgType === 1) {
      target.localUrl = item.localUrl;
      target.originClientMsgID = item.clientMsgID || item.messageId;
      target.picSuffix = item.picSuffix;
      target.fileReduceUrl = item.picReduceURL;
      target.image = item.picOriginalURL;
      target.Image = {
        uri: item.picOriginalURL || item.localUrl,
        localUrl: item.localUrl,
      };
    }
    
    // 为视频消息添加数据
    if (item.msgType === 13) {
      const videoContent = item.msgContent ? JSON.parse(item.msgContent) : {};
      const videoImageUrl = videoContent.videoImageUrl || videoContent.videoImage || item.videoImageUrl || item.videoImage;
      const videoImageLocalUrl = videoContent.videoImageLocalUrl || item.videoImageLocalUrl;
      const videoURL = videoContent.videoURL || videoContent.fileURL || item.videoURL || item.fileURL;
      
      target.msgContentJson = {
        localUrl: item.localUrl,
        fileState: item.fileState || 1,
        percentage: item.percentage || 100,
        fileURL: videoURL,
        videoImageLocalUrl: videoImageLocalUrl,
        videoImageUrl: videoImageUrl,
      };
      target.originClientMsgID = item.clientMsgID || item.messageId;
      target.videoName = item.fileName || item.videoName || 'video';
      target.videoImage = videoImageUrl || ''; // 添加 videoImage 字段用于下载封面，确保不为 undefined
      target.videoImageLocalUrl = videoImageLocalUrl || ''; // 添加本地封面路径，确保不为 undefined
      target.Video = {
        uri: videoURL,
        localUrl: item.localUrl,
        videoImageUrl: videoImageUrl,
        videoImageLocalUrl: videoImageLocalUrl,
      };
    }
    
    // 为外链消息添加数据 (msgType 70)
    if (item.msgType === 70) {
      // linkContent 字段包含外链的详细信息
      target.linkContent = item.msgContent || item.linkContent;
    }

    if(item.msgType === 71){
      target.msgContent = item.msgContent;
      target.simiOfficialContent = item.msgContent;
    }
    
    // 为文章消息添加数据 (msgType 69)
    if (item.msgType === 69) {
      // 文章消息需要 msgContent、thumbnailImagesPreview 等字段
      target.msgContent = item.msgContent;
      target.linkContent = item.msgContent; // 也添加 linkContent 以便解析
      target.thumbnailImagesPreview = item.thumbnailImagesPreview || [];
      target.contentPreview = item.contentPreview;
      target.content = item.content;
    }
    
    msgList.push(target);
  }
  const forwardMsg = {
    objectType: "1",
    msgType: 30,
    msgContent: JSON.stringify(msgList),
  };
  return forwardMsg;
};

onMounted(async () => {
  mergedForwardMsg.value = await getMergedForwardMsg();
  await loadRecentForwardUsers();
  // 延迟检查滚动按钮状态，确保 DOM 已渲染
  nextTick(() => {
    setTimeout(checkScrollButtons, 100);
  });
});

// 监听最近转发用户列表变化，更新滚动按钮状态
watch(recentForwardUsers, () => {
  nextTick(() => {
    setTimeout(checkScrollButtons, 100);
  });
}, { deep: true });
</script>

<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.friendBox {
  border-radius: 12px;
}
.markNameClass {
  color: #000;
  padding-bottom: 2px;
}

// authBadge 组件样式 - 边框宽度跟随昵称长度
:deep(.auth-container) {
  display: inline-flex !important;
  width: auto !important;
  margin-left: 5px;
  max-width: 165px;
  
  .nickname {
    white-space: nowrap !important;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.deleicon{
  margin-left: auto;
}
.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  height: 500px;
}

.contentFrientList {
  width: 45%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
  display: flex;
  flex-direction: column;
  padding: 30px 15px 30px 15px;
}
//最近转发样式
.recentForward{ //整体
  width: 100%;
}
.recentForwardTitle{ //标题
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
  
  .recentTitle {
    font-size: 16px;
    color: #1a1a1a;
    font-weight: 500;
  }
  
  .recentDelete {
    font-size: 14px;
    color: #5B6B92;
    cursor: pointer;
  }
}
.recentForwardContainer {
  position: relative;
  width: 100%;
}

.scroll-button {
  position: absolute;
  top: 42%;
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

.recentForwardItem{ //最近转发item
  display: flex;
  gap: 0px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 8px 0;
  scroll-behavior: smooth;
  
  /* 完全隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE 10+ */

  &::-webkit-scrollbar {
    display: none; /* Chrome, Safari, Opera */
  }
  
  .recent-user-item {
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
    
    // &:hover {
    //   background-color: #f5f7fa;
    // }
    
    .recent-user-avatar {
      position: relative;
      width: 40px;
      height: 40px;
      margin-bottom: 4px;
      overflow: visible;
      
      // 头像图片容器需要圆角裁剪
      :deep(.el-image),
      :deep(img) {
        border-radius: 12px;
      }
      
      .recent-user-check-icon {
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
        
        img {
          width: 100%;
          height: 100%;
          display: block;
        }
        
        // 移除模式下的悬停效果
        &:hover img {
          transform: scale(1.1);
          transition: transform 0.2s ease;
        }
      }
    }
    
    .recent-user-name {
      font-size: 12px;
      text-align: center;
      max-width: 60px;
      width: 60px;
      
      // authBadge 组件样式覆盖
      :deep(.auth-container) {
        display: flex !important;
        width: 100% !important;
        max-width: 60px;
        justify-content: center;
        align-items: center;
        flex-direction: column;
        
        .nickname {
          font-size: 12px !important;
          color: #606266 !important;
          white-space: nowrap !important;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 100%;
          text-align: center;
        }
        
        .auth-badge {
          display: none !important; // 隐藏认证图标，节省空间
        }
      }
    }
  }
}

.recentChat{
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 8px;
}
   .goChat{
    font-size: 14px;
    color: #5B6B92;
    cursor: pointer;
  }
  .recentChatList{
    color: #1a1a1a;
    font-size: 16px;
    font-weight: 500;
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

.contentList {
  /* margin: 35px 0; */
  /* display: flex; */
  /* align-items: center; */

  img {
    width: 30px;
    height: 30px;
    border-radius: 20px;
  }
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
  // margin-top: 12px;
  align-items: center;
  max-width: 100%;
  /* 确保不超出父容器 */
  overflow: hidden;
  padding: 8px 10px;
  border-radius: 8px;
  transition: background-color 0.2s ease;
  cursor: pointer;

  &:hover {
    background-color: #eaeaea;
  }

  /* 隐藏超出部分 */
  span {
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
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
  width: 100%;
}

.frientListArr {
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
  // background-color: #f7f7f7;

  .scroller {
    height: 100%;

    // 优化虚拟滚动的性能
    :deep(.vue-recycle-scroller__item-wrapper) {
      overflow: visible;
    }

    :deep(.vue-recycle-scroller__item-view) {
      overflow: visible;
    }
  }
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  // border-left: solid 1px #d6d6d6;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  padding: 30px 20px 20px 20px;
  border-radius: 0px 12px 12px 0;

  .selectTitle {
    padding-bottom: 20px;
    color: #000;
  }

  .frientListArr {
    height: 150px;
    overflow-x: hidden;
    overflow-y: auto;
  }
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

  .sessionMsgContent {
    line-height: 1.5;
    /* 确保文本在一行内显示 */
    overflow: hidden;
    /* 隐藏超出div范围的文本 */
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    /* 超出的文本部分显示为点点点 */
  }
}

.notice {
  margin-bottom: 10px;
  max-height: 300px;
  overflow-y: scroll;
}

.contentClass {
  margin-top: 10px;
  // padding: 10px 0;
  min-height: 30px;
  border-top: solid 1px #ffffff;
}
.image-content {
  text-align: center;
  
  .media-container {
    display: inline-block;
    padding: 0;
    background-color: transparent;
    border-radius: 12px;
    border: 2px solid #3d8af5;
    overflow: hidden;
  }
  
  .el-image {
    border: none;
    padding: 0;
    border-radius: 10px;
  }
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

  .content-file-info {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    margin-right: 20px;
    
    .filename {
      font-size: calc(var(--global-font-size) * 0.9375);
      color: #191919;
      line-height: 20px;
      margin-bottom: 10px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: break-spaces;
    }

    .filesize {
      font-size: var(--global-font-size);
      color: #b2b2b2;
    }
  }

  .img-filetype {
    width: 35px;
    height: 46px;
    position: relative;
    cursor: pointer;
    flex-shrink: 0;
    
    img {
      width: 100%;
      height: 100%;
    }
  }
}

.video-content {
  text-align: center;
  margin-top: 10px;
  
  .media-container {
    display: inline-block;
    padding: 8px;
    background-color: #f5f5f5;
    border-radius: 8px;
    border: 1px solid #e4e4e4;
  }
  
  .video-thumbnail {
    position: relative;
    display: inline-block;
    
    .video-play-icon {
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
      
      .el-icon {
        color: white;
        font-size: 20px;
      }
    }
  }
  
  .video-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 120px;
    height: 90px;
    background-color: #f5f5f5;
    border-radius: 4px;
    margin: 0 auto;
    
    .video-icon {
      font-size: 24px;
      color: #999;
      margin-bottom: 8px;
    }
    
    span {
      font-size: 12px;
      color: #666;
    }
  }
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
  // overflow-y: auto; 取消上下滑动，长图也可正常展示。增加了最大高度。
  // margin-bottom: 10px;
  &.forward-msg-list-system {
    max-height: 200px;
  }
}

.messageInput {
  // margin-top: 10px;
  padding: 10px 0;
}

:deep(.forward-message) {
  padding: 10px;
  width: 220px;
  // margin-bottom: 10px;
}
:deep(.el-checkbox__inner) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important; /* 设置为圆形 */
  border: 1px solid #b0b0b0;
}
.forwardMessageClass{
  border: #f2f2f2 solid 1px;
  margin-top: 10px;
}

.userInfoCard{
  width: 200px;
  border: #eaeaea solid 1px;
  border-radius: 10px;
  padding: 10px;
  margin: 0 auto;
  .card-content{
    display: flex;
  }
  .card-header{
    width: 40px;
    height: 40px;
    border-radius: 13px;
    overflow: hidden;
    min-width: 40px;
    img{
      width: 100%;
      height: 100%;
    }
  }
  .card-body{
    margin-left: 10px;
    color: #999;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    .card-title{
      color: #000;
      font-size: 16px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 160px;
    }
    .card-id{
      font-size: 14px;
      color: #999;
    }
    .card-name{
      font-size: 16px;
      font-weight: bold;
    }
  }
  .card-footer{
    font-size: 14px;
    color: #999;
    text-align: left;
    margin-top: 10px;
    border-top: #eaeaea solid 1px;
    padding-top: 10px;
  }
}
</style>
<style>
.forward .el-dialog {
  background-color: #f7f7f7;
  padding: 0;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}
.forward :deep(.el-dialog__header) {
  padding: 0 !important;
}

/* 备用方案，增加更高的优先级 */
.forward :deep(.el-dialog .el-dialog__header) {
  padding: 0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
.header-box .el-image {
  border-radius: 20px;
}

.forward {
  :deep(.el-dialog) {
    background: #c8c8c8 !important;
    padding: 0;
  }
  
  :deep(.el-dialog__header) {
    padding: 0 !important;
    margin: 0 !important;
  }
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

/* 强制设置 dialog header 的 padding */
.forward .el-dialog .el-dialog__header {
  padding: 0 !important;
  margin: 0 !important;
}

/* 搜索图标样式 */
.search-icon {
  color: #909399;
  font-size: 16px;
}
.preview-btn{
  color: #000;
  text-align: center;
  cursor: pointer;
  margin-top: 20px;
  span{
    color: #000;
    font-size: calc(var(--el-font-size-base) *.8);
    text-align: center;
    margin-top: 20px;
    cursor: pointer;
  }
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
  min-width: 220px;
  background-color: #fff;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid #e4e7ed;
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
  
  .sys-forward-content {
    padding: 12px;
    padding-bottom: 8px;
  }
  
  .sys-forward-title {
    font-size: 14px;
    font-weight: 500;
    color: #333;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .sys-forward-mainBody {
    font-size: 13px;
    color: #666;
    line-height: 1.5;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .sys-forward-images, .sys-forward-videos {
    position: relative;
    border-radius: 8px;
    overflow: hidden;
    height: 100px;
    width: 100%;
    
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    
    .image-count {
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
      
      .el-icon {
        font-size: 14px;
      }
    }
    
    .mask {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      
      .el-icon {
        font-size: 36px;
        color: #fff;
      }
    }
  }
  
  .sys-forward-info {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 12px;
    border-top: 1px solid #f0f0f0;
    
    .brand-icon {
      width: 18px;
      height: 18px;
      border-radius: 4px;
    }
    
    .brand-name {
      font-size: 12px;
      color: #999;
    }
  }
}
</style>

