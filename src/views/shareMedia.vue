<script setup>
import { ref } from 'vue'

const showImagePreview = ref(false)
const previewImageUrl = ref('')

function openPreview(src) {
  previewImageUrl.value = src
  showImagePreview.value = true
}

function closePreview() {
  showImagePreview.value = false
}
</script>

<template>
    <div class="box">
        <div class="header">
            <div class="title">
                好友邀请
            </div>
            <img src="@/assets/images/share-back.png" class="back-icon">
        </div>
        <div class="content">
            <div class="name-avatar">
                <div class="avatar">
                    <img src="@/assets/images/like-icon.png" class="avatar" />
                </div>
                <div class="name">
                    test
                </div>
            </div>
            <div class="share-text">
                给你分享了一个图片
            </div>
            <div class="share-content">
                <img src="@/assets/images/like-icon.png" class="share-img" @click="openPreview($event.target.src)">
            </div>

            <!-- 预览层 -->
            <transition name="fade">
              <div v-if="showImagePreview" class="preview-mask" @click.self="closePreview">
                <img :src="previewImageUrl" class="preview-img" @click.stop />
                <button class="preview-close" @click="closePreview">×</button>
              </div>
            </transition>
        </div>
    </div>
</template>

<style scoped>
.box { 
    width: 100%;
    height: 100%;
    overflow: auto;
    max-width: 768px;
    margin: 0 auto;
}
.header{
    display: flex;
    align-items: center;
    justify-content: center;
    background: #000;
    position: relative;
    padding: 14px 0px;
}
.back-icon{ 
    width: 22px;
    height: 22px;
    position: absolute;
    top: translateY(-50%);
    left: 10px;
}
.title{
    color: #EDEDED;
    font-family: "PingFang SC";
    font-size: 18.75px;
    font-style: normal;
    font-weight: 500;
    line-height: 34.943px; /* 186.364% */
}
.content{
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: linear-gradient(180deg, #D5E7FF 0%, #FFF 100%);
}
.name-avatar{
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 6px;
    margin-top: 40px;
    width: 90%;
}
.avatar{
    border-radius: 14px;
    height: 37px;
    width: 37px;
}
.name{
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 150%; /* 24px */
}
.share-text{
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 150%; /* 24px */


    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 90%;
    margin-top: 11px;
}
.share-img{
    width: 311px;
    height: 412px;
    border-radius: 14px;
    box-shadow: 0 4px 13.9px 0 rgba(0, 0, 0, 0.15);
    margin-top: 25px;
    cursor: zoom-in;
}

/* 预览层样式 */
.preview-mask{
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
}
.preview-img{
    max-width: 92vw;
    max-height: 86vh;
    object-fit: contain;
    box-shadow: 0 10px 40px rgba(0,0,0,0.35);
}
.preview-close{
    position: absolute;
    top: 16px;
    right: 16px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: none;
    background: rgba(255,255,255,0.15);
    color: #fff;
    font-size: 22px;
    line-height: 36px;
    text-align: center;
}
/* 过渡动画 */
.fade-enter-active, .fade-leave-active{ transition: opacity .2s; }
.fade-enter-from, .fade-leave-to{ opacity: 0; }
</style>