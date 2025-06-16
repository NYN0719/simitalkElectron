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
          src="@/assets/images/img_article.png"
          alt=""
          class="article-img"
        />
      </div>
      <div class="article-userinfo">
        <img
          :src="chatItem.userHeadUrl"
          alt=""
          class="article-userheader"
        />
        <p class="article-username">{{ parsedData.userNick }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { createMessage } from "@/common/plugins/globalMessage";
import { useI18n } from "vue-i18n";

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

const i18n = useI18n();

// 处理文章点击
const handleArticleClick = () => {
  if (props.multiSelect) {
    return null;
  }
  return tostClick();
};

const parsedData = computed(() => {
  try {
    const data = JSON.parse(props.chatItem.msgContent);
    // 判断 messageType 是否为 25，并进行替换
    if (data.quoteData?.messageType === 25) {
      data.text = data.text.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
    } else {
      data.text = data.text.replace(/\*\n/g, "\n").replace(/\*\\n/g, "\n");
    }
    return data;
  } catch (e) {
    return props.chatItem.msgContent;
  }
});

const tostClick = () => {
  createMessage(i18n.t('message.render.components.chatItems.chatItemArticle.SeeArticleTips'));
};
</script>

<style scoped lang="less">
.content-article {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  cursor: pointer;

  .article-info {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .article-preview {
      min-width: 150px;
      max-width: 200px;
      height: 48px;
      /* 高度设置为2行的高度，具体数值根据行高调整 */
      font-size: 14px;
      line-height: 24px;
      /* 行高 */
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      /* 限制显示的行数为2行 */
      -webkit-box-orient: vertical;
      word-wrap: break-word;
      /* 确保单词在达到指定宽度时换行 */
      white-space: normal;
      /* 确保文本在达到指定宽度时换行 */
    }

    .article-img {
      width: 48px;
      height: 48px;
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
      border-radius: 50%;
    }

    .article-username {
      font-size: 14px;
      color: #191919;
      margin-left: 5px;
    }
  }
}
</style> 