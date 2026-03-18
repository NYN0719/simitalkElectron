<template>
    <div class="chat-messages-preview">
        <div class="preview-header">
            <h2>{{ chatTitle }}</h2>
        </div>

        <div class="hebing-messages" v-loading="loading" v-custom-scroll>
            <template v-if="messages.length">
                <div v-for="(msg, index) in messages" :key="index" class="message-item">
                    <div class="message-header-left" v-if="!isSameUserAsPrevious(index)">
                        <img class="message-header-left_img" v-if="msg.messageType==71" :src="msg.user.avatar" alt="">
                        <CommonAvatarImage v-else class="message-header-left_img" :url="msg.user.avatar"
                            :name="`user-${msg.user._id}`" />
                    </div>
                    <div class="message-header-left-placeholder" v-else></div>
                    <div class="message-header-right">
                        <div class="message-header-right_top">
                            <div class="user-name">
                                {{ msg.user.userNick || '' }}
                            </div>
                            <div class="user-time">{{ chatFormatTimestamp(msg.createdAt) }}</div>
                        </div>
                        <div class="message-header-right_bot"
                            @contextmenu.prevent="(e) => handleContextMenu(e, msg)"
                           >
                            <!-- 转自信息 -->
                            <div v-if="msg.originAuthor" class="hebing-origin">
                                <span class="hebing-origin-label">转自:</span>
                                <div class="hebing-origin-avatar">
                                    <AvatarImage
                                        :src="msg.originAuthor.avatar"
                                        :name="`origin-${msg.originAuthor.userId || msg.originAuthor.id}`"
                                    />
                                </div>
                                <span class="hebing-origin-name">{{ formatOriginName(msg.originAuthor.name || msg.originAuthor.userNick) }}</span>
                            </div>
                            <!-- 文本 -->
                            <TextHebingMsg :msg="msg" v-if="msg.messageType == 0" />
                            <!-- 图片 -->
                            <ImgHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 1" />
                            <!-- 视频 -->
                            <VideoHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 13" />
                            <!-- 语音 -->
                            <VoiceHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 2" />
                            <!-- 文件 -->
                            <FileHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 5" />
                            <!-- 文章 -->
                            <ArticleHebingMsg :msg="msg" v-else-if="msg.messageType == 69" />
                            <!-- 语音通话 -->
                            <VoiceCallHebingMsg :msg="msg" v-else-if="msg.messageType == 131" />
                            <!-- 外部转发 -->
                            <OutLinkHebingMsg :msg="msg" v-else-if="msg.messageType == 70" />
                            <!-- 系统公告 -->
                            <SystemNoticeHebingMsg :msg="msg" v-else-if="msg.messageType == 71" />
                            <div v-else class="noSupportMsgType">{{ getI18nPath('noSupportMsgType') }}</div>
                        </div>
                    </div>
                </div>
            </template>
        </div>
        
        <!-- 统一的上下文菜单 -->
        <contextMenuPreview
            ref="contextMenuRef"
            :currentContextContent="currentContextContent"
            :selectedText="selectedText"
        />
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import {
    TextHebingMsg, ImgHebingMsg, VideoHebingMsg, VoiceHebingMsg, FileHebingMsg,
    VoiceCallHebingMsg, ArticleHebingMsg, OutLinkHebingMsg, SystemNoticeHebingMsg
} from "@/components/collect/HeBingMessage/index";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import AvatarImage from "@/components/AvatarImage.vue";
import contextMenuPreview from "@/components/message/contextMenuPreview.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { chatFormatTimestamp } from "@/common/utils";
import { createMessage } from '@/common/plugins/globalMessage'

const route = useRoute();
const { ipcRenderer } = window.electron;

// 响应式数据
const messages = ref([]);
const chatTitle = ref('');// 
const collectId = ref('');
// 右键菜单相关
const contextMenuRef = ref(null);
const currentContextContent = ref({});
const selectedText = ref('');
// 从路由参数获取数据
onMounted(async () => {
    const { chatId, title } = route.query;
    chatTitle.value = title
    collectId.value = chatId
    // 加载聊天记录数据
    await loadChatMessages(chatId);
    ipcRenderer.on("update-window-url", async (_, query) => {
        const queryObj = Object.fromEntries(new URLSearchParams(query));
        collectId.value = queryObj.chatId;
        messages.value = []
        await loadChatMessages(queryObj.chatId);
    });
    ipcRenderer.on('updateCollectData',(event,params)=>{
        if(params.collectId !== collectId.value) return;
        loadChatMessages(params.collectId);
    })
});

const loading = ref(false)
// 加载聊天消息
const loadChatMessages = async (chatId) => {
    try {
        loading.value = true
        const result = await ipcRenderer.invoke('get-collected-chat-messages', chatId);
        if (result && result.messages) {
            messages.value = result.messages.map((msg) => {
                let originAuthor = null;
                const originStr = msg.messageOrigin || msg.messageOriginAuthor
                    || msg.messageBody?.messageOriginAuthor || msg.messageBody?.messageOrigin;
                if (originStr) {
                    if (typeof originStr === "object") {
                        originAuthor = originStr;
                    } else {
                        try {
                            originAuthor = JSON.parse(originStr);
                        } catch (e) {
                            console.error("Parse messageOrigin error:", e);
                        }
                    }
                }
                return { ...msg, originAuthor };
            });
            // console.log('加载的聊天记录:', result.messages);
        }
    } catch (error) {
        console.error('加载聊天记录失败:', error);
    } finally{
        loading.value = false
    }
};

// 判断是否是同一用户的连续消息
const isSameUserAsPrevious = (currentIndex) => {
    if (currentIndex === 0) return false;
    const currentMsg = messages.value[currentIndex];
    const previousMsg = messages.value[currentIndex - 1];
    return (currentMsg.user?.name || currentMsg.user?.userNick) === (previousMsg.user?.name || previousMsg.user?.userNick);
};

const formatOriginName = (name) => {
    if (!name) return "";
    const nameStr = String(name);
    if (nameStr.length > 8) {
        return nameStr.substring(0, 8) + "...";
    }
    return nameStr;
};

// 处理右键菜单
const handleContextMenu = (event, msg) => {
  // 检测是否有选中文本
  const selection = window.getSelection();
  const selectedTextValue = selection.toString().trim();
  selectedText.value = selectedTextValue;
  
  // 设置当前消息内容，让菜单组件根据消息类型决定显示哪些菜单项
  currentContextContent.value = msg;
  
  // 对于所有消息类型都显示菜单（菜单组件内部会根据消息类型决定显示哪些选项）
  contextMenuRef.value?.show(event.clientX, event.clientY);
};

// 点击其他地方关闭菜单
const handleClickOutside = (event) => {
  // 检查点击是否在菜单外部
  if (contextMenuRef.value && typeof contextMenuRef.value.hide === "function") {
    // 调用菜单组件的hide方法
    contextMenuRef.value.hide();
  }
};

onMounted(() => {
  document.removeEventListener("click", handleLinkClick);
  document.addEventListener("click", handleLinkClick);
  document.addEventListener("click", handleClickOutside);
})

onBeforeUnmount(() => {
  document.removeEventListener("click", handleLinkClick);
  document.removeEventListener("click", handleClickOutside);
});
// 处理链接点击的函数
const handleLinkClick = async (event) => {
  // 检查点击的元素是否是我们的链接
  if (event.target.classList.contains("message-link")) {
    // 阻止默认行为
    event.preventDefault();
    event.stopPropagation();

    // 获取存储在data-url属性中的URL
    const url = event.target.getAttribute("data-url");

    try {
      // 验证URL
      new URL(url);
      // 使用一个标志变量防止重复打开
      if (!window._isOpeningLink) {
        window._isOpeningLink = true;
        // 使用electron的shell模块打开链接
        window.api.openExternal(url).finally(() => {
          // 操作完成后重置标志
          setTimeout(() => {
            window._isOpeningLink = false;
          }, 1000); // 设置一个延迟，防止快速点击
        });
      }
    } catch (e) {
      console.error("无效的URL:", url);
      createMessage(getI18nPath('invalidLink'));
    }
  }
};
</script>

<style scoped lang="less">
.chat-messages-preview {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: #F3F3F3;
}

.preview-header {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 10px 20px;
    border-bottom: 1px solid #eee;
    background: #fff;
    app-region: drag;

    h2 {
        margin: 0;
        font-size: 16px;
        font-weight: 500;
        color: #333;
    }

    .close-btn {
        background: none;
        border: none;
        font-size: 24px;
        color: #999;
        cursor: pointer;
        padding: 0;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;

        &:hover {
            background: #f5f5f5;
            color: #666;
        }
    }
}


.hebing-messages {
    height: 100%;
    flex: 1;
    overflow-y: auto;
    padding: 0 20px;

    .message-item {
        padding: 8px 0;
        display: flex;
    }
}

.message-header-left {
    width: 40px;
    height: 40px;
    margin-right: 10px;
    flex-shrink: 0;

    .message-header-left_img {
        width: 40px;
        height: 40px;
        border-radius: 10px;

        img {
            width: 100%;
            height: 100%;
            border-radius: 10px;
        }
    }

    .avatar-placeholder {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: #4CAF50;
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 14px;
    }
}

.message-header-left-placeholder {
    width: 40px;
    margin-right: 10px;
    flex-shrink: 0;
}

.message-header-right {
    display: flex;
    flex-direction: column;
    flex: 1;
    border-bottom: 1px #e7e7e7 solid;
}

.message-header-right_top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 400;
    font-size: 14px;
    color: #aaaaaa;
    margin-bottom: 4px;
}

.message-header-right_bot {
    padding-bottom: 8px;
}

.text-message {
    color: #333;
    font-size: 14px;
    line-height: 1.6;
    word-break: break-all;
}

.media-message {
    color: #666;
    font-size: 14px;
    font-style: italic;
}

.hebing-origin {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #999;
    margin: 8px 0 4px;

    .hebing-origin-label {
        flex-shrink: 0;
    }

    .hebing-origin-avatar {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        overflow: hidden;
        flex-shrink: 0;
        cursor: pointer;

        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }

    .hebing-origin-name {
        color: #3d8af5;
        font-weight: 500;
        cursor: pointer;

        &:hover {
            text-decoration: underline;
        }
    }
}

</style>