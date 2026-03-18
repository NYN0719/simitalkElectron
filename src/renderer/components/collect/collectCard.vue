<template>
  <div class="collect-card">
    <div v-if="isShowOriginAuthor" class="collect-forward-origin">
      <span class="collect-forward-origin-label">转自:</span>
      <div class="collect-forward-origin-avatar" style="cursor: pointer;" @click.stop="showCard($event, originAuthor.userId, originAuthor)">
        <AvatarImage
          :src="originAuthor.avatar"
          :name="`origin-${originAuthor.userId || originAuthorDisplayName}`"
        />
      </div>
      <span class="collect-forward-origin-name" style="cursor: pointer;" @click.stop="showCard($event, originAuthor.userId, originAuthor)">{{ originAuthorDisplayName }}</span>
    </div>
    <div class="collect-forward-origin-divider" v-if="isShowOriginAuthor"></div>
    <slot></slot>
    <div class="item-info">
      <div class="sender-name">
        <template v-if="isSystemForward">
          <img :src="systemNoticeConfig.iconUrl" class="brand-icon" v-if="systemNoticeConfig.iconUrl" />
          <span>{{ systemNoticeConfig.info || 'SimiTalk' }}</span>
        </template>
        <template v-else>
          {{ item.sendUserName || getI18nPath('unknownUser') }}
        </template>
      </div>
      <div class="create-time">{{ formatDay(item.createTime) }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from "vue";
import { formatDay } from "@/common/utils/time";
import useI18nPath from "@/hook/useI18n";
import { getState, getUserInfo } from "@/store";
import AvatarImage from "@/components/AvatarImage.vue";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const locale = localStorage.getItem('language');
const systemNoticeConfig = ref({});

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const isSystemForward = computed(() => props.item.fileType === '14');
const chatStore = useChatStore();

const showCard = async (event, id, objInfo) => {
  if (!id) return;
  const userInfo = await getUserInfo();
  if (userInfo.id == id) return;
  const friend = await window.api.getFriendByUserId(id);
  const isMyFriend = await chatStore.getIsFriendFn(id);
  objInfo.isFriend = friend ? true : false;
  objInfo.userHeadUrl = objInfo.avatar;
  objInfo.userId = id;

  let x = event.pageX;
  let y = event.pageY > 410 ? event.pageY - 200 : event.pageY;
  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;
  const cardWidth = 300;
  const cardHeight = 400;
  if (x + cardWidth > screenWidth) x = screenWidth - cardWidth - 10;
  if (y + cardHeight > screenHeight) y = screenHeight - cardHeight - 10;
  if (x < 10) x = 10;
  if (y < 10) y = 10;

  chatStore.setUserInfoCard({
    show: true,
    x,
    y,
    userInfo: { ...(friend ? friend : objInfo), isFriend: isMyFriend },
  });

  let userUserInfoObj = await useAsyncData("userUserInfo", { userId: id });
  if (friend) {
    chatStore.setUserInfoCard({
      show: true,
      x,
      y,
      userInfo: {
        isFriend: isMyFriend,
        isMe: false,
        labels: userUserInfoObj?.content?.data?.labels || [],
        ...friend,
      },
    });
    const sessionItem = chatStore.sessionList.find(
      (item) => item.thirdID === userUserInfoObj?.content?.data?.userId
    );
    if (sessionItem) {
      sessionItem.sessionName = friend.markName || friend.userNick;
      updateSessionobj(sessionItem);
    }
  } else if (userUserInfoObj?.resultCode === "200") {
    chatStore.setUserInfoCard({
      show: true,
      x,
      y,
      userInfo: {
        isFriend: isMyFriend,
        isMe: false,
        ...userUserInfoObj.content.data,
        userNick: objInfo.nickName || userUserInfoObj.content.data.userNick,
        labels: userUserInfoObj.content.data.labels || [],
      },
    });
  }
  window.api.downloadAvatar(`user-${id}`, userUserInfoObj?.content?.data?.userHeadUrl);
};

const originAuthor = computed(() => {
  const raw = props.item?.messageOrigin ?? null;
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  if (typeof raw !== "string") return { name: String(raw) };
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : { name: raw };
  } catch (e) {
    return { name: raw };
  }
});

const originAuthorDisplayName = computed(() => {
  const oa = originAuthor.value;
  if (!oa) return "";
  const name = (
    oa.name ||
    oa.userNick ||
    oa.nickName ||
    oa.userName ||
    oa.markName ||
    (oa.userId != null ? String(oa.userId) : "")
  );
  if (name.length > 8) {
    return name.substring(0, 8) + "...";
  }
  return name;
});

const isShowOriginAuthor = computed(() => {
  return !!originAuthor.value && !!originAuthorDisplayName.value;
});

onMounted(async () => {
  const config = await getState("systemNoticeConfig") || {};
  systemNoticeConfig.value = config[locale] || {};
});
</script>
<style lang="less" scoped>
.collect-card {
  flex: 1;
  min-width: 0;
  background-color: initial;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  padding: 20px;
  display: flex;
  flex-direction: column;
  cursor: pointer;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .collect-forward-origin {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: #555;
    margin-bottom: 4px;

    .collect-forward-origin-label {
      flex-shrink: 0;
      color: #555;
    }

    .collect-forward-origin-avatar {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;
    }

    .collect-forward-origin-name {
      min-width: 0;
      max-width: 260px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #3d8af5;
      font-weight: 500;
    }
  }

  .collect-forward-origin-divider {
    height: 1px;
    background-color: #f0f0f0;
    margin-bottom: 8px;
    margin-left: -20px;
    margin-right: -20px;
  }

  .item-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 12px;
    .sender-name {
      font-size: 15px;
      color: #333;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: 1.1;
      max-width: calc(100vw - 600px);
      display: flex;
      align-items: center;
    }
    .brand-icon{
      width: 16px;
      height: 16px;
      margin: 4px;
    }
    .create-time {
      font-size: 15px;
      color: #333;
      margin-left: 8px;
      flex-shrink: 0;
    }
  }
}
</style>
