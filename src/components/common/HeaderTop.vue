<script setup>
import { useI18n } from 'vue-i18n'
const { t } = useI18n()

const goDownloadNoParam = () => {
    const downloadUrl = `https://simitalk.top/appdownload`
    window.open(downloadUrl, '_blank')
}
</script>

<template>
    <div class="header-top">
        <div class="header-top-content">
            <div class="header-top-left">
                <img src="@/assets/images/header-top-logo.png" class="logo-img">
            </div>
            <div class="header-top-right" @click="goDownloadNoParam">
                <img src="@/assets/images/header-down.png" class="msg-img">
                <span class="msg-text">
                    {{ t('headerTop.download') }}
                </span>
            </div>
        </div>
    </div>
    <!-- 保留注释的下拉逻辑供后续启用 -->
    <!--
    <img
        src="@/assets/images/header-down-arrow.png"
        class="down-arrow-img"
        :style="{ transform: showDownloadMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s' }"
    />
    <div v-if="showDownloadMenu" class="download-menu-card" @click.stop>
        <div class="download-menu-item" @click="goDownloadNoParam">
            <span>{{t('headerTop.ios')}}</span>
            <span class="arrow">&gt;</span>
        </div>
        <div class="download-menu-item" @click="goDownloadNoParam">
            <span>{{t('headerTop.android')}}</span>
        </div>
    </div>
    -->
</template>

<style scoped>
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
    cursor: pointer;
}
.msg-text {
    color: #4F46E5;
    text-align: center;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 24px;
}
</style>

