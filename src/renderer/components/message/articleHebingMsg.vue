<template>
  <div class="article-hebing-container">
    <!-- 文章消息 -->
    <div class="content-article" @click="handleArticleClick">
      <div class="article-info">
        <p class="article-preview">
          {{ parsedData.contentPreview || parsedData.content }}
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
  msg: {
    type: Object,
    required: true
  }
});

// 处理文章点击
const handleArticleClick = async () => {
  const articleId = parsedData.value?.articleId;
  if (!articleId && parsedData.value?.content) {
    const match = parsedData.value.content.match(/articledetail\/(\d+)/);
    if (match && match[1]) {
      try {
        await window.electron.ipcRenderer.invoke('open-community-window', {
          articleId: match[1]
        });
        return;
      } catch (error) {
        console.error('打开文章失败:', error);
      }
    }
  }
  if (articleId) {
    try {
      await window.electron.ipcRenderer.invoke('open-community-window', {
        articleId: articleId
      });
    } catch (error) {
      console.error('打开文章失败:', error);
    }
  } else {
    createMessage(getI18nPath('SeeArticleTips') || '请前往手机端查看');
  }
};

// 计算文章图片
const articleImage = computed(() => {
  if (props.msg.thumbnailImagesPreview && props.msg.thumbnailImagesPreview.length > 0) {
    return props.msg.thumbnailImagesPreview[0];
  }
  return simitalkImg;
});

const parsedData = computed(() => {
  try {
    // 尝试解析 articleContent（移动端合并转发中的字段）
    if (props.msg.articleContent) {
      const data = typeof props.msg.articleContent === 'string' ? JSON.parse(props.msg.articleContent) : props.msg.articleContent;
      return data;
    }
    // 尝试解析 linkContent
    if (props.msg.linkContent) {
      const data = JSON.parse(props.msg.linkContent);
      return data;
    }
    // 如果没有 linkContent，尝试解析其他可能的字段
    if (props.msg.msgContent) {
      const data = JSON.parse(props.msg.msgContent);
      return data;
    }
    if (props.msg.content) {
      return {
        content: props.msg.content,
        contentPreview: props.msg.contentPreview || props.msg.content,
        userHeadUrl: props.msg.userHeadUrl || '',
        userNick: props.msg.userNick || '未知作者'
      };
    }
    return {
      content: '',
      contentPreview: '',
      userHeadUrl: '',
      userNick: '未知作者'
    };
  } catch (e) {
    console.error('解析文章消息失败:', e);
    return {
      content: props.msg.text || '',
      contentPreview: props.msg.text || '',
      userHeadUrl: '',
      userNick: '未知作者'
    };
  }
});
</script>

<style scoped lang="less">
.article-hebing-container {
  margin: 10px 0;
}

.content-article {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  cursor: pointer;
  max-width: 220px;
  min-width: 220px;
  background-color: #fff;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid #e4e7ed;

  .article-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;

    .article-preview {
      max-width: 160px;
      height: 48px;
      font-size: 14px;
      line-height: 24px;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      word-wrap: break-word;
      white-space: normal;
      margin-right: 10px;
      color: #191919;
    }

    .article-img {
      width: 48px;
      height: 48px;
      flex-shrink: 0;
      object-fit: cover;
      border-radius: 4px;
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
      font-size: 12px;
      color: #191919;
      margin-left: 5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 120px;
    }
  }
}
</style>
  