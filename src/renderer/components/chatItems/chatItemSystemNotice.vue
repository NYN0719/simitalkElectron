<template>
    <div class="time">{{ formatTimestamp(chatItem.msgTime) }}</div>
    <div
        class="multiple-box"
        :class="{ 'choosed-box': chatItem.isSelected }"
        @click="handleClickItem($event)"
    >
        <div class="checkbox-container">
            <el-checkbox
               v-if="isMultiSelectMode && (msgContent.images.length > 0 || msgContent.videoCover)"
                v-model="chatItem.isSelected"
                class="chat-item-checkbox"
                @change="handleCheckboxChange"
                @click.stop
            />
        </div>
    <div class="chat-item-system-notice">
        <div class="content">
            <div class="configTitle">
                {{ systemNoticeConfig.name }}
                <img :src="systemNoticeConfig.iconUrl" class="icon" />
            </div>
            <div v-if="msgContent.images.length > 0" class="images" @click="previewImages" @contextmenu.prevent="showContextMenu($event, 'images')">
                <!-- <img :src="msgContent.localUrls && msgContent.localUrls.length > 0 && msgContent.localUrls[0] ? `file://${msgContent.localUrls[0]}` : ''" @error="handleImageError" />
                <span class="image-count" v-if="msgContent.localUrls && msgContent.localUrls.length > 1">{{ msgContent.localUrls.length }}</span> -->
                <img :src="msgContent.images && msgContent.images.length > 0 && msgContent.images[0] ? msgContent.images[0] : ''" />
                <span class="image-count" v-if="msgContent.images && msgContent.images.length > 1">{{ msgContent.images.length }}</span>
                <div class="mask" v-if="loading">
                    <el-icon><Loading v-if="loading" class="loading" /></el-icon>
                </div>
            </div>
            <div v-if="msgContent.videoCover" :cover="msgContent.videoCover" class="videos" @click="previewImages" @contextmenu.prevent="showContextMenu($event, 'video')">
                <img :src="msgContent.videoCover ? msgContent.videoCover : ''" />
                <div class="mask" v-if="msgContent.videoCover">
                    <el-icon><VideoPlay v-if="!imageError" /><Loading v-else-if="loading" class="loading" /></el-icon>
                </div>
            </div>
            <div class="title" @contextmenu.prevent="showContextMenu($event, 'title')">{{ msgContent.title }}</div>
            <div class="mainBody" @contextmenu.prevent="showContextMenu($event, 'mainBody')">{{ msgContent.mainBody }}</div>
        </div>
        <div class="button" @click.stop="handleRead" v-if="chatItem.isUnread == 1">{{ getI18nPath('know') }}</div>
    </div>
    </div>
    <!-- 右键菜单 -->
    <div v-if="contextMenuVisible" class="context-menu-overlay" @click="hideContextMenu">
        <div 
            class="context-menu" 
            :style="{ top: contextMenuPosition.y + 'px', left: contextMenuPosition.x + 'px' }"
            @click.stop
        >
            <ul>
                <li @click="forwardText" v-if="msgContent.images.length > 0 || msgContent.videoCover">{{ getI18nPath('forward') }}</li>
                <li @click="copyText" v-if="currentContextType === 'mainBody' || currentContextType === 'title'">{{ getI18nPath('copy') }}</li>
                <li @click="multiSelectItem" v-if="msgContent.images.length > 0 || msgContent.videoCover">{{ getContextMenuI18nPath('multiSelect') }}</li>
                <li @click="collectCurrentMessage" v-if="msgContent.images.length > 0 || msgContent.videoCover">{{ getContextMenuI18nPath('collect') }}</li>
            </ul>
        </div>
    </div>
</template>
<script setup>
import { computed, ref,watch } from 'vue'
import { PREVIEW_SOURCE } from '@/constants/index';
import { formatTimestamp, isMsgCanSelect } from '@/common/utils';
import { collectMessage, canCollectMessage } from '@/composables/useCollection';
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
import { MESSAGE_TYPE, FORWARD_MSG_TYPE } from '@/constants/index';
import { createMessage } from "@/common/plugins/globalMessage";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { getI18nPath: getContextMenuI18nPath } = useI18nPath('message.renderer.components.contextMenu');
const ipcRenderer = window.electron.ipcRenderer;
const chatStore = useChatStore();
const nowSession = computed(() => chatStore.nowSession);
const isMultiSelectMode = computed(() => chatStore.multiSelect);

const props = defineProps({
    chatItem: {
        type: Object,
        default: () => ({})
    }
})

const imageError = ref(false);
const loading = ref(false);

const systemNoticeConfig = computed(() => {
    if(chatStore.systemNoticeConfig) {
        return chatStore.systemNoticeConfig;
    }
    return {};
});

const msgContent = computed(() => {
    const content = JSON.parse(props.chatItem.msgContent)
    const locale = localStorage.getItem("language") || "zh_CN";
    const locateMap = {
        "zh_CN": "zh_cn",
        "en_US": "english",
        "zh_TW": "zh_hk",
        "ru": "ru",
    }
    return content[locateMap[locale]]
});


watch(msgContent, (newVal) => {
    if(newVal) {
        setTimeout(() => {
            loading.value = false;
            imageError.value = false;
        }, 1000);
    }
});



const handleRead = () => {
    ipcRenderer.send("readSystemNotice", JSON.parse(JSON.stringify(props.chatItem)));
    chatStore.updateUnreadInfo({
        unreadCount: chatStore.unreadInfo.unreadCount - 1,
        thirdID: props.chatItem.thirdID,
    });
}

const previewImages = () => {
    if (isMultiSelectMode.value) return;
    // console.log("imageError", imageError.value)
    if(false && imageError.value) {
        loading.value = true;
        ipcRenderer.send("systemNoticeDownloadFiles", {
            clientMsgID: props.chatItem.clientMsgID,
            thirdID: props.chatItem.thirdID,
        });
        return;
    };
    ipcRenderer.send("open-media-preview", {
        files: msgContent.value.images && msgContent.value.images.length>0 ? msgContent.value.images : [msgContent.value.video],
        nowSession: {
            thirdID: props.chatItem.thirdID,
            thirdType: props.chatItem.thirdType,    
        },
        clientMsgID: props.chatItem.clientMsgID,
        type: msgContent.value.video ? 'video' : 'image',
        title: msgContent.value.title || "",
        msgTime: props.chatItem.msgTime,
        source: PREVIEW_SOURCE.SYSTEM_NOTICE,
    });
}

const handleImageError = (event) => {
    imageError.value = true;
    event.target.src = new URL("@/assets/images/emptyImg.png", import.meta.url).href;
    event.target.style.objectFit = 'none';
}

const handleVideoError = (event) => {
    imageError.value = true;
    event.target.src = new URL("@/assets/images/emptyVideo.png", import.meta.url).href;
    event.target.style.objectFit = 'none';
}

// 右键菜单相关
const contextMenuVisible = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const currentContextType = ref(''); // 'title', 'mainBody', 'images' 或 'video'

const showContextMenu = (event, type) => {
    currentContextType.value = type;
    // 计算菜单位置，避免超出屏幕
    const estimatedMenuWidth = 150;
    const estimatedMenuHeight = 160;
    let x = event.clientX;
    let y = event.clientY;
    if (x + estimatedMenuWidth > window.innerWidth) x = window.innerWidth - estimatedMenuWidth - 10;
    if (y + estimatedMenuHeight > window.innerHeight) y = window.innerHeight - estimatedMenuHeight - 10;
    contextMenuPosition.value = { x, y };
    contextMenuVisible.value = true;
};

const hideContextMenu = () => {
    contextMenuVisible.value = false;
    currentContextType.value = '';
};

// 转发
const forwardText = () => {
    let forwardMsg;
    
    if (true ||currentContextType.value === 'images' || currentContextType.value === 'video') {
        // 图片或视频区域转发：转发完整的系统通知数据
        const forwardData = {
            images: msgContent.value.images || [],
            videoCover: msgContent.value.videoCover || '',
            video: msgContent.value.video || '',
            title: msgContent.value.title || '',
            mainBody: msgContent.value.mainBody || ''
        };
        
        forwardMsg = {
            msgType: MESSAGE_TYPE.SYSTEM_FORWARD, // 图片/视频消息类型
            msgContent: JSON.stringify(forwardData),
            clientMsgID: props.chatItem.clientMsgID + '_forward_' + Date.now(),
            msgTime: props.chatItem.msgTime,
            senderID: props.chatItem.senderID,
            msgBelong: 1, // 表示接收的消息
        };
    } else {
        // 文本区域转发：转发标题或正文
        let textContent = '';
        if (currentContextType.value === 'title') {
            textContent = msgContent.value.title || '';
        } else if (currentContextType.value === 'mainBody') {
            textContent = msgContent.value.mainBody || '';
        }
        
        if (!textContent) {
            hideContextMenu();
            return;
        }
        
        forwardMsg = {
            msgType: 0, // 文本消息类型
            msgContent: textContent,
            clientMsgID: props.chatItem.clientMsgID + '_forward_' + Date.now(),
            msgTime: props.chatItem.msgTime,
            senderID: props.chatItem.senderID,
            msgBelong: 1, // 表示接收的消息
        };
    }
    
    // 调用 store 的转发功能，重置为单条转发模式
    chatStore.setForwardMsgType(FORWARD_MSG_TYPE.SINGLE);
    chatStore.setForwardMsgList([forwardMsg], 'single');
    
    hideContextMenu();
};

// 多选切换
const handleCheckboxChange = () => {
    let multiSelectMessages = chatStore.multiSelectMessages;
    if (props.chatItem.isSelected) {
        multiSelectMessages.push(generateForwardMsg());
    } else {
        multiSelectMessages = multiSelectMessages.filter(
            (item) => item.clientMsgID !== props.chatItem.clientMsgID
        );
    }
    chatStore.setMultiSelectMessages(multiSelectMessages);
};

const handleClickItem = (event) => {
    if (isMultiSelectMode.value) {
        // 纯文本消息不支持勾选
        if (!msgContent.value.images?.length && !msgContent.value.videoCover) return;
        props.chatItem.isSelected = !props.chatItem.isSelected;
        handleCheckboxChange();
    }
};

// 多选
const multiSelectItem = () => {
    chatStore.setMultiSelect(true);
    chatStore.setMultiSelectMessages([generateForwardMsg()]);
    hideContextMenu();
};
const generateForwardMsg = () => {
    // 图片或视频区域转发：转发完整的系统通知数据
    const forwardData = {
        images: msgContent.value.images || [],
        videoCover: msgContent.value.videoCover || '',
        video: msgContent.value.video || '',
        title: msgContent.value.title || '',
        mainBody: msgContent.value.mainBody || ''
    };
    
   const forwardMsg = {
        msgType: MESSAGE_TYPE.SYSTEM_FORWARD, // 图片/视频消息类型
        msgContent: JSON.stringify(forwardData),
        clientMsgID: props.chatItem.clientMsgID,
        msgTime: props.chatItem.msgTime,
        senderID: props.chatItem.senderID,
        msgBelong: 1, // 表示接收的消息
    };
    return forwardMsg;
};

// 收藏
const collectCurrentMessage = async () => {
    try {
        await collectMessage(generateForwardMsg(), nowSession.value);
        createMessage(getContextMenuI18nPath('collectSuccess'));
    } catch (error) {
        createMessage(error.message || getContextMenuI18nPath('collectFailed'));
    }
    hideContextMenu();
};

const copyText = () => {
    let textContent = '';
    if (currentContextType.value === 'title') {
        textContent = msgContent.value.title || '';
    } else if (currentContextType.value === 'mainBody') {
        textContent = msgContent.value.mainBody || '';
    }
    
    if (!textContent) {
        hideContextMenu();
        return;
    }
    
    navigator.clipboard.writeText(textContent).then(() => {
        createMessage(getI18nPath('copySuccess'));
    });
    
    hideContextMenu();
};
</script>
<style scoped lang="less">
.multiple-box {
    display: flex;
    justify-content: flex-start;
    padding: 0 4px 0 12px;
    box-sizing: border-box;
    width: 100%;
    .checkbox-container {
        width: 32px;
        flex-shrink: 0;
        display: flex;
        align-items: flex-start;
        padding-top: 20px;
        .chat-item-checkbox {
            margin: 6px 5px 0 5px;
            :deep(.el-checkbox__inner) {
                width: 20px;
                height: 20px;
                border-radius: 20px;
                transition: all 0s;
                border: 1px solid #b0b0b0;
                &::after {
                    transition: all 0s;
                }
            }
        }
    }
}
.choosed-box {
    background-color: #dddddd;
}
.time{
    font-size: 12px;
    color: #999;
    text-align: center;
    margin: 10px 0;
    width: 70%;
}
.chat-item-system-notice{
    background-color: #fff;
    border-radius: 10px;
    border: 1px solid #e0e0e0;
    width: 70%;
    margin: 10px 0 10px 5px;
    
    div{
        margin-bottom: 10px;
    }
    .content{
        padding: 15px;
        margin-bottom: 0;
    }
    .title{
        font-size: 16px;
        font-weight: bold;
        white-space: normal;
        user-select: text;
        line-height: 1.5;
    }
    .configTitle{
        font-size: 16px;
        font-weight: bold;
        white-space: normal;
        user-select: text;
        display: flex;
        align-items: center;
        justify-content: flex-start;
        gap: 5px;
    }
    .icon{
        width: 15px;
        height: 15px;
    }
    .mainBody{
        font-size: 14px;
        color: #333;
        width: 100%;
        white-space: pre-wrap;
        line-height: 1.5;
        user-select: text;
    }
    .images,.videos{
        height: 200px;
        position: relative;
        cursor: pointer;
        border-radius: 10px;
        overflow: hidden;
        img{
            width: 100%;
            height: 100%;
            object-fit: cover;
            background-color: #FFF;
        }
        .image-count{
            position: absolute;
            bottom: 0;
            right: 0;
            background-color: rgba(0, 0, 0, 0.5);
            color: #fff;
            padding: 5px 10px;
        }
        .loading{
            font-size: 20px;
            animation: loading-rotate 2s linear infinite;
            margin: 0 auto;
        }
        .mask{
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.3);
            color: #fff;
            display: flex;
            align-items: center;
            justify-content: center;
            i{width: 30px; height: 30px;}
            svg{width: 100%; height: 100%;}
            transition: background-color 0.2s;
            &:hover{
                background-color: rgba(0, 0, 0, 0.5);
            }
        }
    }
    .videos{
        video{
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
        
    }
}
.button{
    color: #007bff;
    padding: 20px;
    cursor: pointer;
    text-align: center;
    border-top: 1px solid rgba(115, 115, 115, 0.3);
    margin-bottom: 0!important;
}
.context-menu-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    z-index: 9999;
}
.context-menu {
    position: fixed;
    background-color: #f7f7f7;
    border: 0.6px solid #cccbcb;
    border-radius: 4px;
    box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);
    min-width: 100px;
    z-index: 10000;
    padding: 6px 0;
    overflow: hidden;
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
        li {
            padding: 8px 14px;
            cursor: pointer;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #1a1a1a;
            margin: 0 6px;
            border-radius: 4px;
            &:hover {
                background-color: #054ea8d0;
                color: #fff;
            }
        }
    }
}
</style>