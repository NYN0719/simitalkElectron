<template>
  <div class="container">
    <div class="content-file">
      <div class="img-filetype">
        <img :src="getFileTypeImagesByUrlOrType(msgContent.fileURL,msgContent.fileType)" alt="" />
      </div>
      <div class="content-file-info">
        <p class="filename" v-if="msgContent.fileName">
          {{ formatString(msgContent.fileName, 20) }}
        </p>
        <p class="filesize" v-if="Number(msgContent.fileSize) > 0">
          {{ formatBytes(Number(msgContent.fileSize)) }}
        </p>
        <p class="filesize" v-else>
          {{ msgContent.fileSize }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { formatBytes, formatString } from "@/common/utils/index";
import { getFileTypeImagesByUrlOrType } from "@/common/utils/file";

const props = defineProps({
  chatItem: {
    type: Object,
    required: true
  }
});

const msgContent = ref(JSON.parse(props.chatItem.msgContent));

// 文件类型图标列表
const fileTypeImages = {
  0: new URL("@/assets/images/filetype/filetype_0.png", import.meta.url).href,
  1: new URL("@/assets/images/filetype/filetype_1.png", import.meta.url).href,
  2: new URL("@/assets/images/filetype/filetype_2.png", import.meta.url).href,
  3: new URL("@/assets/images/filetype/filetype_3.png", import.meta.url).href,
  4: new URL("@/assets/images/filetype/filetype_4.png", import.meta.url).href,
  5: new URL("@/assets/images/filetype/filetype_5.png", import.meta.url).href,
  6: new URL("@/assets/images/filetype/filetype_6.png", import.meta.url).href,
};

// 根据文件扩展名获取文件类型图标
const fileTypeIcon = computed(() => {
  
  const fileType = Number(msgContent.fileType);
  if (fileType >= 0 && fileType <= 6) {
    return fileTypeImages[fileType];
  }
  // 默认返回5
  return fileTypeImages[5];
});
</script>

<style scoped lang="less">
.container{background: #FFF; padding: 10px; border-radius: 5px; width: fit-content;}
.content-file {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  cursor: pointer;
  padding: 10px;
  border-radius: 5px;
  background-color: #f5f5f5;
  width: fit-content;
  min-width: 200px;
  max-width: 300px;

  .img-filetype {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 10px;
    position: relative;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  .content-file-info {
    flex: 1;
    overflow: hidden;

    .filename {
      font-size: var(--global-font-size);
      color: #333;
      line-height: 20px;
      margin-bottom: 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .filesize {
      font-size: calc(var(--global-font-size) * 0.75);
      color: #999;
      line-height: 16px;
    }
  }
}
</style> 