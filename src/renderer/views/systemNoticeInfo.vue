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
            <span v-html="config.c1"></span>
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
        c1: 'SimiTalk官方推送：您的专属更新与通知助手 SimiTalk官方推送服务是连接您与SimiTalk应用的重要桥梁，致力于为您提供及时、可靠的版本更新信息和关键通知。SimiTalk官方推送：您的专属更新与通知助手 SimiTalk官方推送服务是连接您与SimiTalk应用的重要桥梁，致力于为您提供及时、可靠的版本更新信息和关键通知。',
        c2: '官方网址',
        url: 'https://www.simitalk.com',
    },
    en_US: {
        c1: 'SimiTalk Official Push: Your Exclusive Update and Notification Assistant The SimiTalk official push service serves as a vital bridge connecting you with the SimiTalk application, dedicated to providing you with timely and reliable version update information and critical notifications.',
        c2: 'Official Website',
        url: 'https://www.simitalk.com',
    },
    zh_TW: {
        c1: 'SimiTalk官方推送：您的專屬更新與通知助手 SimiTalk官方推送服務是連接您與SimiTalk應用的重要橋樑，致力於為您提供及時、可靠的版本更新資訊和關鍵通知。',
        c2: '官方網站',
        url: 'https://www.simitalk.com',
    },
    ru: {
        c1: 'SimiTalk Официальный Push-сервис: Ваш эксклюзивный помощник по обновлениям и уведомлениям Официальная push-служба SimiTalk является важным связующим звеном между вами и приложением SimiTalk, стремясь предоставлять вам своевременную и надежную информацию об обновлениях версий и ключевых уведомлениях.',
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
    padding: 60px 40px 60px;
    height: 100vh;
    overflow: hidden;
    box-sizing: border-box;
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
    height: 100%;
    padding:10px 20px 20px;
    
}
.body{
    font-size: 14px;
    color: #333;
    margin: 10px 0;
    line-height: 1.5;
    overflow: auto;
    height: calc(100% - 100px);
    .url{
        color: #5388f4;
        cursor: pointer;
    }
}
</style>