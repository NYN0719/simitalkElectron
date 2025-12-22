<template>
  <div>
    <!-- 文章消息 -->
    <div
      class="content-article"
      @click="handleArticleClick"
    >
      <div class="article-info">
        <p class="article-preview">
          {{ chatItem.contentPreview || chatItem.content }}
        </p>
        <img
          :src="articleImage"
          alt=""
          class="article-img"
        />
      </div>
      <div class="article-userinfo" v-if="parsedData.userHeadUrl || parsedData.userNick">
        <img
          v-if="parsedData.userHeadUrl"
          :src="parsedData.userHeadUrl"
          alt=""
          class="article-userheader"
        />
        <p class="article-username" v-if="parsedData.userNick">{{ parsedData.userNick }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { createMessage } from "@/common/plugins/globalMessage";
import useI18nPath from "@/hook/useI18n";
import simitalkImg from '@/assets/images/simitalk.png';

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

// 处理文章点击
const handleArticleClick = () => {
  if (props.multiSelect) {
    return null;
  }
  return tostClick();
};

// 计算文章图片
const articleImage = computed(() => {
  if (props.chatItem.thumbnailImagesPreview && props.chatItem.thumbnailImagesPreview.length > 0) {
    return props.chatItem.thumbnailImagesPreview[0];
  }
  return simitalkImg;
});

const parsedData = computed(() => {
  // 调试：打印原始数据
  try {
    // 尝试解析 msgContent
    const data = JSON.parse(props.chatItem.msgContent);
    
    // 注意：userHeadUrl 和 userNick 应该来自文章内容本身（文章作者信息）
    // 而不是发送这条消息的人的信息，所以不要从 chatItem 获取
    
    // 判断 messageType 是否为 25，并进行替换
    if (data.quoteData?.messageType === 25) {
      data.text = data.text?.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
    } else {
      data.text = data.text?.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
    }
    return data;
  } catch (e) {
    console.error('解析文章消息失败:', e);
    // 解析失败时，返回一个包含基本信息的对象
    return {
      content: props.chatItem.msgContent || '',
      contentPreview: props.chatItem.msgContent || '',
      userHeadUrl: '',
      userNick: '未知作者'
    };
  }
});

const tostClick = () => {
  createMessage(getI18nPath('SeeArticleTips'));
};
</script>

<style scoped lang="less">
.content-article {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  cursor: pointer;
  max-width: 220px;
  min-width: 220px;

  .article-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;

    .article-preview {
      // min-width: 120px;
      max-width: 160px;
      height: 48px;
      font-size: var(--global-font-size);
      line-height: 24px;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      word-wrap: break-word;
      white-space: normal;
      margin-right: 10px;
    }

    .article-img {
      width: 48px;
      height: 48px;
      flex-shrink: 0;
    }
  }

  .article-userinfo {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    width: 100%;
    border-top: 1px solid #a0a0a82f;
    padding-top: 10px;
    margin-top: 10px;

    .article-userheader {
      width: 16px;
      height: 16px;
      border-radius: 12px;
    }

    .article-username {
      font-size:12px;
      color: #191919;
      margin-left: 5px;
    }
  }
}
</style> 