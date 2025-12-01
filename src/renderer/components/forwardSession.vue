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
          <div style="margin: 10px 0 ; color: #000;"> {{ getI18nPath('recentlyChat') }}</div>
          <div class="frientListArr">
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
                    <img
                      :src="`file://${item.localUrl}`"
                      fit="cover"
                      style="width: 120px; height: 120px; object-fit: contain; cursor: pointer"
                      @click="handlePreviewImage(item)"
                    />
                  </div>
                  <div v-if="item.msgType == 2" class="contentClass">
                    {{ getI18nPath("voiceMsg") }}
                  </div>
                  <div v-if="item.msgType == 13" class="contentClass video-content" @click="handlePreviewVideo(item)" style="cursor: pointer;">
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
                  <div v-if="item.msgType == 5" class="contentClass">
                    {{ item.fileName }} {{ getI18nPath("file") }}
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
                    {{ getI18nPath("outLink") }}
                  </div>
                </div>
              </div>
            </div>
            <!-- 逐条转发 -->
            <div v-if="forwardMsgType == FORWARD_MSG_TYPE.ONE_BY_ONE">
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
                  />
                </div>
              </div>
            </div>
            <div v-if="shouldShowPreviewBtn" class="preview-btn">
              <span v-if="hasImageMessage" @click="handlePreviewImage(getFirstImageMessage())">
                {{getI18nPath('preview')}}
              </span>
              <span v-else-if="hasVideoMessage" @click="handlePreviewVideo(getFirstVideoMessage())">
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
import { Search, CircleClose, VideoPlay } from "@element-plus/icons-vue";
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
import { PREVIEW_SOURCE } from "@/constants/index";
import { getChatItemContent } from "@/common/utils/index";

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
// 获取当前会话列表
const sessionList = ref(props.sessionListData.length > 0 ? props.sessionListData : chatStore.sessionList);
const selectedListRef = ref(null);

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


initFriendList();

const emit = defineEmits(["update:forwardSessionShow", "submitForwardComplete"]);

// 计算属性：判断是否应该显示预览按钮
const shouldShowPreviewBtn = computed(() => {
  // 检查转发消息列表中是否有图片或视频消息
  return props.forwardMsgList.some(item => 
    item.msgType === 1 || item.msgType === 13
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

// 监听对话框显示状态，打开时聚焦搜索框
watch(
  () => props.forwardSessionShow,
  (newValue, oldValue) => {
    if (newValue) {
      // 对话框打开时，延迟聚焦搜索框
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
  if (!item || !item.localUrl) return;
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
    }
  } catch (e) {}
};
const handlePreviewVideo = async (item) => {
  if (!item || !item.localUrl) return;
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
    }
  } catch (e) {}
};

// 获取视频缩略图URL
const getVideoImageUrl = (item) => {
  try {
    if (item.msgType === 13) {
      const msgContent = JSON.parse(item.msgContent);
      return msgContent.videoImageLocalUrl || msgContent.videoImageUrl;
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
    selectList.value.forEach((ele, index) => {
      if (
        (val.userId && val.userId == ele.userId) ||
        (val.id && val.id == ele.id)
      ) {
        selectList.value.splice(index, 1);
      }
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
const submit = async () => {
  if (forwardMsgType.value == FORWARD_MSG_TYPE.MERGED) {
    submitForwardMerged();
  } else {
    submitForwardOneByOne();
  }
  emit('submitForwardComplete')
};
const submitForwardOneByOne = async () => {
  const messageManager = new MessageManager();
  
  //获取转发消息
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  // 使用独立副本，避免修改 props
  const messageList = JSON.parse(JSON.stringify(props.forwardMsgList));
  for (let i = 0; i < messageList.length; i++) {
    const { msgContent, msgType, localUrl } = messageList[i];
    // 获取转发消息的类型和内容
    sendForwardMessage.messageList.push([]);
    selectList.value.forEach((ele, index) => {
      // 判断是群还是好友聊天
      const data = {
        msgType,
        msgContent,
        localUrl,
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
      
      
      const message = messageManager.getMessage(data);
      sendForwardMessage.messageList[i].push(message);
    });
  }
  //发送消息（逐条转发）
  messageManager.sendMessage(sendForwardMessage);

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
  cancle();
  chatStore.setMultiSelect(false);
  ElMessage({
    type: "success",
    message: getI18nPath("forwardSuccess"),
  });
};

const submitForwardMerged = async () => {
  const messageManager = new MessageManager();
  const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
  const messageList = props.forwardMsgList.sort(
    (a, b) => a.msgTime - b.msgTime
  );
  messageList.forEach((item) => {
    const { msgType } = item;
    const data = {
      ...item,
    };

    if (msgType === MESSAGE_TYPE.QUOTE) {
      data.msgType = 0;
      data.msgContent = JSON.parse(data.msgContent).text;
    }
    sendForwardMessage.messageList.push(data);
  });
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
  // 单独发送留言
  const trimmedLeaveMessage = (leaveMessage && leaveMessage.value)
    ? normalizeBlank(leaveMessage.value)
    : "";
  if (trimmedLeaveMessage) {
    //  单独发送
    const messageManager = new MessageManager();
    //获取转发消息
    const sendForwardMessage = messageManager.getMessage({ msgType: 30 });
    // 获取转发消息的类型和内容
    sendForwardMessage.messageList.push([]);
    selectList.value.forEach((ele, index) => {
      // 判断是群还是好友聊天
      const data = {
        msgType: 0,
        msgContent: trimmedLeaveMessage,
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
      const message = messageManager.getMessage(data);
      sendForwardMessage.messageList[0].push(message);
    });
    messageManager.sendMessage(sendForwardMessage);
  }
  // 清空留言
  leaveMessage.value = "";
  cancle();
  chatStore.setMultiSelect(false);
  ElMessage({
    type: "success",
    message: getI18nPath("forwardSuccess"),
  });
};
// 转发消息类型
const forwardMsgType = computed(() => {
  return props.forwardType || chatStore.forwardMsgType;
});
// 合并转发消息 给组件展示使用
const mergedForwardMsg = ref(null);
const getMergedForwardMsg = async () => {
  const messageList = props.forwardMsgList.sort(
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
      messageType: item.msgType,
      text: item.msgType === 0 ? item.msgContent : "",
      user,
      quoteData: item.quoteData ? JSON.stringify(item.quoteData) : null,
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

onMounted(async () => {
  mergedForwardMsg.value = await getMergedForwardMsg();
});
</script>

<style scoped lang="less">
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
  padding: 10px 0;
  min-height: 30px;
  border-top: solid 1px #ffffff;
}
.image-content {
  text-align: center;
  .el-image {
    border: 1px solid #e4e4e4;
    padding: 10px;
    border-radius: 5px;
  }
}

.video-content {
  text-align: center;
  margin-top: 0px;
  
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
  margin-bottom: 10px;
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
  margin-top: 20px;
  cursor: pointer;
  span{
    color: #000;
    font-size: calc(var(--el-font-size-base) *.8);
    text-align: center;
    margin-top: 20px;
    cursor: pointer;
  }
}
</style>
