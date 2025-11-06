<script setup>
import { ref } from 'vue'
import { useRouter,useRoute} from 'vue-router'
import { useI18n } from 'vue-i18n'
import square from '@/components/overView/square.vue'
import allCommunity from '@/components/overView/allCommunity.vue'
const { t } = useI18n()

// 当前选中的标签：'square' 或 'community'
const activeTab = ref('square')

// 切换标签
const switchTab = (tab) => {
    activeTab.value = tab
}
const appSource = localStorage.getItem('appSource')

</script>

<template>
    <div class="box">
        <div class="header-top" v-if="appSource == 5 || !appSource">
            <div class="header-top-content">
                <div class="header-top-left">
                    <img src="@/assets/images/header-top-logo.png" class="logo-img">
                </div>
                <div class="header-top-right" @click="goDownloadNoParam">
                    <img src="@/assets/images/header-down.png" class="msg-img">
                    <span class="msg-text">
                    {{t('headerTop.download')}}
                    </span>
                    <!-- <img
                        src="@/assets/images/header-down-arrow.png"
                        class="down-arrow-img"
                        :style="{ transform: showDownloadMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }"
                        /> -->
                    <!-- <div v-if="showDownloadMenu" class="download-menu-card" @click.stop>
                        <div class="download-menu-item" @click="goDownloadNoParam">
                            <span>{{t('headerTop.ios')}}</span>
                            <span class="arrow">&gt;</span>
                        </div>
                        <div class="download-menu-item" @click="goDownloadNoParam">
                            <span>{{t('headerTop.android')}}</span>
                        </div>
                    </div> -->
                </div>
            </div>
        </div>
        <div class="content">
            <div class="header">
                <div class="header-left">
                    <div 
                        class="left-text" 
                        :class="{ active: activeTab === 'square' }"
                        @click="switchTab('square')"
                    >
                        广场
                    </div>
                    <div 
                        class="left-text"
                        :class="{ active: activeTab === 'community' }"
                        @click="switchTab('community')"
                    >
                        社区
                    </div>
                </div>
                <div class="hedaer-right">
                    <div class="right-text">
                        发布
                    </div>
                </div>
            </div>
            <square v-if="activeTab === 'square'" />
            <allCommunity v-if="activeTab === 'community'" />
        </div>
    </div>
</template>

<style scoped>

.box{
   
    width: 100%;
    height: 100%;
    overflow: auto;
    background-color: #F3F4F6;

}
.header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    margin-top: 20px;
    margin-bottom: 20px;
    margin: 0 auto;
    background-color: #fff;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05);
    position: relative;
    z-index: 10;
}
.header-top-content {
    display: flex;
    width: 90%;
    align-items: center;
    justify-content: space-between;
    margin: 0 auto;
    padding: 10px 0px;
}
.logo-img {
    width: 207px;
    height: 56px;
}
.msg-img {
    width: 16px;
    height: 16px;
}
.header-top-right {
    display: flex;
    padding: 10px 13px 10px 14px;
    justify-content: center;
    align-items: center;
    gap: 3.612px;
    flex-shrink: 0;
    border-radius: 9999px;
    background: rgba(79, 70, 229, 0.10);
    position: relative;
}
.msg-text {
    color: #4F46E5;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 24px;
    /* 150% */
}
.content{
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    max-width: 768px;
    height: 100%;
    margin: 0 auto;
    background-color: #fff;
    padding-top: 10px;
    position: relative;
    z-index: 1;
}
.header{
    display: flex;
    justify-content: space-between;
    width: 95%;
}
.header-left{
    display: flex;
    gap: 10px;
}
.left-text{
    color: #000;
    font-family: "PingFang SC";
    font-size: 20px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    letter-spacing: 0.23px;
    cursor: pointer;
    transition: color 0.3s;
}

.left-text.active{
    color: #3D8AF5;
}
.right-text{
    color: #FFF;
    font-family: "PingFang SC";
    font-size: 20px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    letter-spacing: 0.23px;
    border-radius: 24px;
    background: #3D8AF5;
    padding: 5px 10px;
}

</style>