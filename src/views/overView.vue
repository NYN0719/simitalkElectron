<script setup>
import { ref, computed } from 'vue'
import { useRouter,useRoute} from 'vue-router'
import { useI18n } from 'vue-i18n'
import square from '@/components/overView/square.vue'
import allCommunity from '@/components/overView/allCommunity.vue'
import HeaderTop from '@/components/common/HeaderTop.vue'
import ScrollButtons from '@/components/common/ScrollButtons.vue'
import LoginDialog from '@/components/common/LoginDialog.vue'
const { t } = useI18n()

// 当前选中的标签：'square' 或 'community'
const activeTab = ref('square')

// 登录弹窗控制
const showLoginDialog = ref(false)

// 切换标签
const switchTab = (tab) => {
    activeTab.value = tab
}
const appSource = localStorage.getItem('appSource')

// 判断是否有appSource（存在且不是5）
const hasAppSource = computed(() => {
    return appSource && appSource && appSource !== ''
})

// 根据appSource动态设置header的top值
const headerTop = computed(() => {
    return hasAppSource.value ? '0' : '76px'
})

// 处理发布按钮点击
const handlePublishClick = () => {
    showLoginDialog.value = true
}

// 处理登录确认
const handleLoginConfirm = () => {
    console.log('用户点击登录')
    // 这里可以添加登录逻辑
}

// 处理登录取消
const handleLoginCancel = () => {
    console.log('用户取消登录')
}

</script>

<template>
    <div class="box">
        <div v-if="appSource == 5 || !appSource" class="header-top-sticky">
            <HeaderTop />
        </div>
        <div class="content">
            <div class="header" :style="{ top: headerTop }">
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
                    <div class="right-text" @click="handlePublishClick">
                        发布
                    </div>
                </div>
            </div>
            <square v-if="activeTab === 'square'" />
            <allCommunity v-if="activeTab === 'community'" />
        </div>
        
        <!-- 滚动按钮 -->
        <ScrollButtons />
        
        <!-- 登录弹窗 -->
        <LoginDialog 
            v-model:visible="showLoginDialog"
            message="游客模式不支持此类操作，请登录后在进行操作"
            confirm-text="登录"
            cancel-text="取消"
            @confirm="handleLoginConfirm"
            @cancel="handleLoginCancel"
        />
    </div>
</template>

<style scoped>

.box{
   
    width: 100%;
    height: auto;
    overflow: visible;
    background-color: #F3F4F6;

}
.header-top-sticky{
    position: sticky;
    top: 0;
    z-index: 10;
    background: #fff;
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
    /* padding-top: 10px; */
    position: relative;
    z-index: 1;
}
.header{
    display: flex;
    justify-content: space-between;
    width: 100%;
    position: sticky;
    background-color: #FFF;
    z-index: 10;
    padding: 10px;

}
.header-left{
    display: flex;
    align-items: center;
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