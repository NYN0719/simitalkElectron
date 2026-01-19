<template>
    <div class="system-notice-hebing-msg" @click="handleClick">
        <div class="sysContent">
            <!-- 标题 -->
            <div class="title" v-if="msgContent.title">{{ msgContent.title }}</div>
            
            <!-- 图片区域 -->
            <div v-if="hasImages" class="images">
                <img :src="msgContent.images[0]" @error="handleImageError" />
                <span class="image-count" v-if="msgContent.images.length > 1">
                    <el-icon><Picture /></el-icon>
                    {{ msgContent.images.length }}
                </span>
            </div>
            
            <!-- 视频区域 -->
            <div v-else-if="hasVideo" class="videos">
                <img :src="msgContent.videoCover" @error="handleImageError" />
                <div class="mask">
                    <el-icon><VideoPlay /></el-icon>
                </div>
            </div>
            
            <!-- 正文 -->
            <div class="mainBody" v-if="msgContent.mainBody && !hasImages && !hasVideo">{{ msgContent.mainBody }}</div>
        </div>
        
        <!-- 底部品牌标识 -->
        <div class="sysInfo">
            <img :src="systemNoticeConfig.iconUrl" class="brand-icon" v-if="systemNoticeConfig.iconUrl" />
            <span class="brand-name">{{ systemNoticeConfig.name || 'SimiTalk' }}</span>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { PREVIEW_SOURCE } from '@/constants/index';
import { useChatStore } from "@/store/pinia";
import { Picture, VideoPlay } from '@element-plus/icons-vue';

const ipcRenderer = window.electron.ipcRenderer;
const chatStore = useChatStore();

const props = defineProps({
    msg: {
        type: Object,
        default: () => ({})
    }
})

const systemNoticeConfig = computed(() => {
    if (chatStore.systemNoticeConfig) {
        return chatStore.systemNoticeConfig;
    }
    return {};
});

const msgContent = computed(() => {
    try {
        let content;
        if(!props.msg.msgContent){
            content = JSON.parse(props.msg.simiOfficialContent)
        }else{
            const content = typeof props.msg.msgContent === 'string' 
            ? JSON.parse(props.msg.msgContent) 
            : props.msg.msgContent;
        }
        
        return {
            images: content?.images || [],
            videoCover: content?.videoCover || '',
            video: content?.video || '',
            title: content?.title || '',
            mainBody: content?.mainBody || ''
        };
    } catch (error) {
        console.error("解析 msgContent 时出错:", error);
        return {
            images: [],
            videoCover: '',
            video: '',
            title: '',
            mainBody: ''
        };
    }
});

const hasImages = computed(() => {
    return msgContent.value.images && msgContent.value.images.length > 0;
});

const hasVideo = computed(() => {
    return msgContent.value.video && msgContent.value.videoCover;
});

const handleClick = () => {
    if (hasImages.value) {
        // 预览图片
        ipcRenderer.send("open-media-preview", {
            files: msgContent.value.images,
            nowSession: {
                thirdID: props.msg.thirdID,
                thirdType: props.msg.thirdType,
            },
            clientMsgID: props.msg.clientMsgID,
            type: 'image',
            title: msgContent.value.title || "",
            msgTime: props.msg.createdAt,
            source: PREVIEW_SOURCE.SYSTEM_NOTICE,
        });
    } else if (hasVideo.value) {
        // 预览视频
        ipcRenderer.send("open-media-preview", {
            files: [msgContent.value.video],
            nowSession: {
                thirdID: props.msg.thirdID,
                thirdType: props.msg.thirdType,
            },
            clientMsgID: props.msg.clientMsgID,
            type: 'video',
            title: msgContent.value.title || "",
            msgTime: props.msg.createdAt,
            source: PREVIEW_SOURCE.SYSTEM_NOTICE,
        });
    }
};

const handleImageError = (event) => {
    event.target.src = new URL("@/assets/images/emptyImg.png", import.meta.url).href;
    event.target.style.objectFit = 'none';
};
</script>

<style scoped lang="less">
.system-notice-hebing-msg {
    background-color: #fff;
    border-radius: 10px;
    width: 240px;
    overflow: hidden;
    cursor: pointer;
    
    .sysContent {
        padding: 12px;
        padding-bottom: 8px;
    }
    
    .title {
        font-size: 14px;
        font-weight: 500;
        color: #333;
        margin-bottom: 10px;
        line-height: 1.4;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 210px;
        text-overflow: ellipsis;
        overflow: hidden;
        white-space: nowrap;
    }
    
    .mainBody {
        font-size: 13px;
        color: #666;
        line-height: 1.5;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    
    .images, .videos {
        position: relative;
        border-radius: 8px;
        overflow: hidden;
        height: 140px;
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
            transition: background-color 0.2s;
            
            .el-icon {
                font-size: 40px;
                color: #fff;
            }
            
            &:hover {
                background-color: rgba(0, 0, 0, 0.5);
            }
        }
    }
    
    .sysInfo {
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