<script setup>
import { ref, onMounted } from 'vue'

// 社区相关的状态和逻辑
const communityData = ref([])
const loading = ref(false)

onMounted(() => {
    // TODO: 加载社区数据
    console.log('Community 组件已加载')
})
</script>

<template>
    <div class="community">
        <div class="community-content">
            <div class="community-list">
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
                <div class="community-item" >
                    <img src="@/assets/images/icon.png" class="community-item-img">
                    <div class="community-item-text">
                        社区示例
                    </div>
                </div>
            </div>
            <div class="more-community">
                更多
            </div>
        </div>
    </div>
</template>

<style scoped>
.community {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.community-content {
    width: 95%;
    margin-top: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    z-index: 2;
}
.community-list{
    display: flex;
    gap: 20px;
    flex: 1;
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE 和 Edge */
    scroll-behavior: smooth;
    min-width: 0;
}

.community-list::-webkit-scrollbar {
    display: none;
}

.placeholder {
    text-align: center;
    padding: 40px 20px;
    color: #999;
    font-size: 16px;
}
.community-item{
    display: flex;
    align-items: flex-start;
    justify-content: center;
    flex-direction: column;
    gap: 5px;
    flex-shrink: 0; /* 防止收缩 */
    cursor: pointer;
}
.community-item-img{
    width: 60px;
    height: 60px;
    border-radius: 8px;
}
.community-item-text{
    color: #000;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    white-space: nowrap; /* 防止文字换行 */
}
.more-community{
    flex-shrink: 0; /* 防止收缩 */
    white-space: nowrap; /* 防止文字换行 */
    color: #000;
    font-family: Inter;
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: normal;
    cursor: pointer;
    position: relative;
}
</style>

