<script setup>
import { ref } from 'vue';

const detail = ref(null);

function goBack() {
  router.push({ name: "homeView" });
}
</script>

<template>
    <div class="box">
        <div class="header">
            <div class="title">
                好友邀请
            </div>
            <img 
                src="@/assets/images/share-back.png" 
                class="back-icon"
                @click="goBack"
            >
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
                给你分享了一篇文章
            </div>
            <div class="share-content" v-if="detail">
                <div class="card-header">
                    <div class="personal-info" @click="handleShowToast(t('homeView.message.downAppTips'))">
                        <img v-lazy="detail.userHeadUrl" class="avatar-img" />
                        <div class="name-time">
                            <span class="name">{{ detail.userNick }}</span>
                            <span class="card-time">ID:{{ detail.userName }}</span>
                        </div>
                    </div>
                    <div class="follow-info" @click="handleShowDialog">
                        <div class="follow-btn">
                            <span class="follow-text">{{ t("homeView.message.follow") }}</span>
                        </div>
                        <div class="card-menu-icon">
                            <img src="@/assets/images/card-menu.png" class="card-menu-img" />
                        </div>
                    </div>
                </div>
                <div class="card-text">
                    <div class="card-text-content">{{ detail.content }}</div>
                    <!-- <br> -->
                    <div class="card-text-topic" v-for="(topic, idx) in detail.topics" :key="idx">
                        #{{ topic }}
                    </div>
                </div>
                <div class="card-img" v-if="detail.images && detail.images.length">
                    <Swiper :slides-per-view="1" :loop="detail.images.length > 1" :modules="[Pagination]"
                        :pagination="{ clickable: true }" class="card-swiper">
                        <SwiperSlide v-for="(img, imgIndex) in detail.images" :key="imgIndex">
                            <img :src="img" class="card-img-icon" />
                        </SwiperSlide>
                    </Swiper>
                </div>
                <div class="card-menu">
                    <div class="like menu-div">
                        <img src="../assets/images/nolike-icon.png" class="menu-icon" />
                        <span class="menu-text">{{ detail.likeCount }}</span>
                    </div>
                    <div class="comment menu-div">
                        <img src="../assets/images/comment-icon.png" class="menu-icon" />
                        <span class="menu-text">{{ detail.commentCount }}</span>
                    </div>
                    <div class="forward menu-div" @click.stop="handleShowDialog">
                        <img src="../assets/images/forward-icon.png" class="menu-icon" />
                        <span class="menu-text">{{ detail.forwardCount }}</span>
                    </div>
                    <div class="hot menu-div">
                        <img src="../assets/images/hot-icon.png" class="menu-icon" />
                        <span class="menu-text">{{ detail.browseCount }}</span>
                    </div>
                </div>
                <div class="line"></div>
                <!-- 评论/点赞Tab切换 -->
                <div class="comments-likes">
                    <div class="comment-Details" @click="activeTab = 'comment'">
                        <span class="comment-text" :class="{ underline: activeTab === 'comment' }">{{
                            t("detailsView.comment") }}</span>
                    </div>
                    <div class="like-Details" @click="activeTab = 'like'">
                        <span class="like-text" :class="{ underline: activeTab === 'like' }">{{ t("detailsView.like")
                            }}</span>
                    </div>
                </div>
                <!-- 评论内容 -->
                <div class="more-comments" v-if="activeTab === 'comment' && comments.length">
                    <div v-for="(comment, idx) in comments" :key="idx" class="comment-item">
                        <div class="people-info">
                            <div class="comment-avatar">
                                <img :src="comment.userHeadUrl" class="comment-avatar-img" />
                            </div>
                            <div class="comment-name-time">
                                <div class="comment-name">
                                    <span>{{ comment.userNick }}</span>
                                </div>
                                <div class="comment-time">
                                    <span>{{ comment.createTime }}</span>
                                </div>
                            </div>
                        </div>
                        <div class="comment-content">
                            {{ comment.content }}
                        </div>
                        <div class="comment-like-icon">
                            <img src="../assets/images/comment-like.png" class="comment-like" />
                            <p class="like-num">{{ comment.likeCount }}</p>
                        </div>
                        <div class="comment-line"></div>
                    </div>
                </div>
                <!-- 点赞内容 -->
                <div class="more-like" v-if="activeTab === 'like'">
                    <div v-if="likeUsers.length === 0" style="color: #999; padding: 16px 0">
                    </div>
                    <div class="likepeople-info" v-for="(user, idx) in likeUsers" :key="idx">
                        <div class="avatar">
                            <img :src="user.userHeaderUrl" class="like-avatar" />
                        </div>
                        <div class="like-name-time">
                            <div class="like-name">
                                <span>{{ user.userNick }}</span>
                            </div>
                            <div class="like-time">
                                <span>{{ user.likeTime }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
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

.header {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #000;
    position: relative;
    padding: 14px 0px;
}

.back-icon {
    width: 22px;
    height: 22px;
    position: absolute;
    top: translateY(-50%);
    left: 10px;
}

.title {
    color: #EDEDED;
    font-family: "PingFang SC";
    font-size: 18.75px;
    font-style: normal;
    font-weight: 500;
    line-height: 34.943px;
    /* 186.364% */
}

.content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: linear-gradient(180deg, #D5E7FF 0%, #FFF 100%);
}

.name-avatar {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 6px;
    margin-top: 40px;
    width: 90%;
}

.avatar {
    border-radius: 14px;
    height: 37px;
    width: 37px;
}

.name {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 150%;
    /* 24px */
}

.share-text {
    color: #000;
    font-family: "PingFang SC";
    font-size: 16px;
    font-style: normal;
    font-weight: 500;
    line-height: 150%;
    /* 24px */


    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 90%;
    margin-top: 11px;
}
</style>