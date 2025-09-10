<template>
    <div class="chat-messages-preview">
        <div class="preview-header">
            <h2>{{ chatTitle }}</h2>
        </div>

        <div class="hebing-messages">
            <div v-if="messages.length === 0" class="empty-state">
                <p>暂无聊天记录</p>
            </div>
            <template v-else>
                <div v-for="(msg, index) in messages" :key="index" class="message-item">
                    <div class="message-header-left" v-if="!isSameUserAsPrevious(index)">
                        <CommonAvatarImage class="message-header-left_img" :url="msg.user.avatar"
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
                            @contextmenu.prevent="(e) => handleContextMenu(e, msg)">
                            <!-- 文本 -->
                            <TextHebingMsg :msg="msg" v-if="msg.messageType == 0" />
                            <!-- 图片 -->
                            <ImgHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 1" />
                            <!-- 视频 -->
                            <VideoHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 13" />
                            <!-- 语音 -->
                            <VoiceHebingMsg :msg="msg" v-else-if="msg.messageType == 2" />
                            <!-- 文件 -->
                            <FileHebingMsg :msg="msg" :collectId="collectId" v-else-if="msg.messageType == 5" />
                            <!-- 文章 -->
                            <ArticleHebingMsg :msg="msg" v-else-if="msg.messageType == 69" />
                            <!-- 语音通话 -->
                            <VoiceCallHebingMsg :msg="msg" v-else-if="msg.messageType == 131" />
                            <!-- 外部转发 -->
                            <OutLinkHebingMsg :msg="msg" v-else-if="msg.messageType == 70" />
                            <div v-else class="noSupportMsgType">{{ getI18nPath('noSupportMsgType') }}</div>
                        </div>
                    </div>
                </div>
            </template>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRoute } from "vue-router";
import {
    TextHebingMsg, ImgHebingMsg, VideoHebingMsg, VoiceHebingMsg, FileHebingMsg,
    VoiceCallHebingMsg, ArticleHebingMsg, OutLinkHebingMsg
} from "@/components/collect/HeBingMessage/index";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { chatFormatTimestamp } from "@/common/utils";

const route = useRoute();
const { ipcRenderer } = window.electron;

// 响应式数据
const messages = ref([]);
const chatTitle = ref('');// 
const collectId = ref('');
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

// 加载聊天消息
const loadChatMessages = async (chatId) => {
    try {
        const result = await ipcRenderer.invoke('get-collected-chat-messages', chatId);
        if (result && result.messages) {
            messages.value = result.messages;
            console.log('加载的聊天记录:', result.messages);
        }
    } catch (error) {
        console.error('加载聊天记录失败:', error);
    }
};

// 判断是否是同一用户的连续消息
const isSameUserAsPrevious = (currentIndex) => {
    if (currentIndex === 0) return false;
    const currentMsg = messages.value[currentIndex];
    const previousMsg = messages.value[currentIndex - 1];
    return (currentMsg.user?.name || currentMsg.user?.userNick) === (previousMsg.user?.name || previousMsg.user?.userNick);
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

.empty-state {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 200px;

    p {
        color: #999;
        font-size: 16px;
    }
}
</style>