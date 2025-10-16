<template>
    <div class="chat-item-system-notice">
        <div v-if="msgContent.images.length > 0" class="images" @click="previewImages">
            <img v-for="image in msgContent.images" :key="image" :src="image" />
        </div>
        <div v-if="msgContent.video">
            <video :src="msgContent.video" controls></video>
        </div>
        <div>{{ msgContent.title }}</div>
        <div>{{ msgContent.mainBody }}</div>
        <div class="button" @click="handleRead" v-if="chatItem.isUnread == 1">知道了</div>
    </div>
</template>
<script setup>
import { computed } from 'vue'
import { PREVIEW_SOURCE } from '@/constants/index';

const ipcRenderer = window.electron.ipcRenderer;

const props = defineProps({
    chatItem: {
        type: Object,
        default: () => ({})
    }
})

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

const handleRead = () => {
    ipcRenderer.send("readSystemNotice", {...props.chatItem});
}

const previewImages = () => {
    ipcRenderer.send("open-media-preview", {
        files: msgContent.value.localUrls,
        nowSession: {
            thirdID: props.chatItem.thirdID,
            thirdType: props.chatItem.thirdType,    
        },
        type: 'image',
        source: PREVIEW_SOURCE.SYSTEM_NOTICE,
    });
}
</script>
<style scoped lang="less">
.chat-item-system-notice{
    padding: 10px;
    background-color: #f0f0f0;
    border-radius: 10px;
    border: 1px solid #e0e0e0;
    width: 500px;
    margin: 10px auto;
    div{
        margin-bottom: 10px;

        &:nth-child(1){
            height: 150px;
        }
    }
    .images{
        img{
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
    }
}
.button{
    background-color: #007bff;
    color: #fff;
    padding: 10px;
    border-radius: 10px;
    cursor: pointer;
    text-align: center;
}
</style>