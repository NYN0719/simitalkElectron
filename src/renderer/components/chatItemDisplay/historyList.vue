<template>

<div v-for="item in data" :key="item.id">
    <SystemNoticeNode v-if="
        item.msgType === MESSAGE_TYPE.REVOKE
        || item.msgType === MESSAGE_TYPE.REVOKE_MANAGER
        || item.msgType === MESSAGE_TYPE.CHANGEDGROUPNAME
        || item.msgType === MESSAGE_TYPE.ADDGROUP
        || item.msgType === MESSAGE_TYPE.INFORMEXITGROUP
        || item.msgType === MESSAGE_TYPE.EXITGROUP
        || item.msgType === MESSAGE_TYPE.USERMUTE
        || item.msgType === MESSAGE_TYPE.BANADMIN
        || item.msgType === MESSAGE_TYPE.INTOGROUP
        || item.msgType === MESSAGE_TYPE.GROUPTRANSFER
        || item.msgType === MESSAGE_TYPE.PIN_MESSAGE
        " 
        :chatItem="item" 
    />
    <div v-else class="chatItem" :id="item.clientMsgID">
        <CommonAvatar :url="item.userHeadUrl" :name="`user-${item.senderID}`" class="avatar" />
        <div class="content">
            <div class="userNick">
                <span v-if="item.senderID !== userInfo.id">{{ item.showName || item.senderUserMarkName || item.senderUserNick }}</span>
                <span v-else>{{ userInfo.userNick }}</span>
            </div>
            <div class="message">
                <TextNode v-if="item.msgType === MESSAGE_TYPE.TEXT" :chatItem="item" />
                <ImageNode v-else-if="item.msgType === MESSAGE_TYPE.IMAGE" :chatItem="item" />
                <VideoNode v-else-if="item.msgType === MESSAGE_TYPE.VIDEO" :chatItem="item" />
                <FileNode v-else-if="item.msgType === MESSAGE_TYPE.FILE" :chatItem="item" />
                <VoiceNode v-else-if="item.msgType === MESSAGE_TYPE.VOICE" :chatItem="item" />
                <CardNode v-else-if="item.msgType === MESSAGE_TYPE.CARD" :chatItem="item" />
                <ArticleNode v-else-if="item.msgType === MESSAGE_TYPE.ARTICLE" :chatItem="item" />
                <ForwardNode v-else-if="item.msgType === MESSAGE_TYPE.FORWARD" :chatItem="item" />
                <QuoteNode v-else-if="item.msgType === MESSAGE_TYPE.QUOTE" :chatItem="item" />
                <CallNode v-else-if="item.msgType === MESSAGE_TYPE.VOICECALL" :chatItem="item" />
                <LinkNode v-else-if="item.msgType === MESSAGE_TYPE.OUTLINK" :chatItem="item" />
                <SystemForwardNode v-else-if="item.msgType === MESSAGE_TYPE.SYSTEM_FORWARD" :chatItem="item" />
                <div v-else class="unsupported-message-type">
                    {{ getI18nPath('noSupportMsgView') }} ({{ item.msgType }})
                </div>
            </div>        
        </div>
        <div class="right-section">
            <div class="date" :id="item.msgTime">{{ formatDate(item.msgTime) }}</div>
            <div class="locate-btn" @click="locateToChat(item)">定位到聊天位置</div>
        </div>
    </div>
</div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { dayjs } from "element-plus";
import CommonAvatar from "@/components/commonAvatarImage.vue";
import TextNode from "@/components/chatItemDisplay/textNode.vue";
import ImageNode from "@/components/chatItemDisplay/imageNode.vue";
import VideoNode from "@/components/chatItemDisplay/videoNode.vue";
import FileNode from "@/components/chatItemDisplay/fileNode.vue";
import VoiceNode from "@/components/chatItemDisplay/voiceNode.vue";
import CardNode from "@/components/chatItemDisplay/cardNode.vue";
import ArticleNode from "@/components/chatItemDisplay/articleNode.vue";
import ForwardNode from "@/components/chatItemDisplay/forwardNode.vue";
import QuoteNode from "@/components/chatItemDisplay/quoteNode.vue";
import CallNode from "@/components/chatItemDisplay/callNode.vue";
import LinkNode from "@/components/chatItemDisplay/outLinkNode.vue";
import SystemNoticeNode from "@/components/chatItemDisplay/systemNotice.vue";
import SystemForwardNode from "@/components/chatItemDisplay/systemForwardNode.vue";
import { MESSAGE_TYPE } from "@/constants";
import useI18nPath from "@/hook/useI18n";
import { getUserInfo } from "@/store";

const { getI18nPath } = useI18nPath("message.renderer.views.searchWindow");
const { ipcRenderer } = window.electron;

const props = defineProps({
    data: {
        type: Array,
        default: () => []
    }
});

const userInfo = ref({});

onMounted(async () => {
    userInfo.value = await getUserInfo();
});

function formatDate(timestamp) {
    const date = dayjs(timestamp);
    const now = dayjs();
    
    if (date.isSame(now, 'day')) {
        // 今天：只显示时分
        return date.format("HH:mm");
    } else if (date.isSame(now, 'year')) {
        // 今年：显示月/日 时:分
        return date.format("MM/DD HH:mm");
    } else {
        // 其他年份：显示年/月/日 时:分
        return date.format("YYYY/MM/DD HH:mm");
    }
}

function locateToChat(item) {
    ipcRenderer.send("notifyTargetWindow", {
        method: "changeNowSession",
        focus: true,
        data: {
            thirdID: item.sessionID,
            chartType: item.chatType,
            locateMsgId: item.clientMsgID,
            isFirst: true
        }
    });
}
</script>

<style scoped lang="less">
.chatItem {
    display: flex;
    padding: 16px 0;
    border-bottom: 1px solid transparent;
    
    &:hover {
        .right-section .locate-btn {
            visibility: visible;
        }
    }
    
    .avatar {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        flex-shrink: 0;
        margin-right: 12px;
    }

    .userNick{
        color: #999; font-size: 12px; margin-bottom: 5px;
    }
    
    .content {
        flex: 1;
        min-width: 0;
        
        
        .user-name {
            font-size: 13px;
            color: #666;
            margin-bottom: 6px;
        }
        
        .message {
            font-size: 14px;
            color: #333;
            line-height: 1.6;
            word-break: break-all;
            white-space: pre-wrap;
            
            :deep(.link-text) {
                color: #3988FF;
                text-decoration: none;
                
                &:hover {
                    text-decoration: underline;
                }
            }
        }
    }
    
    .right-section {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        margin-left: 16px;
        flex-shrink: 0;
        
        .date {
            font-size: 12px;
            color: #999;
            margin-bottom: 8px;
        }
        
        .locate-btn {
            font-size: 12px;
            color: #3988FF;
            cursor: pointer;
            visibility: hidden;
            padding: 4px 8px;
            border-radius: 4px;
            transition: background-color 0.2s;
            
            &:hover {
                background-color: rgba(57, 136, 255, 0.1);
            }
        }
    }
}
</style>