<template>
  <div class="media-preview">
    <!-- 顶部工具栏 -->
    <div class="toolbar" :style="{ paddingLeft: isMac ? '80px' : '20px' }">
      <!-- 仅仅预览的模块，不支持其他功能 欢迎语中使用-->
      <div class="toolbar-left" v-if="moduleName === 'preview'">
        <template v-if="mediaType === 'image'">
          <div class="nav-item" :data-title="getI18nPath('zoomOut')"><el-icon @click="zoomOut"><ZoomOut /></el-icon></div>
          <div class="nav-item" :data-title="getI18nPath('zoomIn')"><el-icon @click="zoomIn"><ZoomIn /></el-icon></div>
          <div class="nav-item" :data-title="isFitWindow ? getI18nPath('scaleToOriginal') : getI18nPath('fitToWindow')" @click="toggleFitMode">
            <el-icon>
              <ScaleToOriginal v-if="isFitWindow"/>
              <img v-else :src="bigWindow" class="icon-big-window" alt="">
          </el-icon>
          </div>
          <div class="nav-item" :data-title="getI18nPath('rotateLeft')"><el-icon @click="rotateLeft"><RefreshLeft /></el-icon></div>
          <div class="nav-item" :data-title="getI18nPath('rotateRight')"><el-icon @click="rotateRight"><RefreshRight /></el-icon></div>
        </template>
      </div>
      <div class="toolbar-left" v-else>
        <div class="nav-item" :data-title="getI18nPath('prev')"><el-icon @click="prevMedia"><Back /></el-icon></div>
        <div class="nav-item" :data-title="getI18nPath('next')"><el-icon @click="nextMedia"><Right /></el-icon></div>
        <div class="nav-item" :data-title="getI18nPath('showAllMedia')"><el-icon @click="showAllMedia" :class="{ 'active-menu': isShowExpand }"><Menu /></el-icon></div>
        <el-divider direction="vertical" :style="{ borderColor: '#ccc' }" />
        <template v-if="mediaType === 'image'">
          <div class="nav-item" :data-title="getI18nPath('zoomOut')"><el-icon @click="zoomOut"><ZoomOut /></el-icon></div>
          <div class="nav-item" :data-title="getI18nPath('zoomIn')"><el-icon @click="zoomIn"><ZoomIn /></el-icon></div>
          <div class="nav-item" :data-title="isFitWindow ? getI18nPath('scaleToOriginal') : getI18nPath('fitToWindow')" @click="toggleFitMode">
            <el-icon >
              <ScaleToOriginal v-if="isFitWindow"/>
              <img v-else src="@/assets/bigwindow.png" class="icon-big-window" alt="">
            </el-icon>
          </div>
          <div class="nav-item" :data-title="getI18nPath('rotateLeft')"><el-icon @click="rotateLeft"><RefreshLeft /></el-icon></div>
          <div class="nav-item" :data-title="getI18nPath('rotateRight')"><el-icon @click="rotateRight"><RefreshRight /></el-icon></div>
        </template>
        <div class="nav-item" :data-title="getI18nPath('save')" v-if="source !== PREVIEW_SOURCE.SYSTEM_NOTICE"><el-icon @click="saveMedia"><Download /></el-icon></div>
        <el-button type="primary" plain class="view-big-image" size="small"  v-if="showBigImage" @click="downLoadBigImage">{{getI18nPath('viewBigImage')}}</el-button>
      </div>
      <!-- 更多 -->
      <div class="toolbar-right" :style="{ paddingRight: isMac ? '1px' : '100px' }">
        <MediaPreviewMore 
          v-if="showMore"
          :moduleName="moduleName"
          :currentMedia="currentMedia"
          :source="source"
          @forward="handleMoreForward"
          @collect="handleMoreCollect"
        />
        <el-divider v-if="showMore" direction="vertical" :style="{ borderColor: '#ccc' }" />

        <div class="nav-item" :class="{macTitleLeft:isMac}" :data-title="getI18nPath(isPinned ? 'unpin' : 'pin')" @click="pins">
          <el-icon :class="{ 'pinned': isPinned }">
            <svg class="icon-pins" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
              <path d="M697.9 192.1c-4.5 23.1-11.4 45.2-20.7 66-13.1 29.5-30.3 55-51 75.6-21 21-31 49.9-27.4 79.3 3.6 29.6 20.3 55.4 45.9 70.8 33.2 20 62 47.8 83.1 80.4 15 23.1 26.3 48.8 33.1 75.5H264.1c6.9-26.7 18.1-52.4 33.1-75.5 21.1-32.5 49.9-60.3 83.1-80.4 25.6-15.4 42.3-41.2 45.9-70.8 3.6-29.5-6.4-58.4-27.4-79.3-20.7-20.7-37.9-46.1-51-75.6-9.3-20.8-16.2-43-20.7-66h370.8m36.7-64H290.3c-18.7 0-33.5 15.9-31.9 34.5 7.5 87.5 43 164.5 95.1 216.4 14.7 14.7 11.5 39.3-6.3 50.1-83.4 50.3-142.1 137.5-153.3 239-2.1 19 12.7 35.6 31.8 35.6h573.5c19.1 0 33.9-16.6 31.8-35.6-11.2-101.5-69.9-188.8-153.3-239-17.8-10.8-21.1-35.4-6.3-50.1 52.1-52 87.7-128.9 95.1-216.4 1.6-18.5-13.2-34.5-31.9-34.5z" fill="currentColor"></path>
              <path d="M513 643c-17.6 0-32 14.4-32 32v218c0 17.6 14.4 32 32 32s32-14.4 32-32V675c0-17.6-14.4-32-32-32z" fill="currentColor"></path>
            </svg>
          </el-icon>
        </div>  
      </div>
    </div>
    <div class="media-container-wrapper" @contextmenu.stop="handleContextMenu($event)">
      <div
        class="media-container"
        @mousemove="showNavigation = true"
        @mouseleave="showNavigation = false"
      >
        <!-- 图片预览 -->
        <img
          v-if="mediaType === 'image'"
          :src="mediaUrl"
          class="preview-media preview-image"
          @error="onImageError"
          :style="imageStyle"
          @mousedown="startDrag"
          @wheel="handleWheel"
        />
        <!-- 视频预览 -->
        <div
          v-else-if="mediaType === 'video' && readyShow"
          class="video-container"
        >
          <video
            ref="videoRef"
            class="video-js vjs-big-play-centered preview-media vjs-wechat-skin"
          ></video>
          <!-- 自定义加载动画 -->
          <div v-show="isVideoLoading" class="custom-loading-spinner">
            <div class="spinner-ring"></div>
          </div>
        </div>

        <!-- 导航按钮 -->
        <div
          class="navigation-buttons"
          v-show="showNavigation && currentMediaList.length > 1"
        >
          <div
            class="nav-btn prev"
            @click="prevMedia"
            :class="{ disabled: currentIndex === 0 }"
          >
            <el-icon><ArrowLeftBold /></el-icon>
          </div>
          <div
            class="nav-btn next"
            @click="nextMedia"
            :class="{ disabled: currentIndex === currentMediaList.length - 1 }"
          >
            <el-icon><ArrowRightBold /></el-icon>
          </div>
        </div>
      </div>
      <div class="all-media-list" v-show="isShowExpand">
        <VirtualGrid
          :data="currentMediaList"
          item-key="src"
          :item-height="50"
          :items-per-row="3"
          :row-gap="10"
          :column-gap="10"
          :buffer="100"
        >
          <template #default="{ item, index }">
            <div
              class="all-media-item"
              @click="selectMedia(index)"
              :class="{ activeMediaItem: index == currentIndex }"
            >
              <img v-if="item.type === 'image'" :src="item.src" alt="" />
              <template v-else-if="item.type === 'video'">
                <video :src="item.src" alt=""></video>
                <div class="playClass-container">
                  <div class="playClass"></div>
                </div>
              </template>
            </div>
          </template>
        </VirtualGrid>
      </div>
    </div>
    
    <!-- 右键菜单 -->
    <MediaContextMenu
      :visible="contextMenuVisible"
      :position="contextMenuPosition"
      :mediaType="mediaType"
      :moduleName="moduleName"
      :source="source"
      @close="contextMenuVisible = false"
      @copy="handleContextCopy"
      @forward="handleContextForward"
      @saveAs="handleContextSaveAs"
      @collect="handleContextCollect"
    />
    
    <!-- 转发弹窗 -->
    <ForwardSession
      v-if="forwardSessionShow"
      v-model:forwardSessionShow="forwardSessionShow"
      :forwardMsgList="forwardMsgList"
      :forwardType="forwardType"
      :sessionListData="sessionListData"
      @submitForwardComplete="handleForwardComplete"
    />
  </div>
</template>

<script setup>
import {
  ref,
  onMounted,
  watch,
  onBeforeUnmount,
  nextTick,
  computed,
} from "vue";
import { useRoute } from "vue-router";
import { useEventListener } from "@vueuse/core";
import {
  ArrowLeftBold,
  ArrowRightBold,
  ZoomIn,
  ZoomOut,
  RefreshLeft,
  RefreshRight,
  Download,
  ScaleToOriginal,
  Back,
  Right,
  Menu,
  MoreFilled
} from "@element-plus/icons-vue";
import { createMessage } from "@/common/plugins/globalMessage";
import videojs from "video.js";
import "video.js/dist/video-js.css";
import useI18nPath from "@/hook/useI18n";
import VirtualGrid from "@/components/VirtualGrid.vue";
import { PREVIEW_SOURCE , PREVIEW_MODULE } from "@/constants/index";
import { encodeFileUrl } from "@/common/utils";
import MediaPreviewMore from "@/components/mediaPreview/more.vue";
import MediaContextMenu from "@/components/mediaPreview/contextMenu.vue";
import ForwardSession from "@/components/forwardSession.vue";
import {
  copyFileToClipboard,
  forwardMediaMessage,
  collectMediaMessage,
} from '@/utils/mediaPreviewUtils';
import HebingMsg from "../components/message/hebingMsg.vue";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const ipcRenderer = window.electron.ipcRenderer;
const mediaUrl = ref("");
const mediaType = ref("");
const route = useRoute();
const videoRef = ref(null);
const readyShow = ref(true);
const isVideoLoading = ref(false);

// 媒体列表相关
const currentMediaList = ref([]);
const currentIndex = ref(0);
// 图片样式控制
const imageStyle = ref({
  transform: "scale(1) rotate(0deg)",
  cursor: "grab",
});
const scale = ref(1);
const maxScale = 10;
const rotation = ref(0);
const position = ref({ x: 0, y: 0 });
const isDragging = ref(false);
const dragStart = ref({ x: 0, y: 0 });
const isFitWindow = ref(true); // 是否自适应窗口（默认true）
const fitScale = ref(1); // 自适应窗口时的缩放比例
const moduleName= ref('')
const source = ref('');
const queryState = ref({});

// 控制导航按钮显示
const showNavigation = ref(false);
const showMore = computed(() => {
  if (source.value === PREVIEW_SOURCE.SYSTEM_NOTICE) return false;
  return moduleName.value == 'chat' || moduleName.value == PREVIEW_MODULE.COLLECT
});
let player = null;
const msgSource = ref('')
// 初始化URL和获取媒体列表
const initUrl = async (query) => {
  // console.log('initUrl',query)
  if(query.source === PREVIEW_SOURCE.SYSTEM_NOTICE){
    return;
  }
  const { url, type, source, clientMsgID, thirdID, thirdType, id } = query;
  msgSource.value = source

  mediaUrl.value = encodeFileUrl(url);
  mediaType.value = type || "image";

  // 重置图片样式
  scale.value = 1;
  rotation.value = 0;
  position.value = { x: 0, y: 0 };
  nextTick(() => {
    if(mediaType.value === 'image'){
      isFitWindow.value ? fitToWindow(url) : scaleToOriginal()
    }
  });
  // 从主进程获取媒体列表
  const result = await ipcRenderer.invoke("get-media-list", {
    thirdID,
    thirdType,
    source,
    clientMsgID,
  });

  if (result && result.length > 0) {
    currentMediaList.value = result.map((item) => ({
      ...item,
      src: `file://${decodeURIComponent(item.localUrl)}`,
      type: item.type,
    }));
    // 找到当前媒体在列表中的索引
    if(source===PREVIEW_SOURCE.CHAT){
        currentIndex.value = currentMediaList.value.findIndex(
        (item) => item.clientMsgID == clientMsgID
      );
    }else{
        currentIndex.value = currentMediaList.value.findIndex(
        (item) => item._id == id
      );
    }
  }
  getCurrentImageIsBigImage()
};

const initCollectMedia = async (query)=>{
  const { url, type, id, module, source, collectId } = query;
  mediaUrl.value = encodeFileUrl(url);
  mediaType.value = type || "image";

  // 重置图片样式
  scale.value = 1;
  rotation.value = 0;
  position.value = { x: 0, y: 0 };
  updateImageStyle();

  // 从主进程获取媒体列表
  const result = await ipcRenderer.invoke("get-media-list", {
    id,
    collectId,
    module,
    source
  });
  if (result && result.length > 0) {
    currentMediaList.value = result.map((item) => ({
      ...item,
      src: `file://${decodeURIComponent(item.localUrl)}`,
      type: item.type,
    }));
    // 找到当前媒体在列表中的索引
    if(source===PREVIEW_SOURCE.CHAT){
      currentIndex.value = currentMediaList.value.findIndex(
          (item) => item.id == id && item.collectId == collectId
        );
      }else{
        currentIndex.value = currentMediaList.value.findIndex(
        (item) => item._id == id
      );
    }
     nextTick(() => {
      if(mediaType.value === 'image'){
        isFitWindow.value ? fitToWindow(url) : scaleToOriginal()
      }
    });
  }
}
const currentMedia = computed(() => {
  return currentMediaList.value[currentIndex.value];
});

const isDownloadBigImage = ref(true)
const showBigImage = computed(()=>{
  if(msgSource.value === 'chat' && mediaType.value === 'image'){
    return !isDownloadBigImage.value
  }
  return false
})

// 置顶状态
const isPinned = ref(false);

// 置顶/取消置顶
const pins = async () => {
  isPinned.value = !isPinned.value;
  await ipcRenderer.invoke('set-window-always-on-top', isPinned.value);
};

// 右键菜单相关
const contextMenuVisible = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });

// 转发相关状态
const forwardSessionShow = ref(false);
const forwardMsgList = ref([]);
const forwardType = ref('');
const sessionListData = ref([]);

// 处理右键菜单
const handleContextMenu = (e) => {
  // 只有聊天或收藏模块，且不是系统公告来源时，才显示右键菜单
  if((moduleName.value === PREVIEW_MODULE.CHAT || moduleName.value === PREVIEW_MODULE.COLLECT) && source.value !== PREVIEW_SOURCE.SYSTEM_NOTICE){
    e.preventDefault();
    contextMenuPosition.value = {
      x: e.clientX,
      y: e.clientY
    };
    contextMenuVisible.value = true;
  }
};

// 右键菜单 - 复制
const handleContextCopy = () => {
  copyFileToClipboard(currentMedia.value, getI18nPath, createMessage);
};

// 右键菜单 - 转发
const handleContextForward = async () => {
  const forwardConfig = await forwardMediaMessage(currentMedia.value, getI18nPath, createMessage,{module:moduleName.value});
  if (forwardConfig) {
    forwardMsgList.value = forwardConfig.forwardMsgList;
    forwardType.value = forwardConfig.forwardType;
    // 获取会话列表
    if (sessionListData.value.length === 0) {
      sessionListData.value = await getMainPiniaData('sessionList');
    }
    forwardSessionShow.value = true;
  }
};

// 右键菜单 - 另存为
const handleContextSaveAs = () => {
  saveMedia();
};

// 右键菜单 - 收藏
const handleContextCollect = () => {
  collectMediaMessage(currentMedia.value, getI18nPath, createMessage);
};

// 转发完成回调
const handleForwardComplete = () => {
  forwardSessionShow.value = false;
  createMessage(getI18nPath('forwardSuccess'));
};

// More 菜单 - 转发
const handleMoreForward = async () => {
  const forwardConfig = await forwardMediaMessage(currentMedia.value, getI18nPath, createMessage,{module:moduleName.value});
  if (forwardConfig) {
    forwardMsgList.value = forwardConfig.forwardMsgList;
    forwardType.value = forwardConfig.forwardType;
    // 获取会话列表
    if (sessionListData.value.length === 0) {
      sessionListData.value = await getMainPiniaData('sessionList');
    }
    forwardSessionShow.value = true;
  }
};

// More 菜单 - 收藏
const handleMoreCollect = () => {
  collectMediaMessage(currentMedia.value, getI18nPath, createMessage);
};

// 获取主渲染进程的 pinia 数据
const getMainPiniaData = (dataPath) => {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    ipcRenderer.once(`main-pinia-data-response-${requestId}`, (event, data) => {
      if (data.error) {
        reject(new Error(data.error));
      } else {
        resolve(data.result);
      }
    });
    ipcRenderer.send("get-main-pinia-data", { dataPath, requestId });
  });
};

const selectMedia = (index) => {
  currentIndex.value = index;
  updateCurrentMedia();
};
const updateImageStyle = () => {
  // 根据缩放级别和拖拽状态设置不同的鼠标样式
  let cursorStyle = ""; // 默认为放大镜

  if (isDragging.value) {
    cursorStyle = "grabbing"; // 拖拽中
  } else if (scale.value > 1) {
    cursorStyle = "move"; // 已放大，可移动
  }

  // 使用 transform 实现拖拽、缩放和旋转，性能更好
  imageStyle.value = {
    transform: `translate3d(${position.value.x}px, ${position.value.y}px, 0) scale(${scale.value}) rotate(${rotation.value}deg)`,
    cursor: cursorStyle,
    willChange: "transform", // 提示浏览器优化变换
  };
};

// 图片操作
const zoomIn = () => {
  scale.value = Math.min(scale.value + 0.2, maxScale);
  isFitWindow.value = false; // 手动缩放退出自适应模式
  updateImageStyle();
};

const zoomOut = () => {
  scale.value = Math.max(scale.value - 0.2, 0.2);
  isFitWindow.value = false; // 手动缩放退出自适应模式
  updateImageStyle();
};

const rotateLeft = () => {
  rotation.value = rotation.value - 90;
  // 旋转后重新应用当前模式
  if (isFitWindow.value) {
    nextTick(() => fitToWindow());
  }
  updateImageStyle();
};

const rotateRight = () => {
  rotation.value = rotation.value + 90;
  // 旋转后重新应用当前模式
  if (isFitWindow.value) {
    nextTick(() => fitToWindow());
  }
  updateImageStyle();
};

const scaleToOriginal = async (url) => {
  const localUrl = url || currentMedia.value?.localUrl
  let imgWidth = 0, imgHeight = 0
  
  if (localUrl) {
    const { width, height } = await ipcRenderer.invoke('getImageWidthAndHeight', localUrl);
    imgWidth = width;
    imgHeight = height;
  } else {
    const imgElement = document.querySelector('.preview-image');
    if (!imgElement) return;
    imgWidth = imgElement.naturalWidth;
    imgHeight = imgElement.naturalHeight;
  }
  
  // 防止尺寸为0
  if (imgWidth === 0 || imgHeight === 0) return;
  
  const imgElement = document.querySelector('.preview-image');
  if (!imgElement) return;
  
  // 获取图片当前显示尺寸（受CSS max-width/max-height影响后的尺寸）
  const displayWidth = imgElement.width;
  const displayHeight = imgElement.height;
  
  // 计算需要的缩放比例以显示1:1原始像素大小
  // 如果图片被CSS缩小了，这个比例会>1，需要放大
  const scaleX = imgWidth / displayWidth;
  const scaleY = imgHeight / displayHeight;
  const originalScale = Math.max(scaleX, scaleY);
  
  scale.value = originalScale;
  position.value = { x: 0, y: 0 };
  isFitWindow.value = false;
  updateImageStyle();
};

// 计算自适应窗口的缩放比例
const fitToWindow = async(url) => {
  const localUrl = url || currentMedia.value?.localUrl
  let imgWidth = 0,imgHeight = 0
  if(localUrl){
    const { width, height } = await ipcRenderer.invoke('getImageWidthAndHeight', localUrl);
    imgWidth = width;
    imgHeight = height;
  }else{
  const imgElement = document.querySelector('.preview-image');
    imgWidth = imgElement.naturalWidth;
    imgHeight = imgElement.naturalHeight;
  }
  const containerElement = document.querySelector('.media-container-wrapper');
  if (!containerElement) return;
  // 获取图片原始尺寸
  const imgNaturalWidth = imgWidth;
  const imgNaturalHeight = imgHeight;
  
  // 获取容器尺寸
  const containerWidth = containerElement.clientWidth;
  const containerHeight = containerElement.clientHeight;
  // 计算缩放比例，留出边距
  const scaleX = containerWidth / imgNaturalWidth;
  const scaleY = containerHeight / imgNaturalHeight;
  
  // 取较小的缩放比例，确保图片完全显示在窗口内
  let newScale = Math.min(scaleX, scaleY); 
  newScale = Math.max(newScale, 1); 

  scale.value = newScale;
  fitScale.value = newScale;
  position.value = { x: 0, y: 0 };
  isFitWindow.value = true;
  updateImageStyle();
};

// 切换自适应/原始大小模式
const toggleFitMode = () => {
  if (isFitWindow.value) {
    // 当前是自适应模式，切换到原始大小
    scaleToOriginal();
  } else {
    // 当前是原始大小，切换到自适应
    fitToWindow();
  }
};

// 拖拽功能
const startDrag = (e) => {
  if (mediaType.value !== "image") return;

  isDragging.value = true;
  dragStart.value = {
    x: e.clientX - position.value.x,
    y: e.clientY - position.value.y,
  };

  // 更新鼠标样式
  updateImageStyle();

  // 添加全局事件监听
  document.addEventListener("mousemove", onDrag);
  document.addEventListener("mouseup", stopDrag);
};

// 使用 requestAnimationFrame 优化拖拽性能
let dragAnimationFrame = null;
const onDrag = (e) => {
  if (!isDragging.value) return;

  // 取消之前的动画帧请求，确保不会堆积多个回调
  if (dragAnimationFrame) {
    cancelAnimationFrame(dragAnimationFrame);
  }

  // 使用 requestAnimationFrame 在下一帧处理拖拽，提高流畅度
  dragAnimationFrame = requestAnimationFrame(() => {
    // 获取图片和容器的尺寸信息
    const imgElement = document.querySelector(".preview-image");
    const containerElement = document.querySelector(".media-container");
    if (!imgElement || !containerElement) return;

    const imgRect = imgElement.getBoundingClientRect();
    const containerRect = containerElement.getBoundingClientRect();
    const containerRectWidth = containerRect.width;
    const containerRectHeight = containerRect.height;
    const imgRectWidth = imgRect.width * scale.value;
    const imgRectHeight = imgRect.height * scale.value;
    //  如果图片小于容器，则不允许进行拖拽
    if(imgRectWidth < containerRectWidth&&imgRectHeight < containerRectHeight){
      return
    }
    // 计算可拖拽的最大范围
    const maxDragX = Math.max(0, containerRectWidth*(scale.value-1)/2);
    const maxDragY = Math.max(0, containerRectHeight*(scale.value-1)/2);
    // 计算新位置
    let newX = e.clientX - dragStart.value.x;
    let newY = e.clientY - dragStart.value.y;

    // 应用边界限制 - 更平滑的边界处理
    newX = Math.max(-maxDragX, Math.min(newX, maxDragX));
    newY = Math.max(-maxDragY, Math.min(newY, maxDragY));

    // console.log('maxDragY',maxDragY,newY,containerRectHeight*(scale.value-1)/2)
    // 更新位置
    position.value = {
      x: newX,
      y: newY,
    };
    // 更新样式
    updateImageStyle();
  });
};

const stopDrag = () => {
  isDragging.value = false;
  updateImageStyle();

  // 取消任何待处理的动画帧
  if (dragAnimationFrame) {
    cancelAnimationFrame(dragAnimationFrame);
    dragAnimationFrame = null;
  }

  // 移除全局事件监听
  document.removeEventListener("mousemove", onDrag);
  document.removeEventListener("mouseup", stopDrag);
};

// 鼠标滚轮缩放
const handleWheel = (e) => {
  if (mediaType.value !== "image") return;

  e.preventDefault();

  // 获取图片和容器元素
  const imgElement = e.target;
  const containerElement = document.querySelector(".media-container");
  if (!imgElement || !containerElement) return;

  // 获取鼠标在图片上的相对位置
  const rect = imgElement.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  // 计算鼠标位置相对于图片中心的偏移比例
  const centerOffsetX = mouseX / rect.width - 0.5;
  const centerOffsetY = mouseY / rect.height - 0.5;

  // 确定缩放方向和大小
  const delta = e.deltaY > 0 ? -0.1 : 0.1;
  const oldScale = scale.value;
  const newScale = Math.max(0.2, Math.min(oldScale + delta, maxScale));

  // 如果缩放没有变化，则不进行后续处理
  if (oldScale === newScale) return;

  // 更新缩放值
  scale.value = newScale;
  isFitWindow.value = false; // 滚轮缩放退出自适应模式

  // 根据鼠标位置调整图片位置，实现以鼠标位置为中心的缩放效果
  if (oldScale !== 1 || newScale !== 1) {
    const scaleFactor = newScale / oldScale - 1;
    position.value.x -= rect.width * scaleFactor * centerOffsetX;
    position.value.y -= rect.height * scaleFactor * centerOffsetY;
  }
  updateImageStyle();
};  

const prevMedia = () => {
  if (currentIndex.value === 0) {
    createMessage(getI18nPath("alreadyFirst"));
    return;
  }
  if (currentIndex.value > 0) {
    currentIndex.value--;
    updateCurrentMedia();
  }
};

const nextMedia = () => {
  if (currentIndex.value === currentMediaList.value.length - 1) {
    createMessage(getI18nPath("alreadyLast"));
    return;
  }
  if (currentIndex.value < currentMediaList.value.length - 1) {
    currentIndex.value++;
    updateCurrentMedia();
  }
};

const updateCurrentMedia = async () => {
  const current = currentMediaList.value[currentIndex.value];
  mediaUrl.value = current.src;
  mediaType.value = current.type;
  // 重置图片样式
  if (mediaType.value === "image") {
    // 延迟应用自适应，等待图片加载
    await nextTick();
    if(isFitWindow.value) {
      await fitToWindow();
    }else{
      await scaleToOriginal()
    }
  } else if (mediaType.value === "video") {
    // 这部分作用是防止视频播放器初始化失败 所以需要等待dom更新
    readyShow.value = false;
    await nextTick();
    readyShow.value = true;
    nextTick(() => {
      initVideoPlayer();
    });
  }
};


// 错误处理
const onImageError = (e) => {
  // 只在非 userCard 模块或者确实有错误时才打印
  if (moduleName.value !== 'userCard') {
    console.error("Image load error:", e, "URL:", mediaUrl.value);
  }
};

// 保存媒体
const saveMedia = async () => {

  const handleSaveFileResponse = async (_, response) => {
    if (response.success) {
      createMessage(getI18nPath("saveSuccess"));
    } else {
      createMessage(response.error);
    }
    ipcRenderer.removeListener("save-file-response", handleSaveFileResponse);
  };
  ipcRenderer.on("save-file-response", handleSaveFileResponse);
  let fileName = ''
  let localUrl = currentMedia.value.localUrl;

  if(moduleName.value===PREVIEW_MODULE.COLLECT){
    if(source.value === PREVIEW_SOURCE.HEBING_MSG){
      // 获取图片真实文件名
      if(currentMedia.value.type=='image'){
        let url = currentMedia.value.picOriginalURL || currentMedia.value.originalURL||currentMedia.value.originalURL.image||localUrl
        const name = url.substring(url.lastIndexOf('/') + 1);
        const ext = name.includes('.') ? '' : '.' + url.split('.').pop();
        fileName = name + ext
      }else if(currentMedia.value.type=='video'){
        let url = currentMedia.value.video || localUrl
        const name = url.substring(url.lastIndexOf('/') + 1);
        const ext = name.includes('.') ? '' : '.' + url.split('.').pop();
        fileName = currentMedia.value.videoName?? name + ext
      }
    }else{
       fileName = currentMedia.value.fileName
      if(!fileName.includes(".")){
        fileName=fileName+'.'+currentMedia.value.oriFileUrl.split('.').pop()
      }
    }
   
  }else{
    fileName = await window.api.getFileBaseName(mediaUrl.value);
    if(source.value === PREVIEW_SOURCE.SYSTEM_NOTICE){
      localUrl = currentMedia.value.src.replace('file://','');
    }
    if (mediaType.value === "video" && currentMedia.value) {
      const msgContent = currentMedia.value.msgContent
        ? JSON.parse(currentMedia.value.msgContent)
        : {};
      const fileSuffix = msgContent.fileSuffix;

      if (fileSuffix && !fileName.includes(".")) {
        fileName = `${fileName}.${fileSuffix}`;
      } else if (fileSuffix && !fileName.endsWith(`.${fileSuffix}`)) {
        // 如果文件名有后缀但不是正确的后缀，替换为正确的后缀
        const lastDotIndex = fileName.lastIndexOf(".");
        if (lastDotIndex > 0) {
          fileName = fileName.substring(0, lastDotIndex) + `.${fileSuffix}`;
        } else {
          fileName = `${fileName}.${fileSuffix}`;
        }
      }
    }
  }
  ipcRenderer.send("save-file", localUrl, fileName);
};

const onClose = () => {
  window.close();
};

// 键盘快捷键
useEventListener("keydown", (e) => {
  if (mediaType.value === "image") {
    switch (e.key) {
      case "=":
      case "+":
        zoomIn();
        break;
      case "-":
        zoomOut();
        break;
      case "[":
        rotateLeft();
        break;
      case "]":
        rotateRight();
        break;
    }
  }

  switch (e.key) {
    case "ArrowLeft":
      prevMedia();
      break;
    case "ArrowRight":
      nextMedia();
      break;
    case "Escape":
      onClose();
      break;
  }
});

// 初始化视频播放器
const initVideoPlayer = () => {
  if (videoRef.value && mediaType.value === "video") {
    // 显示加载动画
    isVideoLoading.value = true;
    
    player = videojs(videoRef.value, {
      controls: true,
      autoplay: false,
      preload: "auto",
      fluid: false,
      responsive: true,
      sources: [
        {
          src: mediaUrl.value,
          type: "video/mp4",
        },
      ],
      controlBar: {
        children: [
          "playToggle",
          "currentTimeDisplay",
          "timeDivider",
          "durationDisplay",
          "progressControl",
          "volumePanel",
        ],
      },
      userActions: {
        doubleClick: false, // 值也可以是一个函数
      }
    });

    // 监听加载状态
    player.on('loadstart', () => {
      isVideoLoading.value = true;
    });

    player.on('canplay', () => {
      isVideoLoading.value = false;
    });

    player.on('waiting', () => {
      isVideoLoading.value = true;
    });

    player.on('playing', () => {
      isVideoLoading.value = false;
    });

    player.on('error', () => {
      isVideoLoading.value = false;
    });

    //只统计系统公告数据
    if(source.value !== PREVIEW_SOURCE.SYSTEM_NOTICE){
      return;
    }

    let p90 = false,s10 = [];

    player.on("ready",()=>{
      setTimeout(() => {
        window._stat.push("push_video",{ 
          msg_id: queryState.value.clientMsgID,
          event_type: "start",
          title: queryState.value.title || "",
          msg_time: queryState.value.msgTime,
          length: player.duration(),
          pace: 0,
        })
      }, 100);
      
    })

    player.on("timeupdate",()=>{
      const currentTime = player.currentTime();
      if(parseInt(currentTime) > 0 && parseInt(currentTime) %10 == 0 && !s10.includes(parseInt(currentTime)%10)){
        s10.push(parseInt(currentTime)%10);
        window._stat.push("push_video",{ 
          msg_id: queryState.value.clientMsgID,
          event_type: "10s",
          title: queryState.value.title || "",
          msg_time: queryState.value.msgTime,
          length: player.duration(),
          pace: player.currentTime(),
        })
      }
      if(currentTime/player.duration() > 0.9 && !p90){
        p90 = true;
        window._stat.push("push_video",{ 
          msg_id: queryState.value.clientMsgID,
          event_type: "90p",
          title: queryState.value.title || "",
          msg_time: queryState.value.msgTime,
          length: player.duration(),
          pace: player.currentTime(),
        })
      }
    })

    player.on("ended",()=>{
      window._stat.push("push_video",{ 
        msg_id: queryState.value.clientMsgID,
        event_type: "end",
        title: queryState.value.title || "",
        msg_time: queryState.value.msgTime,
        length: player.duration(),
        pace: player.duration(),
      })
    })
  }
};

// 组件卸载时清理
onBeforeUnmount(() => {
  if (player) {
    player.dispose();
    player = null;
  }
  ipcRenderer.removeAllListeners("save-file-response");

  // 清理拖拽相关的事件监听
  document.removeEventListener("mousemove", onDrag);
  document.removeEventListener("mouseup", stopDrag);

  // 取消任何待处理的动画帧
  if (dragAnimationFrame) {
    cancelAnimationFrame(dragAnimationFrame);
    dragAnimationFrame = null;
  }
});

const initMedia = async (query) => {
  contextMenuVisible.value = false;
  source.value = query.source;

  // 区分模块，聊天module默认为空，收藏collect
  const { module=PREVIEW_MODULE.CHAT } = query
  moduleName.value = module

  if(module === PREVIEW_MODULE.COLLECT){
    await initCollectMedia(query)
  }else{
    await initUrl(query);
  }

  if (mediaType.value === "video") {
    readyShow.value = false;
    await nextTick();
    readyShow.value = true;
    nextTick(() => {
      initVideoPlayer();
    });
  }
};

const isShowExpand = ref(false);
const showAllMedia = () => {
  isShowExpand.value = !isShowExpand.value;
};
// 监听路由变化
watch(
  () => route.query,
  async (val) => {
    if(val.source === PREVIEW_SOURCE.SYSTEM_NOTICE){
      return;
    }
    // userCard 模块通过 queryData 事件初始化，不通过路由
    if(val.module === 'userCard'){
      return;
    }
    initMedia(val);
  },
  { immediate: true }
);
const getCurrentImageIsBigImage = () => {
  if(moduleName.value !== PREVIEW_MODULE.CHAT){
    return;
  }
  const current = currentMediaList.value[currentIndex.value]
  if(current?.type === 'image'){
    const jsonMsgContent = JSON.parse(current.msgContent)
    isDownloadBigImage.value = jsonMsgContent.isDownloadBigImage
  }else{
    isDownloadBigImage.value = false
  }
}
watch(()=>currentIndex.value,(val)=>{
  if(source.value === PREVIEW_SOURCE.SYSTEM_NOTICE){
    return;
  }
  if(val !== -1&&currentMediaList.value.length&&moduleName.value==PREVIEW_MODULE.CHAT){
    getCurrentImageIsBigImage()
  }
})
const isMac = ref(true);
const downLoadBigImage = async () => {
  const index = currentIndex.value
  const res = await ipcRenderer.invoke("downLoadBigImage", {...currentMedia.value});
  const query = {...route.query}
  query.url = res
  await initUrl(query);
  selectMedia(index)
}
onMounted(async () => {
  ipcRenderer.on("queryData", async (_, query) => {
    if(query.source === PREVIEW_SOURCE.SYSTEM_NOTICE){
      console.log("SYSTEM_NOTICE query",query);
      currentMediaList.value=query.files.map((item)=>({
        src: item.startsWith("http") ? item : `file://${item}`,
        type: query.type || 'image',
      }));
      mediaUrl.value = query.files[0].startsWith("http") ? query.files[0] : encodeFileUrl(query.files[0]);
      mediaType.value = query.type || 'image';

      initMedia(query);
      queryState.value = {...query};
    } else if(query.module === 'userCard'){
      // 处理用户卡片头像预览
      const files = query.files || [];
      if(files.length > 0){
        currentMediaList.value = files.map((item) => ({
          src: item.startsWith("http") ? item : `file://${item}`,
          type: query.type || 'image',
        }));
        mediaUrl.value = files[0].startsWith("http") ? files[0] : encodeFileUrl(files[0]);
        mediaType.value = query.type || 'image';
        currentIndex.value = 0;
        moduleName.value = 'userCard';
        
        // 重置图片样式
        scale.value = 1;
        rotation.value = 0;
        position.value = { x: 0, y: 0 };
        updateImageStyle();
      }
    }
  });
  ipcRenderer.on("update-window-url", async (_, query) => {
    const queryObj = Object.fromEntries(new URLSearchParams(query));
    isShowExpand.value = false;
    await initMedia(queryObj);
  });
  const systemInfo = await ipcRenderer.invoke("get-system-info");
  if (systemInfo.osName !== "macOS") {
    isMac.value = false;
  }
});
</script>

<style scoped lang="less">
.media-preview {
  width: 100vw;
  height: 100vh;
  background: #f7f7f7;
  display: flex;
  flex-direction: column;
  position: relative;

  .toolbar {
    height: 40px;
    display: flex;
    align-items: center;
    -webkit-app-region: drag;
    background: #f3f3f3;
    justify-content: space-between;
    border-bottom: 1px solid #eaeaea;
    .toolbar-left {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    :deep(.el-icon) {
      font-size: 18px;
      color: #666;
      cursor: pointer;
      transition: all 0.2s;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      margin-right: 8px;
      -webkit-app-region: no-drag;
      &:hover {
        background: rgb(213, 213, 213);
        padding: 0 10px;
      }

      &:active {
        transform: translateY(0);
      }
    }
    .toolbar-right{
      display: flex;
      align-items: center;
      justify-content: center;
      
    }
    .active-menu {
      color: rgb(0, 153, 255) !important;
    }
   
    .nav-item {
      position: relative;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      padding: 4px;
      -webkit-app-region: no-drag;
      .icon-big-window {
        width: 18px;
        height: 18px;
      }
      .icon-pins{
        width: 18px;
        height: 18px;
        display: block;
      }
      
      .pinned {
        color: rgb(0, 153, 255) !important;
      }
    }
    /* custom mouse hint like draggableRegion */
    .nav-item::after {
      content: attr(data-title);
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.85);
      color: #fff;
      padding: 6px 8px;
      border-radius: 6px;
      white-space: nowrap;
      font-size: 12px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.06s ease, transform 0.06s ease;
      transform-origin: center top;
      z-index: 9999;
      box-sizing: border-box;
    }
    .nav-item:hover::after {
      opacity: 1;
      transform: translateX(-10%);
    }
    .nav-item:hover::before {
      opacity: 1;
    }
    
    .view-big-image{
      -webkit-app-region: no-drag;
    }
    .macTitleLeft::after {
      right: 0%;
      left: auto;
      transform: translateX(-100px);
    }
  }

  .media-container-wrapper {
    height: calc(100vh - 40px);
    display: inline-flex;
    overflow: hidden;
  }
  .media-container {
    position: relative;
    overflow: hidden;
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center; /* 水平居中 */
    align-items: center; /* 垂直居中 */
    .preview-media {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }

    .preview-image {
      transition: transform 0s ease;
      user-select: none;
      -webkit-user-drag: none;
      will-change: transform; /* 优化性能 */
      transform-origin: center center;
      object-fit: contain;
      backface-visibility: hidden; /* 防止闪烁 */
      -webkit-backface-visibility: hidden;
      // width: 100%;
    }

    .video-container {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fff;
      box-sizing: border-box;

      :deep(.video-js) {
        position: relative;
        width: 100%;
        height: 100%;
        margin: auto;
        background: #fff;

        video {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          max-width: 100%;
          max-height: 100%;
        }

          &.vjs-wechat-skin {
            .vjs-loading-spinner {
              display: none !important;
            }

          // 大播放按钮样式
          .vjs-big-play-button {
            border: none;
            background: rgba(0, 0, 0, 0.5);
            width: 60px;
            height: 60px;
            border-radius: 50%;
            line-height: 60px;
            margin-left: -30px;
            margin-top: -30px;

            .vjs-icon-placeholder:before {
              font-size: 40px;
              line-height: 60px;
            }
          }

          // 控制栏样式
          .vjs-control-bar {
            display: flex;
            align-items: center;
            background: rgba(35, 35, 35, 0.6);
            height: 40px;
            padding: 0 15px;
            font-size: 12px;
            bottom: 20px;
            left: 5%;
            right: 5%;
            width: auto;
            min-width: 320px;
            border-radius: 12px;

            .vjs-control-bar-left {
              display: flex;
              align-items: center;
              gap: 10px;
              flex: 1;
              justify-content: center;
            }

            // 所有控制元素的基础样式
            .vjs-control {
              height: 40px;
              line-height: 40px;
              display: flex;
              align-items: center;
              justify-content: center;
              color: #fff;
            }

            // 播放按钮
            .vjs-play-control {
              width: 30px;
              cursor: pointer;

              .vjs-icon-placeholder:before {
                font-size: 16px;
                color: #fff;
                display: flex;
                align-items: center;
              }
            }

            // 时间显示容器
            .vjs-time-control {
              padding: 0 3px;
              min-width: auto;
              display: flex !important;
              align-items: center;
              justify-content: center;
              font-size: 12px;
              color: #fff;
              font-family:
                -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
                "Helvetica Neue", Arial, sans-serif;
            }

            // 时间分隔符
            .vjs-time-divider {
              padding: 0;
              min-width: auto;
              display: flex;
              align-items: center;
              justify-content: center;
              color: #fff;
            }

            // 进度条容器
            .vjs-progress-control {
              position: relative;
              flex: 1;
              height: 40px;
              display: flex;
              align-items: center;
              min-width: 100px;
              padding: 0;
              margin: 0 10px;

              .vjs-progress-holder {
                position: relative;
                height: 2px;
                width: 100%;
                margin: 0;
                background-color: rgba(255, 255, 255, 0.3);

                .vjs-play-progress {
                  position: absolute;
                  left: 0;
                  top: 0;
                  background-color: #fff;
                  height: 2px;
                }

                .vjs-time-tooltip {
                  display: none;
                }
              }
            }

            // 音量控制
            .vjs-volume-panel {
              display: flex;
              align-items: center;
              width: 70px;
              height: 40px;
              margin-left: 10px;

              .vjs-mute-control {
                width: 30px;
                height: 40px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;

                .vjs-icon-placeholder:before {
                  font-size: 16px;
                  display: flex;
                  align-items: center;
                }
              }

              .vjs-volume-control {
                width: 60px;
                height: 40px;
                display: flex;
                align-items: center;
                padding: 0 5px;

                .vjs-volume-bar {
                  margin: 0;
                  width: 100%;
                  height: 2px;
                  background-color: rgba(255, 255, 255, 0.3);
                  position: relative;
                  cursor: pointer;

                  .vjs-volume-level {
                    position: absolute;
                    left: 0;
                    top: 0;
                    background-color: #fff;
                    height: 100%;
                    width: 100%;
                  }
                }
              }
            }
          }
        }
      }
    }

    // 导航按钮
    .navigation-buttons {
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      transform: translateY(-50%);
      display: flex;
      justify-content: space-between;
      padding: 0 20px;
      pointer-events: none;

      .nav-btn {
        width: 40px;
        height: 40px;
        background: rgba(0, 0, 0, 0.5);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        pointer-events: auto;
        transition: all 0.3s;

        &.disabled {
          background: rgba(0, 0, 0, 0.1);
          cursor: not-allowed;

          &:hover {
            background: rgba(0, 0, 0, 0.1);
          }

          :deep(.el-icon) {
            color: rgba(255, 255, 255, 0.5);
          }
        }

        :deep(.el-icon) {
          font-size: 24px;
          color: #fff;
        }
      }
    }
  }
  .all-media-list {
    // 显示滚动条
    height: calc(100% - 10px);
    background: #fff;
    width: 190px;
    border-left: 1px solid #eaeaea;
    padding: 5px;
    flex-shrink: 0;
    .all-media-item {
      border: 2px solid transparent;
      width: 50px;
      height: 50px;
      position: relative;
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }
    .activeMediaItem {
      border-color: rgb(0, 153, 255);
    }
    .playClass-container {
      cursor: pointer;
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1px solid #fff;
      background: rgba(0, 0, 0, 0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      .playClass {
        width: 0;
        height: 0;
        border-top: 3px solid transparent; /* 上边框透明 */
        border-bottom: 3px solid transparent; /* 下边框透明 */
        border-left: 4px solid white; /* 左边框为白色，形成三角形 */
        cursor: pointer;
        transform: translate(1px);
      }
    }
  }

  :deep(video) {
    &::-webkit-media-controls-overlay-play-button,
    &::-webkit-media-controls-loading-panel,
    &::-webkit-media-controls-loading-placeholder,
    &::-webkit-media-controls-current-time-display,
    &::-webkit-media-controls-time-remaining-display,
    &::-webkit-media-controls-timeline,
    &::-webkit-media-controls-timeline-container {
      display: none !important;
    }
  }

  // 自定义加载动画
  .custom-loading-spinner {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 80px;
    height: 80px;
    z-index: 100;
    pointer-events: none;

    .spinner-ring {
      position: absolute;
      width: 100%;
      height: 100%;
      border: 3px solid transparent;
      border-top-color: rgba(0, 153, 255, 0.8);
      border-radius: 50%;
      animation: spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;

      &:nth-child(1) {
        animation-delay: -0.45s;
        border-top-color: rgba(0, 153, 255, 0.9);
      }

      &:nth-child(2) {
        animation-delay: -0.3s;
        border-top-color: rgba(0, 153, 255, 0.7);
        width: 70%;
        height: 70%;
        top: 15%;
        left: 15%;
      }

      &:nth-child(3) {
        animation-delay: -0.15s;
        border-top-color: rgba(0, 153, 255, 0.5);
        width: 40%;
        height: 40%;
        top: 30%;
        left: 30%;
      }
    }
  }

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
