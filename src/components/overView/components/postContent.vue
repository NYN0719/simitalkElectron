<script setup>
import { defineProps, defineEmits, ref, onMounted, onUnmounted } from "vue";
import { useContextMenu, textSelectableStyle } from '@/utils/contextMenu';
import ContextMenu from '@/components/common/ContextMenu.vue';

const props = defineProps({
  contentPreview: String,
  content: String,
  topics: Array,
  thumbnailImages: Array,
  images: Array, // 原图数组
  groupHeadUrl: String,
  groupName: String,
  groupCurrenPersonNum: Number,
  processTextWithLinks: Function,
});

 const emit = defineEmits(["click", "more", "imagePreview"]);
 
 // 用于“更多图片覆盖层”的预览触发
 const overlayImageRef = ref(null)
 
 // 内容引用
 const contentRef = ref(null)
 
 // 使用右键菜单工具
 const {
   showContextMenu,
   contextMenuPosition,
   handleContextMenu,
   copySelectedText,
   handleClickOutside: contextMenuClickOutside
 } = useContextMenu({
   getFullTextContent: () => {
     // 获取帖子内容，不包括话题标签
     if (contentRef.value) {
       return contentRef.value.innerText || contentRef.value.textContent || '';
     }
     return '';
   }
 });

// 判断是否显示更多内容
const showMoreContent = (content) => {
  return content && content.length > 300;
};

const handleClick = () => {
  emit("click");
};

const handleMore = () => {
  emit("more");
};

// 添加全局点击监听
onMounted(() => {
  document.addEventListener('click', contextMenuClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', contextMenuClickOutside)
})
</script>

<template>
  <div class="post-content">
    <div class="card-text" @click="handleClick">
      <div
        class="card-text-content"
        v-html="processTextWithLinks(contentPreview)"
        @contextmenu="handleContextMenu"
        ref="contentRef"
        :style="textSelectableStyle"
      ></div>
      <span
        v-if="showMoreContent(content)"
        class="more-text"
        @click.stop="handleMore"
      >
        ...More</span
      >
      <div 
        class="card-text-topic" 
        v-for="(topic, idx) in topics" 
        :key="idx"
        @contextmenu="handleContextMenu"
        :style="textSelectableStyle"
      >
        <div class="Newtopic">#</div>
        {{ topic }}
      </div>
    </div>
    <div class="card-img" v-if="thumbnailImages && thumbnailImages.length">
      <div
        class="image-grid"
        :class="{
          'count-1': thumbnailImages.length === 1,
          'count-2': thumbnailImages.length === 2,
          'count-3': thumbnailImages.length === 3,
          'count-4plus': thumbnailImages.length > 3
        }"
      >
        <template v-for="(src, idx) in thumbnailImages.slice(0, 4)" :key="idx">
          <!-- 第四张且还有更多：显示遮罩并触发 overlay 预览 -->
          <div
            v-if="idx === 3 && thumbnailImages.length > 4"
            class="image-item more-images-overlay"
            @click.stop
          >
            <el-image
              ref="overlayImageRef"
              :src="src"
              :preview-src-list="images"
              class="image"
              :initial-index="idx"
              :preview-teleported="true"
              fit="cover"
            />
            <div class="overlay-content" @click="handleClick">
              <span class="more-count">+{{ thumbnailImages.length - 4 }}</span>
            </div>
          </div>
          <!-- 常规图片单元 -->
          <el-image
            v-else
            :src="src"
            :preview-src-list="images"
            class="image-item image"
            :initial-index="idx"
            :preview-teleported="true"
            fit="cover"
          />
        </template>
      </div>
    </div>
    <div
      class="card-group"
      v-if="groupHeadUrl && groupName && groupCurrenPersonNum"
      @click="handleClick"
    >
      <div class="group-info">
        <div class="group-head">
          <img v-lazy="groupHeadUrl" class="group-avatar" />
          <div class="group-name">
            <span>{{
              groupName && groupName.length > 10
                ? groupName.slice(0, 10) + "..."
                : groupName
            }}</span>
            <img src="@/assets/images/group-icon.png" class="group1" />
          </div>
        </div>
        <div class="group-num">
          <span
            >{{ $t("homeView.message.member") }}({{
              groupCurrenPersonNum
            }})</span
          >
          <img src="@/assets/images/group-icon2.png" class="group2" />
        </div>
      </div>
    </div>
    
    <!-- 右键菜单 -->
    <ContextMenu 
      :show="showContextMenu" 
      :position="contextMenuPosition"
      @copy="copySelectedText"
    />
  </div>
</template>

<style scoped>
.post-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.card-text {
  justify-content: flex-start;
  align-items: flex-start;
  flex-wrap: wrap;
  width: 95%;
  margin-top: 10px;
}

.card-text-content {
  color: #1a1a1a;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 16px;
  font-style: normal;
  font-weight: 400;
  line-height: 20px;
  word-break: break-word;
  overflow-wrap: anywhere;
  box-sizing: border-box;
  max-width: 100%;
}

.card-text-topic {
  color: #3d8af5;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  margin-top: 5px;
  border-radius: 47px;
  border: 1px solid rgba(61, 138, 245, 0.3);
  width: fit-content;
  padding: 6px;
  display: flex;
  align-items: center;
}

.Newtopic {
  color: #fff;
  background-color: #3d8af5;
  border-radius: 50%;
  width: fit-content;
  padding: 2px 6px;
  font-size: 14px;
  margin-right: 2px;
}

.card-img {
  display: flex;
  margin-top: 20px;
  width: 95%;
  max-height: 400px;
  min-height: 200px;
  cursor: pointer;
}

/* 统一的网格布局容器 */
.image-grid {
  display: grid;
  gap: 2px;
  width: 100%;
  height: 100%;
}

/* 1 张：占满并圆角 */
.image-grid.count-1 {
  grid-template-columns: 1fr;
  grid-auto-rows: 1fr;
  max-height: 400px;
}
.image-grid.count-1 .image {
  width: 100%;
  height: auto;
  max-height: 400px;
  object-fit: cover;
  border-radius: 8px;
}

/* 2 张：左右平分 */
.image-grid.count-2 {
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: 200px;
}
.image-grid.count-2 .image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.image-grid.count-2 .image-item:nth-child(1) {
  border-radius: 8px 0 0 8px;
  overflow: hidden;
}
.image-grid.count-2 .image-item:nth-child(2) {
  border-radius: 0 8px 8px 0;
  overflow: hidden;
}

/* 3 张：左 1 大，右 2 小上下 */
.image-grid.count-3 {
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  height: 400px;
}
.image-grid.count-3 .image-item:nth-child(1) {
  grid-row: 1 / span 2;
  grid-column: 1 / 2;
  border-radius: 8px 0 0 8px;
  overflow: hidden;
}
.image-grid.count-3 .image-item:nth-child(2) {
  grid-row: 1 / 2;
  grid-column: 2 / 3;
  border-radius: 0 8px 0 0;
  overflow: hidden;
}
.image-grid.count-3 .image-item:nth-child(3) {
  grid-row: 2 / 3;
  grid-column: 2 / 3;
  border-radius: 0 0 8px 0;
  overflow: hidden;
}
.image-grid.count-3 .image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 4 张及以上：2x2 */
.image-grid.count-4plus {
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  height: 400px;
}
.image-grid.count-4plus .image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.image-grid.count-4plus .image-item:nth-child(1) {
  border-radius: 8px 0 0 0;
  overflow: hidden;
}
.image-grid.count-4plus .image-item:nth-child(2) {
  border-radius: 0 8px 0 0;
  overflow: hidden;
}
.image-grid.count-4plus .image-item:nth-child(3) {
  border-radius: 0 0 0 8px;
  overflow: hidden;
}
.image-grid.count-4plus .image-item:nth-child(4) {
  border-radius: 0 0 8px 0;
  overflow: hidden;
}

/* 覆盖层（用于 4+ 的第 4 张） */
.image-item.more-images-overlay {
  position: relative;
  overflow: hidden;
}
.image-item .overlay-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: inherit;
}

/* 单张图片样式 */
.single-image {
  width: 100%;
}

.card-img-icon {
  width: 100%;
  object-fit: cover;
  border-radius: 8px;
  height: 100%;
}

/* 两张图片样式：左右平分 */
.two-images {
  display: flex;
  gap: 2px;
  width: 100%;
  height: 200px;
}

.two-img-item {
  width: 50%;
  object-fit: cover;
  height: 100%;
}

.two-img-item:first-child {
  border-radius: 8px 0 0 8px;
}

.two-img-item:last-child {
  border-radius: 0 8px 8px 0;
}

/* 三张图片样式：左边大图，右边两张小图 */
.three-images {
  display: flex;
  gap: 2px;
  width: 100%;
}

.three-left {
  width: 50%;
  height: 100%;
}

.three-left-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px 0 0 8px;
}

.three-right {
  width: 50%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.three-right-img:first-child {
  width: 100%;
  height: calc(50% - 1px);
  object-fit: cover;
  border-radius: 0 8px 0 0;
}

.three-right-img:last-child {
  width: 100%;
  height: calc(50% - 1px);
  object-fit: cover;
  border-radius: 0 0 8px 0;
}

/* 四张及以上图片样式：2x2网格 */
.four-plus-images {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
}

.grid-row {
  display: flex;
  gap: 2px;
  height: calc(50% - 1px);
}

.grid-img {
  width: 50%;
  height: 100%;
  object-fit: cover;
}

/* 四宫格每个位置的圆角 */
.grid-row:first-child .grid-img:first-child {
  border-radius: 8px 0 0 0;
}

.grid-row:first-child .grid-img:last-child {
  border-radius: 0 8px 0 0;
}

.grid-row:last-child .grid-img:first-child {
  border-radius: 0 0 0 8px;
}

.grid-row:last-child .grid-img:last-child {
  border-radius: 0 0 8px 0;
}

.more-images-overlay {
  position: relative;
  overflow: hidden;
}

.grid-img-bg {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.overlay-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0 0 8px 0;
}

.more-count {
  color: #fff;
  font-size: 24px;
  font-weight: bold;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}

.card-group {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  background-color: #f1f1f1;
  width: 95%;
  margin-top: 8px;
  border-radius: 8px;
}

.group-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #f1f1f1;
  margin-left: 10px;
  width: 95%;
  padding: 5px 0px;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.group-name {
  display: flex;
  align-items: center;
  margin-left: 10px;
}

.group-avatar {
  width: 37px;
  height: 37px;
  border-radius: 10px;
}

.group-num {
  display: flex;
  align-items: center;
  margin-right: 10px;
  gap: 10px;
}

.group1 {
  width: 20px;
  height: 20px;
  margin-left: 10px;
}

.group2 {
  width: 7px;
  height: 14px;
}

.more-text {
  color: #3d8af5;
  cursor: pointer;
  margin-left: 2px;
  font-feature-settings: "liga" off, "clig" off;
  font-family: Helvetica;
  font-size: 16px;
  font-style: normal;
  font-weight: 400;
  line-height: 1.2;
}

.text-link {
  color: #3d8af5;
  text-decoration: underline;
  cursor: pointer;
  word-break: break-all;
  font-size: inherit;
  font-family: inherit;
}
</style>

