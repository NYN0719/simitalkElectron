<template>
  <div>
    <!-- 名片消息  -->
    <div
      class="content-card"
      @click="handleCardClick($event)"
    >
      <div class="card-info">
        <img :src="chatItem.cardAvatarURL" alt="" class="card-avatar" />
        <div class="card-info-box">
          <p class="card-nick">{{ chatItem.cardNick }}</p>
          <p class="card-id">{{ getI18nPath('cid') }}:{{ chatItem.cardName }}</p>
        </div>
      </div>
      <p class="card-text">{{ getI18nPath('userCard') }}</p>
    </div>
  </div>
</template>

<script setup>
import { useChatStore } from "@/store/pinia";
import { getUserInfo, getState } from "@/store";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  },
  multiSelect: {
    type: Boolean,
    default: false
  }
});

const handleCardClick = (event) => {
  if (props.multiSelect) {
    return null;
  }
  return cardInfoFun(event, props.chatItem);
};

const chatStore = useChatStore();

// 点击名片
const cardInfoFun = async (event, cardInfo) => {
  let msgContent = JSON.parse(cardInfo.msgContent);
  const userInfo = await getUserInfo();
  const friendListObj = await getState("fiendList");
  const friend = friendListObj
    .flatMap((friend) => friend.data)
    .find((item) => item.userId === msgContent.cardID);
  const userInfoObj = {
    markName: friend?.markName || "",
    userNick: friend?.userNick || msgContent.cardNick,
    userHeadUrl: msgContent.cardAvatarURL,
    userId: msgContent.cardID,
    addCardType: 0,
  };
  if (friend) {
    const userInfoCardObj = {
      show: true,
      x: event.pageX - 100,
      y: event.pageY,
      userInfo: {
        isFriend: true,
        isMe: userInfo.id == msgContent.cardID ? true : false,
        ...userInfoObj,
      },
    };
    chatStore.setUserInfoCard(userInfoCardObj);
  } else {
    const userInfoCardObj = {
      show: true,
      x:
        userInfo.id != msgContent.cardID
          ? event.pageX - 200
          : event.pageX - 200,
      y: event.pageY,
      userInfo: {
        isFriend: false,
        isMe: userInfo.id == msgContent.cardID ? true : false,
        ...userInfoObj,
      },
    };
    chatStore.setUserInfoCard(userInfoCardObj);
  }
};
</script>

<style scoped lang="less">
.content-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  cursor: pointer;

  .card-info {
    display: flex;
    align-items: center;

    .card-avatar {
      width: 48px;
      height: 48px;
      border-radius: 13px;
    }

    .card-info-box {
      width: 200px;
      height: 44px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      margin-left: 10px;

      .card-nick {
        font-size: var(--global-font-size);
        color: #191919;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        padding-bottom: 2px;
      }

      .card-id {
        font-size: calc(var(--global-font-size) * 0.75);
        color: #999;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }

  .card-text {
    width: 100%;
    font-size: calc(var(--global-font-size) * 0.875);
    color: #999;
    border-top: 1px solid #a0a0a82f;
    padding-top: 10px;
    margin-top: 10px;
  }
}
</style> 