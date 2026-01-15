<template>
  <div class="content-card">
    <!-- 名片消息 -->
    <div class="card-info">
      <img :src="cardData.cardAvatarURL" alt="" class="card-avatar" />
      <div class="card-info-box">
        <p class="card-nick">{{ cardData.cardNick }}</p>
        <p class="card-id">{{ getI18nPath('cid') }}:{{ cardData.cardName }}</p>
      </div>
    </div>
    <p class="card-text">{{ getI18nPath('userCard') }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const cardData = computed(() => {
  if (props.chatItem.msgContent) {
    try {
      const content = typeof props.chatItem.msgContent === 'string' 
        ? JSON.parse(props.chatItem.msgContent) 
        : props.chatItem.msgContent;
      return {
        cardAvatarURL: content.cardAvatarURL || '',
        cardNick: content.cardNick || '',
        cardName: content.cardName || ''
      };
    } catch {
      return { cardAvatarURL: '', cardNick: '', cardName: '' };
    }
  }
  return {
    cardAvatarURL: props.chatItem.cardAvatarURL || '',
    cardNick: props.chatItem.cardNick || '',
    cardName: props.chatItem.cardName || ''
  };
});
</script>

<style scoped lang="less">
.content-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  background: #FFF;
  padding: 7px 12px;
  border-radius: 12px;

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