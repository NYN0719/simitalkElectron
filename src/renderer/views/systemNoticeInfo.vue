<template>
<div class="contain">
    <div class="content">
        <div class="top">
            <commonAvatarImage 
                :url="config.head_url" 
                :name="`user-system`" 
                alt=""
                class="bigIcon"
            />
            <div class="user-info">
                <div class="user-name">
                    {{ config.name }}
                </div>
                <div class="user-info">
                    {{ config.info }}
                </div>
            </div>
        </div>
        <div class="body">
            {{ config.c1 }}
            <br/>
            <br/>
            {{ config.c2 }}: <span class="url" @click="openUrl">{{ config.url }}</span>
        </div>
    </div>
</div>
</template>
<script setup>
import { ref, onMounted } from 'vue';
import { getState } from "@/store";
import commonAvatarImage from '../components/commonAvatarImage.vue';

const config = ref({});
const ipcRenderer = window.electron.ipcRenderer;

const content = {
    zh_CN: {
        c1: 'SimiTalk是一款新一代智能全球化的社区平台，主打“人人都有自己的社区"。在这里，用户不仅可以安全的即时聊天，还能一键创建并运营专属社区，轻松分享内容、管理成员。平台融合AI助手，提供智能推荐与高效管理，让社区更有活力。同时支持外部分享与跨平台连接，帮助用户把社群影响力扩展到更广的网络。SimiTalk的目标是打造一个开放、智能、价值驱动的全球社交生态，让每个人都能表达、连接并创造价值。',
        c2: '官方网址',
        url: 'https://www.simitalk.com',
    },
    en_US: {
        c1: 'SimiTalk is a新一代智能全球化的社区平台，主打“人人都有自己的社区"。在这里，用户不仅可以安全的即时聊天，还能一键创建并运营专属社区，轻松分享内容、管理成员。平台融合AI助手，提供智能推荐与高效管理，让社区更有活力。同时支持外部分享与跨平台连接，帮助用户把社群影响力扩展到更广的网络。SimiTalk的目标是打造一个开放、智能、价值驱动的全球社交生态，让每个人都能表达、连接并创造价值。',
        c2: 'Official Website',
        url: 'https://www.simitalk.com',
    },
    zh_TW: {
        c1: 'SimiTalk是一款新一代智能全球化的社区平台，主打“人人都有自己的社区"。在这里，用户不仅可以安全的即时聊天，还能一键创建并运营专属社区，轻松分享内容、管理成员。平台融合AI助手，提供智能推荐与高效管理，让社区更有活力。同时支持外部分享与跨平台连接，帮助用户把社群影响力扩展到更广的网络。SimiTalk的目标是打造一个开放、智能、价值驱动的全球社交生态，让每个人都能表达、连接并创造价值。',
        c2: '官方網站',
        url: 'https://www.simitalk.com',
    },
    ru: {
        c1: 'SimiTalk是一款新一代智能全球化的社区平台，主打“人人都有自己的社区"。在这里，用户不仅可以安全的即时聊天，还能一键创建并运营专属社区，轻松分享内容、管理成员。平台融合AI助手，提供智能推荐与高效管理，让社区更有活力。同时支持外部分享与跨平台连接，帮助用户把社群影响力扩展到更广的网络。SimiTalk的目标是打造一个开放、智能、价值驱动的全球社交生态，让每个人都能表达、连接并创造价值。',
        c2: 'Официальный сайт',
        url: 'https://www.simitalk.com',
    },
}

onMounted(async () => {
    const info = await getState('systemNoticeConfig');
    const locale = localStorage.getItem('language');
    config.value = info[locale];
    config.value.c1 = content[locale].c1;
    config.value.c2 = content[locale].c2;
    config.value.url = content[locale].url;
})

const openUrl = () => {
    window.api.openExternal(config.value.url);
}
</script>
<style scoped lang="less">
.contain{
    background-color: #e0e0e0;
    padding: 70px 40px 60px;
}
.top{
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 10px;
    padding: 10px 0;
    border-bottom: 1px solid #e0e0e0;
}
.bigIcon{
    width: 50px;
    height: 50px;
    border-radius: 8px;
    overflow: hidden;
}
.user-info{
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    gap: 5px;
}
.user-name{
    font-size: 16px;
    font-weight: bold;
    color: #333;
}
.user-info{
    font-size: 12px;
    color: #666;
}
.content{
    background-color: #fff;
    border-radius: 10px;
    height: 360px;
    padding: 10px;
}
.body{
    font-size: 14px;
    color: #333;
    padding: 10px 0;
    line-height: 1.5;
    .url{
        color: #5388f4;
        cursor: pointer;
    }
}
</style>