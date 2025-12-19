<template>
    <div>
    <div class="pageTitle">
        <!-- <div class="title">{{ getI18nPath('title') }}</div> -->
        <div class="tabs">
            <div 
                class="tab-item" 
                :class="{ active: activeTab === 'welcome' }" 
                @click="switchTab('welcome')"
            >
                {{ getI18nPath('welcomeTab') }}
            </div>
            <div 
                class="tab-item" 
                :class="{ active: activeTab === 'keyword' }" 
                @click="switchTab('keyword')"
            >
                {{ getI18nPath('keywordTab') }}
            </div>
        </div>
        <div class="addMessage" @click="handleAddMessage" v-if="activeTab === 'welcome'">{{ getI18nPath('addNew') }}</div>
        <div class="addMessage" @click="handleAddKeywordRule" v-if="activeTab === 'keyword'">{{ getI18nPath('addRule') }}</div>
    </div>

    <!-- 欢迎语 Tab 内容 -->
    <div v-show="activeTab === 'welcome'" class="tab-content">
        <div class="setting-section">
            <div class="setting-group">
                <div class="setting-item">
                    <div class="setting-info">
                        <span class="setting-label">{{ getI18nPath('enableWelcome') }}</span>
                        <span class="setting-desc">{{ getI18nPath('enableWelcomeDesc') }}</span>
                    </div>
                    <div class="setting-control">
                        <el-switch @click.stop="handleSwitchChange" v-model="switchValue" />
                    </div>
                </div>
            </div>
        </div>
        <div class="messageList">
            <div class="listCount">{{ messageList.length }}/50</div>
            <div
                v-for="(item, index) in messageList"
                :key="item.id"
                class="messageItem"
            >
                <div class="title">
                    <div class="text">
                        <el-checkbox :model-value="item.isEnabled" @click.native.prevent="toggleMessageEnabled(item)" class="round-checkbox" v-if="item.type === 'text'">
                            <template v-if="item.type === 'text'">{{ getI18nPath('textMessage', { index: index + 1 }) }}</template>
                            <template v-else-if="item.type === 'image'">{{ getI18nPath('imageMessage', { index: index + 1 }) }}</template>
                            <template v-else-if="item.type === 'video'">{{ getI18nPath('videoMessage', { index: index + 1 }) }}</template>
                        </el-checkbox>
                    </div>
                    <div class="operates">
                        <div class="operate-item" @click="moveUp(index)" v-if="false && index > 0">
                            <img src="@/assets/images/settings/up.png" alt="上" />
                        </div>
                        <div class="operate-item" @click="moveDown(index)" v-if="false && index < messageList.length - 1">
                            <img src="@/assets/images/settings/down.png" alt="下"/>
                        </div>
                        <div class="operate-item" @click="editMessage(item)" v-if="item.type === 'text'">
                            <img src="@/assets/images/settings/edit.png" alt="编辑"/>
                        </div>
                        <div class="operate-item" @click="deleteMessage(item)">
                            <img src="@/assets/images/settings/delete.png" alt="删除"/>
                        </div>
                    </div>
                </div>
                <!-- 文本类型 - 编辑模式 -->
                <div v-if="item.type === 'text' && item.isEditing" class="content">
                    <el-input
                        type="textarea"
                        autosize
                        resize="none"
                        maxlength="2000"
                        :show-word-limit="true"
                        v-model="item.content"
                        class="text-input"
                        @blur="saveTextMessage(item)"
                        ref="textInputRef"
                        :placeholder="getI18nPath('inputPlaceholder')"
                    ></el-input>
                </div>
                <!-- 文本类型 - 显示模式 -->
                <div v-else-if="item.type === 'text'" class="content">
                    <div :class="['text-content', { 'text-collapsed': !expandedMessages.has(item.id) }]" @contextmenu="(e) => handleContextMenu(e, item)">
                        {{ item.content }}
                    </div>
                    <div v-if="isLongText(item.content)" class="expand-toggle" @click="toggleExpand(item.id)">
                        {{ expandedMessages.has(item.id) ? getI18nPath('collapse') : getI18nPath('expandMore') }}
                    </div>
                </div>
                <!-- 图片类型 -->
                <div v-else-if="item.type === 'image'" class="content">
                    <img 
                        v-if="item.localUrl" 
                        :src="`file://${item.localUrl}`" 
                        alt="图片" 
                        class="preview-image"
                        @click="openMediaViewer(item)"
                    />
                </div>
                <!-- 视频类型 -->
                <div v-else-if="item.type === 'video'" class="content">
                    <!-- 视频加载中 -->
                    <div v-if="videoLoadingSet.has(item.id)" class="video-loading">
                        <div class="video-loading-spinner"></div>
                        <div class="video-loading-text">{{ getI18nPath('videoLoading') }}</div>
                    </div>
                    <!-- 视频已加载 -->
                    <div v-else-if="item.localUrl || item.localVideoImage" class="video-wrapper" @click="openMediaViewer(item)">
                        <video
                            :src="`file://${item.localUrl}`"
                            class="preview-video"
                            :poster="`file://${item.localVideoImage}`"
                        ></video>
                        <div class="video-play-icon">
                            <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <circle cx="30" cy="30" r="30" fill="rgba(0, 0, 0, 0.5)"/>
                                <path d="M23 18L43 30L23 42V18Z" fill="white"/>
                            </svg>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="no-content-tips" v-if="messageList.length === 0"> 
                {{ getI18nPath('noContentTips') }}
            </div>
        </div>
    </div>

    <!-- 关键词回复 Tab 内容 -->
    <div v-show="activeTab === 'keyword'" class="tab-content">
        <div class="setting-section">
            <div class="setting-group">
                <div class="setting-item">
                    <div class="setting-info">
                        <span class="setting-label">{{ getI18nPath('enableAutoReply') }}</span>
                        <span class="setting-desc">{{ getI18nPath('enableAutoReplyDesc') }}</span>
                    </div>
                    <div class="setting-control">
                        <el-switch @click.stop="handleSwitchAutoReplyChange" v-model="autoReplySwitchValue" />
                    </div>
                </div>
            </div>
        </div>
        <div class="keywordList">
            <div class="listCount">{{ keywordList.length }}/50</div>
            <div
                v-for="(item, index) in keywordList"
                :key="item.id"
                class="keywordItem"
                v-if="keywordList.length > 0"
            >
                <div class="keyword-card">
                    <!-- 编辑模式的操作栏 -->
                    <div class="operate-bar" v-if="editingKeywordId === item.id || item.isNew">
                        <div class="operate-btn confirm-btn" @click="saveKeywordRule(item)">
                            {{ getI18nPath('confirm') }}
                        </div>
                        <div class="operate-btn delete-btn-edit" @click="cancelEdit">
                            {{ getI18nPath('cancel') }}
                        </div>
                    </div>
                    <!-- 查看模式的操作栏 -->
                    <div class="operate-bar" v-else>
                        <div class="operate-btn edit-btn" @click="editKeywordRule(item)">
                            <img src="@/assets/images/settings/edit.png" alt="编辑"/>
                        </div>
                        <div class="operate-btn delete-btn" @click="deleteKeywordRule(item)">
                            <img src="@/assets/images/settings/delete.png" alt="删除"/>
                        </div>
                    </div>
                    
                    <!-- 规则名称 -->
                    <div class="form-item">
                        <div class="label">{{ getI18nPath('ruleName') }}</div>
                        <div class="input-wrapper">
                            <!-- 编辑模式 -->
                            <el-input v-if="editingKeywordId === item.id || item.isNew" v-model="item.ruleName"></el-input>
                            <!-- 查看模式 -->
                            <div v-else class="static-content">{{ item.ruleName || '-' }}</div>
                        </div>
                    </div>
                    <!-- 关键词 -->
                    <div class="form-item">
                        <div class="label">{{ getI18nPath('keyword') }}</div>
                        <div class="input-wrapper">
                            <!-- 编辑模式 -->
                            <el-input v-if="editingKeywordId === item.id || item.isNew" v-model="item.keyword"></el-input>
                            <!-- 查看模式 -->
                            <div v-else class="static-content">{{ item.keyword || '-' }}</div>
                        </div>
                    </div>
                    <!-- 回复内容 -->
                    <div class="form-item reply-content">
                        <!-- 编辑模式才显示类型选择 -->
                        <div class="label-row" v-if="editingKeywordId === item.id || item.isNew">
                            <div class="label">{{ getI18nPath('replyContent') }}</div>
                            <el-select 
                                v-model="item.replyType" 
                                class="type-select-dropdown"
                                size="small"
                                @change="handleReplyTypeChange(item)"
                            >
                                <el-option :label="getI18nPath('textReply')" value="text" />
                                <el-option :label="getI18nPath('imageReply')" value="image" />
                                <el-option :label="getI18nPath('videoReply')" value="video" />
                            </el-select>
                        </div>
                        <!-- 查看模式显示标签 -->
                        <div class="label" v-else>{{ getI18nPath('replyContent') }}</div>
                        <div class="input-wrapper">
                            <!-- 编辑模式 -->
                            <template v-if="editingKeywordId === item.id || item.isNew">
                                <!-- 文本输入 -->
                                <el-input
                                    v-if="item.replyType === 'text' || !item.replyType"
                                    type="textarea"
                                    :rows="4"
                                    resize="none"
                                    v-model="item.replyContent"
                                ></el-input>
                                <!-- 图片上传 -->
                                <div v-else-if="item.replyType === 'image'" class="media-upload-wrapper">
                                    <div v-if="item.replyImageUrl" class="media-preview">
                                        <img :src="item.localUrl?`file://${item.localUrl}`:item.replyImageUrl" alt="预览" class="preview-thumb" />
                                        <div class="media-actions">
                                            <span class="action-btn" @click="selectKeywordImage(item)">{{ getI18nPath('reSelect') }}</span>
                                            <span class="action-btn delete" @click="clearKeywordMedia(item)">{{ getI18nPath('delete') }}</span>
                                        </div>
                                    </div>
                                    <div v-else class="upload-btn" @click="selectKeywordImage(item)">
                                        <img src="@/assets/images/icon_add.png" alt="上传" class="upload-icon" />
                                        <span>{{ getI18nPath('selectImage') }}</span>
                                    </div>
                                </div>
                                <!-- 视频上传 -->
                                <div v-else-if="item.replyType === 'video'" class="media-upload-wrapper">
                                    <div v-if="item.replyVideoUrl" class="media-preview video">
                                        <video 
                                            class="preview-thumb" 
                                            :src="item.localUrl?`file://${item.localUrl}`:item.replyVideoUrl" 
                                            :poster="item.localVideoImage?item.localVideoImage.startsWith('/')?`file://${item.localVideoImage}`:`${item.localVideoImage}`:item.replyVideoImage"
                                        ></video>
                                        
                                        <div class="media-actions">
                                            <span class="action-btn" @click="selectKeywordVideo(item)">{{ getI18nPath('reSelect') }}</span>
                                            <span class="action-btn delete" @click="clearKeywordMedia(item)">{{ getI18nPath('delete') }}</span>
                                        </div>
                                    </div>
                                    <div v-else class="upload-btn" @click="selectKeywordVideo(item)">
                                        <img src="@/assets/images/icon_add.png" alt="上传" class="upload-icon" />
                                        <span>{{ getI18nPath('selectVideo') }}</span>
                                    </div>
                                </div>
                            </template>
                            <template v-else>
                                <!-- 文本显示 -->
                                <div v-if="item.replyType === 'text' || !item.replyType" class="static-content">
                                    <div :class="['text-content', { 'text-collapsed': !expandedMessages.has(item.id) }]" @contextmenu="(e) => handleContextMenu(e, item)">
                                        {{ item.replyContent || '-' }}
                                    </div>
                                    <div v-if="isLongText(item.replyContent)" class="expand-toggle" @click="toggleExpand(item.id)">
                                        {{ expandedMessages.has(item.id) ? getI18nPath('collapse') : getI18nPath('expandMore') }}
                                    </div>
                                </div>
                                <!-- 图片显示 - 参考欢迎语逻辑使用本地文件 -->
                                <div v-else-if="item.replyType === 'image'" class="static-media">
                                    <img 
                                        v-if="item.localUrl" 
                                        :src="`file://${item.localUrl}`" 
                                        alt="回复图片" 
                                        class="static-image"
                                        @click="openKeywordMediaViewer(item)"
                                    />
                                    <!-- 图片加载中 -->
                                    <div v-else class="video-loading">
                                        <div class="video-loading-spinner"></div>
                                        
                                    </div>
                                </div>
                                <!-- 视频显示 - 参考欢迎语逻辑使用本地文件和加载状态 -->
                                <div v-else-if="item.replyType === 'video'" class="static-media">
                                    <!-- 视频加载中 -->
                                    <div v-if="videoLoadingSet.has(item.id)" class="video-loading">
                                        <div class="video-loading-spinner"></div>
                                        
                                    </div>
                                    <!-- 视频已加载 -->
                                    <div v-else-if="item.localUrl || item.localVideoImage" class="static-video-wrapper" @click="openKeywordMediaViewer(item)">
                                        <video 
                                            :src="item.localUrl?`file://${item.localUrl}`:item.replyVideoUrl" 
                                            class="static-video" 
                                            :poster="item.localVideoImage?`file://${item.localVideoImage}`:item.replyVideoImage"
                                        ></video>
                                        <div class="video-play-overlay">
                                            <svg width="30" height="30" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <circle cx="30" cy="30" r="30" fill="rgba(0, 0, 0, 0.5)"/>
                                                <path d="M23 18L43 30L23 42V18Z" fill="white"/>
                                            </svg>
                                        </div>
                                    </div>
                                    <!-- 视频未加载时显示加载状态 -->
                                    <div v-else class="video-loading">
                                        <div class="video-loading-spinner"></div>
                                        <div class="video-loading-text">{{ getI18nPath('videoLoading') }}</div>
                                    </div>
                                </div>
                            </template>
                        </div>
                    </div>
                </div>
            </div>
             <div class="no-content-tips" v-if="keywordList.length === 0"> 
                {{ getI18nPath('noKeywordContentTips') }}
            </div>
            <!-- 分页 -->
            <!-- <div class="pagination-wrapper" v-if="keywordTotal > 0">
                <el-pagination
                    v-model:current-page="keywordPageNum"
                    v-model:page-size="keywordPageSize"
                    :page-sizes="[10, 20, 50, 100]"
                    :total="keywordTotal"
                    layout="total, sizes, prev, pager, next"
                    @size-change="handleKeywordSizeChange"
                    @current-change="handleKeywordPageChange"
                />
            </div> -->
        </div>
    </div>


    <!-- 消息类型选择弹窗 (共用) -->
    <div
        v-if="showPopup"
        class="message-type-popup"
        :style="{
            left: popupPosition.x + 'px',
            top: popupPosition.y + 'px',
        }"
        @click.stop
    >
        <div class="popup-item" @click="selectMessageType('text')">
            {{ getI18nPath('text') }}
        </div>
        <div class="popup-item" @click="selectMessageType('image')">
            {{ getI18nPath('image') }}
        </div>
        <div class="popup-item" @click="selectMessageType('video')">
            {{ getI18nPath('video') }}
        </div>
    </div>

    <!-- 上传遮罩 (共用) -->
    <div v-if="uploadingMask" class="upload-mask">
        <div class="upload-content">
            <div class="upload-spinner"></div>
            <div class="upload-text">{{ getI18nPath('uploading') }}</div>
        </div>
    </div>

    <!-- 媒体查看弹窗 (共用) -->
    <div v-if="showMediaViewer" class="media-viewer-mask" @click="closeMediaViewer">
        <div class="media-viewer-content" @click.stop>
            <div class="media-viewer-close" @click="closeMediaViewer">
                <span>✕</span>
            </div>
            <div class="media-viewer-wrapper">
                <img 
                    v-if="currentMedia.type === 'image'" 
                    :src="`file://${currentMedia.localUrl}`" 
                    alt="查看图片"
                    class="media-viewer-image"
                />
                <video 
                    v-else-if="currentMedia.type === 'video'" 
                    :src="`file://${currentMedia.localUrl}`"
                    class="media-viewer-video"
                    controls
                    autoplay
                    controlslist="nodownload nofullscreen"
                    disablePictureInPicture
                ></video>
            </div>
        </div>
    </div>

    <!-- 右键菜单 (共用) -->
    <div v-if="contextMenu.show" class="context-menu" :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }" @click.stop>
        <div class="context-menu-item" @click="copyText">{{ getI18nPath('copy') }}</div>
    </div>
    
    <!-- 隐藏的文件选择输入框 -->
    <input
        ref="imageInputRef"
        type="file"
        accept="image/*"
        style="display: none"
        @change="handleImageSelect"
    />
    <input
        ref="videoInputRef"
        type="file"
        accept="video/*"
        style="display: none"
        @change="handleVideoSelect"
    />
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch,getCurrentInstance } from "vue";
import useI18nPath from "@/hook/useI18n";
import { uploadImge, useAsyncData,uploadFile } from "@/api";
import { getUserState, setUserState, setUserStateSync } from "@/store/userStore";
import base64ToFile from "@/common/utils/base64ToFile";
import { useGlobalAppShortcuts } from "@/composables/useAppShortcuts";

const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
import { createMessage } from "@/common/plugins/globalMessage";

// 导入 api 对象用于下载文件
const api = window.api;

const { getI18nPath } = useI18nPath("message.renderer.views.newMessageManageWindow");

// 初始化快捷键系统,使截图等快捷键在此窗口中可用
useGlobalAppShortcuts();

// 关键词回复缓存存储键
const KEYWORD_CACHE_KEY = 'keywordReplyList';
const KEYWORD_TOTAL_CACHE_KEY = 'keywordReplyTotal';

const activeTab = ref('welcome');
const switchTab = (tab) => {
    activeTab.value = tab;
    if (tab === 'keyword') {
        getKeywordReplyList();
    }
};

const switchValue = ref(1);
const autoReplySwitchValue = ref(false); // 关键词自动回复开关
const messageList = ref([]);
const keywordList = ref([]); // 关键词列表
const editingKeywordId = ref(null); // 正在编辑的关键词ID
const editingKeywordBackup = ref(null); // 编辑前的关键词备份
const keywordPageNum = ref(1); // 关键词分页页码
const keywordPageSize = ref(50); // 关键词分页每页数量
const keywordTotal = ref(0); // 关键词总数
const popupPosition = ref({ x: 0, y: 0 });
const imageInputRef = ref(null);
const videoInputRef = ref(null);
const textInputRef = ref(null);
let messageIdCounter = 0;
const showPopup = ref(false);
const uploadingMask = ref(false);
const showMediaViewer = ref(false);
const currentMedia = ref({});
const expandedMessages = ref(new Set()); // 存储展开的消息ID
const videoLoadingSet = ref(new Set()); // 存储正在加载的视频ID
const contextMenu = ref({
    show: false,
    x: 0,
    y: 0,
    hasSelectedText: false,
    fullContent: '' // 存储当前消息的完整内容
});

onMounted(() => {
    getWelcomeMessageList();
    getConfig();
    // 添加全局点击事件监听，点击空白处关闭弹窗
    document.addEventListener('click', handleClickOutside);
    // 添加全局点击事件监听，关闭右键菜单
    document.addEventListener('click', closeContextMenu);
});

onUnmounted(() => {
    // 移除全局点击事件监听
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('click', closeContextMenu);
});

watch(messageList, (newVal) => {
    setUserStateSync("welcomeMessageList", JSON.parse(JSON.stringify(newVal)));
});

// 计算属性:已启用的消息
const enabledMessages = computed(() => {
    return messageList.value.filter(msg => !!msg.isEnabled);
});

// 计算属性:未启用的消息
const disabledMessages = computed(() => {
    return messageList.value.filter(msg => !msg.isEnabled);
});

// 获取关键词回复列表
const getKeywordReplyList = async () => {
    // Step 1: 从本地缓存加载并优先显示
    const cachedList = await getUserState(KEYWORD_CACHE_KEY) || [];
    const cachedTotal = await getUserState(KEYWORD_TOTAL_CACHE_KEY) || 0;
    
    if (cachedList.length > 0) {
        keywordList.value = cachedList;
        keywordTotal.value = cachedTotal;
    }
    
    // Step 2: 从服务器获取最新数据
    const res = await useAsyncData("getAutoReply", {
        pageNum: keywordPageNum.value,
        pageSize: keywordPageSize.value,
    });
    
    if (res.resultCode === "200") {
        const serverList = res.content?.data.list || [];
        keywordTotal.value = res.content?.data.total || 0;
        
        // Step 3: 对比并合并数据
        const updatedList = serverList.map(serverItem => {
            const baseItem = {
                ...serverItem,
                // 根据 messageType 设置 replyType
                replyType: serverItem.messageType === 1 ? 'image' 
                         : serverItem.messageType === 13 ? 'video' 
                         : 'text',
            };
            
            // 查找本地缓存中的对应项
            const cachedItem = cachedList.find(c => c.id === serverItem.id);
            
            // 根据类型处理不同的字段
            if (serverItem.messageType === 1) {
                // 图片类型 - 检查 URL 是否变更
                baseItem.replyImageUrl = serverItem.imageUrl || serverItem.reduceImageUrl || serverItem.smallImageUrl;
                
                // 检查 URL 是否变更
                const urlChanged = !cachedItem || cachedItem.imageUrl !== serverItem.imageUrl;
                
                if (urlChanged) {
                    // URL 变更，需要重新下载
                    baseItem.localUrl = null;
                    downloadKeywordFile(serverItem.id, serverItem.reduceImageUrl || serverItem.imageUrl);
                } else {
                    // URL 未变更，使用缓存的本地路径
                    baseItem.localUrl = cachedItem.localUrl;
                }
            } else if (serverItem.messageType === 13) {
                // 视频类型 - 检查 URL 是否变更
                baseItem.replyVideoUrl = serverItem.videoUrl;
                baseItem.replyVideoCover = serverItem.videoImageUrl;
                
                // 检查视频 URL 和封面 URL 是否变更
                const videoUrlChanged = !cachedItem || cachedItem.videoUrl !== serverItem.videoUrl;
                const coverUrlChanged = !cachedItem || cachedItem.videoImageUrl !== serverItem.videoImageUrl;
                
                if (videoUrlChanged || coverUrlChanged) {
                    // 添加到加载状态
                    videoLoadingSet.value.add(serverItem.id);
                    
                    if (coverUrlChanged) {
                        baseItem.localVideoImage = null;
                        downloadKeywordFile(serverItem.id, serverItem.videoImageUrl, "localVideoImage");
                    } else {
                        baseItem.localVideoImage = cachedItem.localVideoImage;
                    }
                    
                    if (videoUrlChanged) {
                        baseItem.localUrl = null;
                        downloadKeywordFile(serverItem.id, serverItem.videoUrl);
                    } else {
                        baseItem.localUrl = cachedItem.localUrl;
                    }
                } else {
                    // URL 均未变更，使用缓存
                    baseItem.localUrl = cachedItem.localUrl;
                    baseItem.localVideoImage = cachedItem.localVideoImage;
                    
                    // 如果都已缓存，从加载状态中移除
                    if (baseItem.localUrl && baseItem.localVideoImage) {
                        videoLoadingSet.value.delete(serverItem.id);
                    }
                }
            } else {
                // 文本类型 - 参考欢迎语的换行处理逻辑，将转义字符串还原为真实换行符
                baseItem.replyContent = serverItem.content ? serverItem.content.replace(/\\n/g, "\n") : '';
            }
            
            return baseItem;
        });
        
        keywordList.value = updatedList;
        
        // Step 4: 保存到本地缓存
        await setUserState(KEYWORD_CACHE_KEY, updatedList);
        await setUserState(KEYWORD_TOTAL_CACHE_KEY, keywordTotal.value);
    }
};

// 关键词分页大小改变
const handleKeywordSizeChange = (val) => {
    keywordPageSize.value = val;
    keywordPageNum.value = 1;
    getKeywordReplyList();
};

// 关键词分页页码改变
const handleKeywordPageChange = (val) => {
    keywordPageNum.value = val;
    getKeywordReplyList();
};

// 新增关键词规则
const handleAddKeywordRule = () => {
    // 检查是否达到上限（使用总数而不是当前页数量）
    if (keywordList.value.length >= 50) {
        $message.error(getI18nPath('maxLimitReached'));
        return;
    }
    
    const isAdding = keywordList.value.find(item => item.isNew);
    if(isAdding) return;
    if(editingKeywordId.value != null) return;
    // 关闭所有正在编辑的元素
    editingKeywordId.value = null;
    // 移除所有未保存的新规则
    keywordList.value = keywordList.value.filter(item => !item.isNew);
    
    const newRule = {
        isNew: true,
        ruleName: '',
        keyword: '',
        replyType: 'text',
        replyContent: ''
    };
    keywordList.value.push(newRule); // 添加到列表末尾
    editingKeywordId.value = null; // 新项目用isNew标记，不需要设置editingKeywordId
    editingKeywordBackup.value = null; // 新增不需要备份
    
    // 等待DOM更新后滚动到底部
    nextTick(() => {
        const keywordListEl = document.querySelector('.keywordList');
        if (keywordListEl) {
            keywordListEl.scrollTo({
                top: keywordListEl.scrollHeight,
                behavior: 'smooth'
            });
        }
    });
};

// 编辑关键词规则
const editKeywordRule = (item) => {
    // 关闭其他正在编辑的元素
    // 移除所有未保存的新规则
    keywordList.value = keywordList.value.filter(rule => !rule.isNew);
    
    // 如果之前有正在编辑的项且未保存（通过cancelEdit或者切换编辑项触发），这里其实应该先还原之前的（如果是切换的情况）
    // 但目前的逻辑是互斥的，点击编辑会先触发上面的清理。
    // 为了防止异常，如果存在备份，说明上一个编辑没有正常关闭，应该先还原
    if (editingKeywordId.value && editingKeywordBackup.value) {
        const prevIndex = keywordList.value.findIndex(k => k.id === editingKeywordId.value);
        if (prevIndex > -1) {
             keywordList.value[prevIndex] = JSON.parse(JSON.stringify(editingKeywordBackup.value));
        }
    }

    // 设置当前编辑ID
    editingKeywordId.value = item.id;
    // 备份当前数据
    editingKeywordBackup.value = JSON.parse(JSON.stringify(item));
};

// 当前正在操作的关键词项
let currentKeywordItem = null;

// 处理回复类型变化
const handleReplyTypeChange = (item) => {
    // 切换类型时清空之前的内容
    item.replyContent = '';
    item.replyImageUrl = '';
    item.replyVideoUrl = '';
    item.replyVideoCover = '';
};

// 选择关键词回复图片
const selectKeywordImage = (item) => {
    currentKeywordItem = item;
    // 创建临时 input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = handleKeywordImageSelect;
    input.click();
};

// 处理关键词图片选择
const handleKeywordImageSelect = async (event) => {
    const file = event.target.files[0];
    if (!file || !currentKeywordItem) return;
    
    try {
        uploadingMask.value = true;
        const res = await uploadImge(file);
        currentKeywordItem.localUrl = file.path;
        if (res.resultCode == "200") {
            // 参考欢迎语的图片参数,保存完整的图片信息
            currentKeywordItem.replyImageUrl = res.content.fileUrl;
            currentKeywordItem.imageUrl = res.content.fileUrl;
            currentKeywordItem.smallImageUrl = res.content.fileThumbnailUrl;
            currentKeywordItem.reduceImageUrl = res.content.fileReduceUrl;
            currentKeywordItem.fileName = res.content.fileName;
            currentKeywordItem.imageSuffix = res.content.fileSuffix;
            currentKeywordItem.imageWidth = res.content.fileWidth;
            currentKeywordItem.imageHeight = res.content.fileHeight;
            currentKeywordItem.smallImageWidth = res.content.thumbnailFileWidth;
            currentKeywordItem.smallImageHeight = res.content.thumbnailFileHeight;
            currentKeywordItem.reduceImageWidth = res.content.reduceFileWidth;
            currentKeywordItem.reduceImageHeight = res.content.reduceFileHeight;
        }
    } catch (error) {
        console.error('上传图片失败:', error);
        $message.error(getI18nPath('uploadFailed'));
    } finally {
        uploadingMask.value = false;
        currentKeywordItem = null;
    }
};

// 选择关键词回复视频
const selectKeywordVideo = (item) => {
    currentKeywordItem = item;
    // 创建临时 input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.onchange = handleKeywordVideoSelect;
    input.click();
};

// 处理关键词视频选择
const handleKeywordVideoSelect = async (event) => {
    const file = event.target.files[0];
    if (!file || !currentKeywordItem) return;
    
    try {
        uploadingMask.value = true;
        
        // 获取视频封面 - 参考欢迎语的视频上传逻辑
        let videoImageUrl = '', videoImageWidth = '', videoImageHeight = '';
        const cover = await window.electron.ipcRenderer.invoke('capture-first-frame', file.path);
        const imgfile = base64ToFile(cover, "chatImage.png");
        const coverResult = await uploadImge(imgfile);
        if (coverResult.resultCode == "200") {
            videoImageUrl = coverResult.content.fileUrl;
            videoImageWidth = coverResult.content.fileWidth;
            videoImageHeight = coverResult.content.fileHeight;
        }
        
        // 上传视频
        const result = await window.electron.ipcRenderer.invoke('start-common-upload-file', {
            uploadId: Date.now(),
            filePath: file.path,
            fileName: file.name,
            chunkSize: 5 * 1024 * 1024,
        });

        currentKeywordItem.localUrl = cover;
        
        if (result.success) {
            // 参考欢迎语的视频参数,保存完整的视频信息
            currentKeywordItem.replyVideoUrl = result.uploadUrl;
            currentKeywordItem.replyVideoCover = videoImageUrl;
            currentKeywordItem.videoUrl = result.uploadUrl;
            currentKeywordItem.videoImageUrl = videoImageUrl;
            currentKeywordItem.videoSuffix = file.name.split('.').pop();
            currentKeywordItem.videoSize = file.size;
            currentKeywordItem.videoImageWidth = videoImageWidth;
            currentKeywordItem.videoImageHeight = videoImageHeight;
            currentKeywordItem.localVideoImage = cover;
        }
    } catch (error) {
        console.error('上传视频失败:', error);
        $message.error(getI18nPath('uploadFailed'));
    } finally {
        uploadingMask.value = false;
        currentKeywordItem = null;
    }
};

// 清空关键词媒体内容
const clearKeywordMedia = (item) => {
    item.replyContent = '';
    item.replyImageUrl = '';
    item.replyVideoUrl = '';
    item.replyVideoCover = '';
    item.imageUrl = '';
    item.videoUrl = '';
    item.videoImageUrl = '';
};

const cancelEdit = () => {
    // 如果是编辑已有规则，还原数据
    if (editingKeywordId.value && editingKeywordBackup.value) {
        const index = keywordList.value.findIndex(item => item.id === editingKeywordId.value);
        if (index > -1) {
            keywordList.value[index] = JSON.parse(JSON.stringify(editingKeywordBackup.value));
        }
    }
    
    editingKeywordId.value = null;
    editingKeywordBackup.value = null;
    currentKeywordItem = null;
    keywordList.value = keywordList.value.filter(item => !item.isNew);
};

// 保存关键词规则
const saveKeywordRule = async (item) => {
    console.log(item)
    if(!item.ruleName){
        $message.error(getI18nPath('ruleNameNotEmpty'));
        return;
    }
    if(!item.keyword){
        $message.error(getI18nPath('keywordNotEmpty'));
        return;
    }
    if (item.replyType === 'text' && !item.replyContent) {
        $message.error(getI18nPath('replyContentNotEmpty'));
        return;
    }
    if(item.replyType === 'image' && !item.imageUrl){
        $message.error(getI18nPath('replyImageNotEmpty'));
        return;
    }
    if(item.replyType === 'video' && !item.videoUrl){
        $message.error(getI18nPath('replyVideoNotEmpty'));
        return;
    }

    // 根据 replyType 设置 messageType
    let messageType = 0; // 默认为文本
    if (item.replyType === 'image') {
        messageType = 1;
    } else if (item.replyType === 'video') {
        messageType = 13;
    }

    // 准备要提交的数据 - 参考欢迎语的接口参数
    const submitData = {
        id: item.id,
        ruleName: item.ruleName,
        keyword: item.keyword,
        messageType: messageType,
    };

    // 根据消息类型添加对应的参数
    if (messageType === 0) {
        // 文本消息 - 参考欢迎语的换行处理逻辑，将真实换行符转换为转义字符串
        submitData.content = item.replyContent.replace(/\n/g, "\\n");
    } else if (messageType === 1) {
        // 图片消息 - 参考欢迎语的图片参数
        submitData.imageUrl = item.imageUrl;
        submitData.smallImageUrl = item.smallImageUrl;
        submitData.reduceImageUrl = item.reduceImageUrl;
        submitData.fileName = item.fileName;
        submitData.imageSuffix = item.imageSuffix;
        submitData.imageWidth = item.imageWidth;
        submitData.imageHeight = item.imageHeight;
        submitData.smallImageWidth = item.smallImageWidth;
        submitData.smallImageHeight = item.smallImageHeight;
        submitData.reduceImageWidth = item.reduceImageWidth;
        submitData.reduceImageHeight = item.reduceImageHeight;
    } else if (messageType === 13) {
        // 视频消息 - 参考欢迎语的视频参数
        submitData.videoUrl = item.videoUrl;
        submitData.videoImageUrl = item.videoImageUrl;
        submitData.videoSuffix = item.videoSuffix;
        submitData.videoSize = item.videoSize;
        submitData.videoImageWidth = item.videoImageWidth;
        submitData.videoImageHeight = item.videoImageHeight;
    }

    let res;
    if (item.id) {
        // 更新
        res = await useAsyncData("updateKeywordReply", submitData);
    } else {
        // 新增
        if (item.ruleName && item.keyword && (item.replyContent || item.imageUrl || item.videoUrl)) {
            delete submitData.id;
             res = await useAsyncData("addKeywordReply", submitData);
        } else {
            return; // 还没填完不保存
        }
    }

    if (res && res.resultCode === "200") {
        item.isNew = false;
        editingKeywordId.value = null; // 保存后退出编辑模式
        editingKeywordBackup.value = null; // 清除备份
        // 刷新列表或者更新当前项ID
        getKeywordReplyList();
    }else if(res.resultCode === "ER634"){
        $message.error(getI18nPath('ruleExist'));
    }
};

// 删除关键词规则
const deleteKeywordRule = async (item) => {
    try {
        if (!item.id) {
             // 如果是还没保存到后端的新项，直接从数组移除
            const index = keywordList.value.indexOf(item);
            if (index > -1) {
                keywordList.value.splice(index, 1);
            }
            editingKeywordId.value = null; // 清除编辑状态
            return;
        }

        await proxy.$confirm(
            getI18nPath('confirmDeleteRule'),
            getI18nPath('deleteConfirmTitle'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning',
            }
        );

        const res = await useAsyncData("deleteKeywordReply", { id: item.id });
        if (res.resultCode === "200") {
            editingKeywordId.value = null; // 清除编辑状态
            getKeywordReplyList();
        } else {
            $message.error(getI18nPath('deleteFailed'));
        }
    } catch (error) {
        console.log('取消删除');
    }
};

const getConfig = async () => {
    const res = await useAsyncData("getUserConfig", {});
    console.log("res", res);
    if(res.resultCode === "200"){
        // switchValue.value = res.content.data.welcomeMessageSwitch;
        switchValue.value = !!res.content.data.welcomeSwitch;
        // 加载关键词自动回复开关状态
        autoReplySwitchValue.value = !!res.content.data.autoReplySwitch;
    }
};

const handleSwitchChange = async (value) => {
    const res = await useAsyncData("updateUserWelcomeConfig", {
        welcome: switchValue.value ? 1 : 0,
    });
    getConfig();
};

// 处理关键词自动回复开关变化
const handleSwitchAutoReplyChange = async () => {
    try {
        const res = await useAsyncData("updateAutoReplyConfig", {
            autoReply: autoReplySwitchValue.value ? 1 : 0,
        });
        if (res.resultCode === "200") {
            createMessage(getI18nPath(autoReplySwitchValue.value ? 'autoReplyEnabled' : 'autoReplyDisabled'));
            getConfig(); // 重新加载配置确保状态同步
        } else {
            // 如果更新失败，恢复开关状态
            autoReplySwitchValue.value = !autoReplySwitchValue.value;
            $message.error(getI18nPath('updateFailed'));
        }
    } catch (error) {
        console.error('更新自动回复配置失败:', error);
        // 如果出错，恢复开关状态
        autoReplySwitchValue.value = !autoReplySwitchValue.value;
        $message.error(getI18nPath('updateFailed'));
    }
};

// 切换消息启用状态
const toggleMessageEnabled = async (item) => {
    try {
        // 如果消息还没有保存到后端(没有id),直接更新本地状态
        if (!item.id) {
            item.isEnabled = !item.isEnabled;
            return;
        }
        
        // 计算新的启用状态（但不直接修改item.isEnabled）
        const newEnabledValue = !item.isEnabled;
        // 先调用接口
        const res = await useAsyncData("updateWelcomeMessageIsEnabled", {
            id: item.id,
            isEnabled: newEnabledValue,
        });
        if (res.resultCode === "200") {
            // 更新成功，刷新列表以获取最新数据
            getWelcomeMessageList();
        } else {
            $message.error(getI18nPath('updateFailed'));
        }
    } catch (error) {
        console.error('切换启用状态失败:', error);
        $message.error(getI18nPath('updateFailed'));
    }
};

// 处理点击空白处关闭弹窗
const handleClickOutside = () => {
    if (showPopup.value) {
        showPopup.value = false;
    }
};

// 处理添加消息按钮点击
const handleAddMessage = (event) => {
    addTextMessage();
    return;
    event.stopPropagation();
    if(messageList.value.length >= 10){
        $message.error(getI18nPath('maxLimit'));
        return;
    }

    // 弹窗尺寸（需要与CSS中的样式匹配）
    const popupWidth = 140; // 弹窗宽度
    const popupHeight = 120; // 弹窗高度（3个选项，每个约40px）

    // 获取窗口尺寸
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // 计算初始位置
    let x = event.clientX;
    let y = event.clientY;

    // 检查右边界，如果超出则向左调整
    if (x + popupWidth > windowWidth) {
        x = windowWidth - popupWidth - 10; // 留10px边距
    }

    // 检查底部边界，如果超出则向上调整
    if (y + popupHeight > windowHeight) {
        y = windowHeight - popupHeight - 10; // 留10px边距
    }

    // 检查左边界
    if (x < 10) {
        x = 10;
    }

    // 检查顶部边界
    if (y < 10) {
        y = 10;
    }

    // 设置弹窗位置
    popupPosition.value = { x, y };

    // 显示弹窗
    showPopup.value = true;
};

// 选择消息类型
const selectMessageType = (type) => {
    // 根据类型执行不同的操作
    switch (type) {
        case "text":
            // 添加文本消息 - 在列表中新增一个输入框
            addTextMessage();
            break;
        case "image":
            // 打开图片选择器
            imageInputRef.value?.click();
            break;
        case "video":
            // 打开视频选择器
            videoInputRef.value?.click();
            break;
    }

    // 关闭弹窗
    showPopup.value = false;
};

// 添加文本消息
const addTextMessage = () => {
    // 检查是否达到上限
    if (messageList.value.length >= 50) {
        $message.error(getI18nPath('maxLimitReached'));
        return;
    }
    
    const newMessage = {
        type: "text",
        content: "",
        isEditing: true,
        isEnabled: false,
    };
    messageList.value.push(newMessage);

    // 等待DOM更新后自动聚焦输入框
    nextTick(() => {
        if (textInputRef.value) {
            // 如果是数组，获取最后一个元素
            const input = Array.isArray(textInputRef.value)
                ? textInputRef.value[textInputRef.value.length - 1]
                : textInputRef.value;
            input?.focus();
        }
    });
};

// 保存文本消息
const saveTextMessage = async (item) => {
    console.log("item", item);
    if(item.id){
        const res = await useAsyncData("updateWelcomeMessage", {
            id: item.id,
            content: item.content.replace(/\n/g, "\\n"),
        });
        if(res.resultCode === "200"){
            getWelcomeMessageList();
        }else{
            $message.error(getI18nPath('updateFailed'));
        }
    }else {
        if (item.content.trim()) {
            item.isEditing = false;
            addWelcomeMessage({
                messageType: 0,
                content: item.content.replace(/\n/g, "\\n"),
                isEnabled: item.isEnabled !== undefined ? item.isEnabled : true, // 默认启用
            });
        } else {
            // 如果内容为空，删除该项
            const index = messageList.value.findIndex((msg) => msg.id === item.id);
            if (index !== -1) {
                messageList.value.splice(index, 1);
            }
        }
    }
};

// 处理图片选择
const handleImageSelect = async(event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
        // 显示上传遮罩
        uploadingMask.value = true;
        
        const res = await uploadImge(file);
        if(res.resultCode == "200"){
            addWelcomeMessage({
                messageType: 1,
                imageUrl: res.content.fileUrl,
                smallImageUrl: res.content.fileThumbnailUrl,
                reduceImageUrl: res.content.fileReduceUrl,
                fileName: res.content.fileName,
                imageSuffix: res.content.fileSuffix,
                imageWidth: res.content.fileWidth,
                imageHeight: res.content.fileHeight,
                smallImageWidth: res.content.thumbnailFileWidth,
                smallImageHeight: res.content.thumbnailFileHeight,
                reduceImageWidth: res.content.reduceFileWidth,
                reduceImageHeight: res.content.reduceFileHeight,
                isEnabled: true, // 默认启用
            })
        }
    } catch (error) {
        console.error('上传图片失败:', error);
        $message.error(getI18nPath('uploadFailed'));
    } finally {
        // 隐藏上传遮罩
        uploadingMask.value = false;
        // 清空input，允许重复选择同一文件
        event.target.value = "";
    }
};

// 处理视频选择
const handleVideoSelect = async(event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
        // 显示上传遮罩
        uploadingMask.value = true;
        
        let videoImageUrl = "",videoImageWidth = "",videoImageHeight = "";
        const cover = await window.electron.ipcRenderer.invoke('capture-first-frame', file.path);
        const imgfile = base64ToFile(cover, "chatImage.png");
        const coverResult = await uploadImge(imgfile);
        if(coverResult.resultCode == "200"){
            videoImageUrl = coverResult.content.fileUrl;
            videoImageWidth = coverResult.content.fileWidth;
            videoImageHeight = coverResult.content.fileHeight;
        }

        // 创建预览URL
        const result = await window.electron.ipcRenderer.invoke('start-common-upload-file', {
            uploadId: Date.now(),
            filePath: file.path,
            fileName: file.name,
            chunkSize: 5 * 1024 * 1024,
        });
        if(result.success){
            addWelcomeMessage({
                messageType: 13,
                videoUrl: result.uploadUrl,
                videoImageUrl: videoImageUrl,
                videoSuffix: file.name.split('.').pop(),
                videoSize: file.size,
                videoImageWidth: videoImageWidth,
                videoImageHeight: videoImageHeight,
                isEnabled: true, // 默认启用
            })
        }
    } catch (error) {
        console.error('上传视频失败:', error);
        $message.error(getI18nPath('uploadFailed'));
    } finally {
        // 隐藏上传遮罩
        uploadingMask.value = false;
        // 清空input，允许重复选择同一文件
        event.target.value = "";
    }
};

// 编辑消息
const editMessage = (item) => {
    if (item.type === "text") {
        item.isEditing = true;
        nextTick(() => {
            if (textInputRef.value) {
                const input = Array.isArray(textInputRef.value)
                    ? textInputRef.value.find((el, index) => {
                          const listItem = messageList.value[index];
                          return listItem && listItem.id === item.id;
                      })
                    : textInputRef.value;
                input?.focus();
            }
        });
    }
    // 图片和视频可以重新选择文件
    else if (item.type === "image") {
        imageInputRef.value?.click();
        // 可以选择是更新还是新增
    } else if (item.type === "video") {
        videoInputRef.value?.click();
        // 可以选择是更新还是新增
    }
};

// 删除消息
const deleteMessage = async (item) => {
    try {
        await proxy.$confirm(
            getI18nPath('deleteConfirmMessage'),
            getI18nPath('deleteConfirmTitle'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning',
            }
        );
        
        const res = await useAsyncData("deleteWelcomeMessage", {
            id: item.id,
        });
        if(res.resultCode === "200"){
            getWelcomeMessageList();
        }else{
            $message.error(getI18nPath('deleteFailed'));
        }
    } catch (error) {
        // 用户取消删除
        console.log('取消删除');
    }
};

// 上移
const moveUp = async(index) => {
    const msgSort = messageList.value[index].msgSort;
    messageList.value[index].msgSort = messageList.value[index-1].msgSort;
    messageList.value[index-1].msgSort = msgSort;
    const res = await useAsyncData("updateWelcomeMessageSort", {sortData:JSON.stringify(messageList.value.map(item=>({
        id:item.id,
        msgSort:item.msgSort,
    })))});
    if(res.resultCode === "200"){
        getWelcomeMessageList();
    }else{
        $message.error(getI18nPath('moveUpFailed'));
    }
};

// 下移
const moveDown = async (index) => {
    const msgSort = messageList.value[index].msgSort;
    messageList.value[index].msgSort = messageList.value[index+1].msgSort;
    messageList.value[index+1].msgSort = msgSort;
    const res = await useAsyncData("updateWelcomeMessageSort", {sortData:JSON.stringify(messageList.value.map(item=>({
        id:item.id,
        msgSort:item.msgSort,
    })))});
    if(res.resultCode === "200"){
        getWelcomeMessageList();
    }else{
        $message.error(getI18nPath('moveDownFailed'));
    }
};

const addWelcomeMessage = async (data) => {
    const res = await useAsyncData("addWelcomeMessage", data);
    if(res.resultCode === "200"){
        // messageList.value = res.content;
        getWelcomeMessageList();
    }
};

const getWelcomeMessageList = async () => {
    let res = await useAsyncData("getWelcomeMessageList", {pageNum:1,pageSize:100});
    if(res.resultCode === "200"){
        const isFirst = res.content.data.list.length>1 && res.content.data.list.every(item=> item.isEnabled);
        if(isFirst){
            await useAsyncData("unCheckWelcomeMessage");
            await proxy.$confirm(
                getI18nPath('unCheckConfirm'),
                {
                    confirmButtonText: getI18nPath('confirm'),
                    showCancelButton: false,
                    type: 'warning',
                }
            ).catch(() => {});
            res = await useAsyncData("getWelcomeMessageList", {pageNum:1,pageSize:100});
        }
        let newMessageList = res.content.data.list.map(item=>{
            return {
                ...item,
                type: item.messageType === 1 ? "image" : item.messageType === 13 ? "video" : "text",
            }
        });
        let localMessageList = await getUserState("welcomeMessageList") || [];
        console.log("localMessageList", localMessageList);
        newMessageList.forEach(item=>{
            if(item.content){
                item.content = item.content.replace(/\\n/g, "\n");
            }
            if(item.messageType === 1){
                item.localUrl = localMessageList.find(localItem=>localItem.id === item.id)?.localUrl;
                if(!item.localUrl){
                    downloadFile(item.id,item.reduceImageUrl);
                }
            }else if(item.messageType === 13){
                item.localUrl = localMessageList.find(localItem=>localItem.id === item.id)?.localUrl;
                item.localVideoImage = localMessageList.find(localItem=>localItem.id === item.id)?.localVideoImage;
                
                // 如果视频或封面未下载，添加到加载状态
                if(!item.localVideoImage || !item.localUrl){
                    videoLoadingSet.value.add(item.id);
                }
                
                if(!item.localVideoImage){
                    downloadFile(item.id,item.videoImageUrl,"localVideoImage");
                }
                if(!item.localUrl){
                    downloadFile(item.id,item.videoUrl);
                }
            }
            
        });
        messageList.value = newMessageList;
    }
};

const downloadFile = async (id,url,key) => {
    const localUrl = await api.downloadPrivateFile(url);
    console.log("localUrl", localUrl);
    if(localUrl){
        const targetItem = messageList.value.find(item=>item.id === id);
        if(targetItem){
            targetItem[key || "localUrl"] = localUrl;
            
            // 检查视频类型的消息，如果视频和封面都已加载，移除加载状态
            if(targetItem.type === 'video' && targetItem.localUrl && targetItem.localVideoImage){
                videoLoadingSet.value.delete(id);
            }
            
            messageList.value = [...messageList.value];
        }
    }
};

// 下载关键词回复的文件(图片/视频)
const downloadKeywordFile = async (id, url, key) => {
    const localUrl = await api.downloadPrivateFile(url);
    console.log("downloadKeywordFile localUrl", localUrl);
    if (localUrl) {
        const targetItem = keywordList.value.find(item => item.id === id);
        if (targetItem) {
            targetItem[key || "localUrl"] = localUrl;
            
            // 检查视频类型的消息,如果视频和封面都已加载,移除加载状态
            if (targetItem.replyType === 'video' && targetItem.localUrl && targetItem.localVideoImage) {
                videoLoadingSet.value.delete(id);
            }
            
            keywordList.value = [...keywordList.value];
            
            // 保存到本地存储 - 使用正确的关键词缓存存储键
            let localList = await getUserState(KEYWORD_CACHE_KEY) || [];
            const existingIndex = localList.findIndex(m => m.id === id);
            if (existingIndex >= 0) {
                localList[existingIndex][key || "localUrl"] = localUrl;
            } else {
                localList.push({
                    id: id,
                    [key || "localUrl"]: localUrl
                });
            }
            await setUserState(KEYWORD_CACHE_KEY, localList);
        }
    }
};

// 打开媒体查看器
const openMediaViewer = (item) => {
    currentMedia.value = item;
    // showMediaViewer.value = true;
    window.electron.ipcRenderer.send('open-media-preview', {
        module: 'preview',
        url: item.localUrl,
        type: item.type === 'image' ? 'image' : 'video',
    });
};

// 打开关键词媒体查看器
const openKeywordMediaViewer = (item) => {
    currentMedia.value = item;
    window.electron.ipcRenderer.send('open-media-preview', {
        module: 'preview',
        url: item.localUrl,
        type: item.replyType === 'image' ? 'image' : 'video',
    });
};

// 关闭媒体查看器
const closeMediaViewer = () => {
    showMediaViewer.value = false;
    currentMedia.value = {};
};

// 判断文本是否超过3行
const isLongText = (content) => {
    if (!content) return false;
    return content.length > 150 || content.split('\n').length > 3;
};

// 切换展开/收起状态
const toggleExpand = (messageId) => {
    if (expandedMessages.value.has(messageId)) {
        expandedMessages.value.delete(messageId);
    } else {
        expandedMessages.value.add(messageId);
    }
};

// 处理右键菜单
const handleContextMenu = (event, item) => {
    event.preventDefault();
    event.stopPropagation();
    
    // 检测是否有选中文本
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    contextMenu.value.hasSelectedText = !!selectedText;
    
    // 存储消息完整内容
    contextMenu.value.fullContent = item.content || '';
    
    // 计算菜单位置
    const clickX = event.clientX;
    const clickY = event.clientY;
    const menuWidth = 100;
    const menuHeight = 48; // 固定高度，因为现在总是显示复制按钮
    
    // 边界检测
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    let x = clickX;
    let y = clickY;
    
    if (x + menuWidth > windowWidth) {
        x = windowWidth - menuWidth - 10;
    }
    if (y + menuHeight > windowHeight) {
        y = windowHeight - menuHeight - 10;
    }
    x = Math.max(10, x);
    y = Math.max(10, y);
    
    contextMenu.value.x = x;
    contextMenu.value.y = y;
    contextMenu.value.show = true;
};

// 关闭右键菜单
const closeContextMenu = () => {
    contextMenu.value.show = false;
};

// 复制文本
const copyText = async () => {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    // 如果有选中文本，复制选中的；否则复制全部
    const textToCopy = selectedText || contextMenu.value.fullContent;
    
    if (textToCopy) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(textToCopy);
            } else {
                const clipboard = window.api.clipboard;
                clipboard.writeText(textToCopy);
            }
            createMessage(getI18nPath('copySuccess'));
        } catch (error) {
            console.error('复制失败:', error);
            createMessage(getI18nPath('copyFailed'));
        }
    } else {
        $message.warning('没有可复制的内容');
    }
    closeContextMenu();
};
</script>

<style scoped lang="less">
.listCount{color: #999; text-align: right; margin-bottom: 15px;}
.pageTitle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding:30px 20px 20px;
    border-bottom: 1px solid #e0e0e0;
    app-region: drag;

    /* Tabs 样式 */
    .tabs {
        display: flex;
        align-items: center;
        gap: 20px;
        app-region: no-drag;

        .tab-item {
            font-size: 16px;
            font-weight: 500;
            color: #666;
            cursor: pointer;
            position: relative;
            padding-bottom: 5px;
            transition: color 0.3s;

            &.active {
                color: #000;
                font-weight: 600;

                &::after {
                    content: '';
                    position: absolute;
                    bottom: -21px; /* 调整下划线位置以贴合border-bottom */
                    left: 0;
                    width: 100%;
                    height: 3px;
                    background-color: #409eff;
                    border-radius: 2px 2px 0 0;
                }
            }
             &:hover {
                color: #333;
            }
        }
    }


    .addMessage {
        background: #409eff;
        border-radius: 5px;
        text-align: center;
        padding: 6px 10px;
        color: #fff;
        cursor: pointer;
        font-size: 12px;
        app-region: no-drag;
    }
}
/* 关键词列表样式 */
.keywordList {
    padding: 0 20px 20px;
    height: calc(100vh - 190px); // 减去头部高度
    overflow-y: auto;

    .keywordItem {
        margin-bottom: 20px;
        
        .keyword-card {
             border-radius: 8px;
             padding: 40px 20px 20px;
             position: relative;
             background: #FFF;
             overflow: hidden;
             
             .operate-bar {
                 position: absolute;
                 right: 20px;
                 top: 10px;
                 display: flex;
                 gap: 10px;
                 
                  .operate-item {
                    width: 20px;
                    height: 20px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 4px;
                    transition: all 0.2s;

                    &:hover {
                        background-color: rgba(0, 0, 0, 0.05);
                    }

                    img {
                        width: 14px;
                        height: 14px;
                        opacity: 0.6;
                    }
                }
                
                .operate-btn {
                    font-size: 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    transition: all 0.2s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    
                    img {
                        width: 20px;
                        height: 20px;
                    }
                    
                    &.confirm-btn {
                        padding: 6px 10px;
                        background-color: #409eff;
                        color: #fff;
                        
                        &:hover {
                            background-color: #409eff;
                        }
                    }
                    
                    &.delete-btn {
                        color: #fff;
                    }
                    &.delete-btn-edit{
                        color: #fff;
                        padding: 6px 10px;
                        background-color: #409eff;
                        &:hover {
                            background-color: #409eff;
                        }
                    }
                    
                }
             }

             .form-item {
                 margin-bottom: 15px;
                 display: flex;
                 align-items: center;

                 &.reply-content{
                    flex-flow: column;
                    &>div{
                        width: 100%;
                    }
                    .input-wrapper{
                        margin-top: 15px;
                    }
                 }
                 
                 &:last-child {
                     margin-bottom: 0;
                     align-items: flex-start;
                 }
                 
                 .label {
                     font-size: 14px;
                     color: #333;
                     min-width: 80px;
                     flex-shrink: 0;
                 }
                 
                 .input-wrapper {
                     flex: 1;
                     
                     // 确保el-input的背景色
                     :deep(.el-input__inner) {
                         background-color: #FFF;
                     }
                     
                     :deep(.el-textarea__inner) {
                         background-color: #FFF;
                     }
                 }
                 
                 .label-row {
                     display: flex;
                     flex-direction: row;
                     align-items: center;
                     justify-content: space-between;
                     gap: 8px;
                     min-width: 80px;
                     padding-top: 8px;
                     flex-shrink: 0;
                     
                     .label {
                         min-width: auto;
                         padding-top: 0;
                         font-size: 14px;
                         color: #333;
                     }
                     
                     .type-select-dropdown {
                         width: 100px;
                     }
                 }
                 
                 .media-upload-wrapper {
                     .upload-btn {
                         display: flex;
                         flex-direction: column;
                         align-items: center;
                         justify-content: center;
                         width: 120px;
                         height: 120px;
                         border: 1px dashed #d9d9d9;
                         border-radius: 8px;
                         cursor: pointer;
                         transition: all 0.3s;
                         background-color: #fafafa;
                         
                         &:hover {
                             border-color: #409eff;
                             background-color: #f5f7fa;
                         }
                         
                         .upload-icon {
                             width: 32px;
                             height: 32px;
                             margin-bottom: 8px;
                             opacity: 0.5;
                         }
                         
                         span {
                             font-size: 12px;
                             color: #999;
                         }
                     }
                     
                     .media-preview {
                         position: relative;
                         display: inline-block;
                         
                         .preview-thumb {
                             max-width: 200px;
                             max-height: 150px;
                             border-radius: 8px;
                             object-fit: cover;
                         }
                         
                         .video-play-overlay {
                             position: absolute;
                             top: 50%;
                             left: 50%;
                             transform: translate(-50%, -50%);
                             pointer-events: none;
                         }
                         
                         .media-actions {
                             margin-top: 8px;
                             display: flex;
                             gap: 12px;
                             
                             .action-btn {
                                 font-size: 12px;
                                 color: #409eff;
                                 cursor: pointer;
                                 
                                 &:hover {
                                     text-decoration: underline;
                                 }
                                 
                                 &.delete {
                                     color: #f56c6c;
                                 }
                             }
                         }
                     }
                 }
             }
              
              // 查看模式样式
              .static-content {
                  border-radius: 4px;
                  color: #333;
                  padding: 0px 12px;
                  word-break: break-all;
                  white-space: pre-wrap;
                  line-height: initial;
                  
                  .text-content {
                      word-break: break-all;
                      white-space: pre-wrap;
                      line-height: 1.5;
                      user-select: text;
                      -webkit-user-select: text;
                      
                      &.text-collapsed {
                          display: -webkit-box;
                          -webkit-box-orient: vertical;
                          -webkit-line-clamp: 3;
                          line-clamp: 3;
                          overflow: hidden;
                      }
                  }
                  
                  .expand-toggle {
                      color: #409eff;
                      cursor: pointer;
                      font-size: 13px;
                      margin-top: 5px;
                      transition: color 0.3s;
                      text-align: right;
                      &:hover {
                          color: #66b1ff;
                      }
                  }
              }
              
              .type-label {
                  font-size: 12px;
                  color: #666;
                  padding: 4px 8px;
                  background-color: #e8f4ff;
                  border-radius: 4px;
              }
              
              .static-media {
                  padding: 8px;
                  background-color: #f5f5f5;
                  border-radius: 4px;
                  
                  .static-image {
                      max-width: 200px;
                      max-height: 150px;
                      border-radius: 8px;
                      object-fit: cover;
                  }
                  
                  .static-video-wrapper {
                      position: relative;
                      display: inline-block;
                      
                      .static-video {
                          max-width: 200px;
                          max-height: 150px;
                          border-radius: 8px;
                          object-fit: cover;
                      }
                      
                      .video-play-overlay {
                          position: absolute;
                          top: 50%;
                          left: 50%;
                          transform: translate(-50%, -50%);
                          pointer-events: none;
                      }
                  }
                  
                  .video-loading {
                      display: flex;
                      flex-direction: column;
                      align-items: center;
                      justify-content: center;
                      min-height: 150px;
                      gap: 15px;

                      .video-loading-spinner {
                          width: 40px;
                          height: 40px;
                          border: 3px solid rgba(64, 158, 255, 0.2);
                          border-top-color: #409eff;
                          border-radius: 50%;
                          animation: spin 1s linear infinite;
                      }

                      .video-loading-text {
                          font-size: 14px;
                          color: #666;
                      }
                  }
              }
              
         }
     }

    .pagination-wrapper {
        padding: 20px;
        display: flex;
        justify-content: flex-end;
        border-top: 1px solid #e0e0e0;
        margin-top: 10px;
    }
}
// 设置部分样式
.setting-section {
    padding: 20px;
}

.setting-group {
    border-radius: 12px;
    transition: all 0.2s;

    .setting-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        position: relative;
        transition: all 0.2s;

        &::after {
            content: "";
            position: absolute;
            bottom: 0;
            left: 20px;
            right: 20px;
            height: 1px;
            background-color: #F0F0F0;
        }

        &:last-child::after {
            display: none;
        }

        .setting-info {
            flex: 1;
            margin-right: 16px;

            .setting-label {
                display: block;
                font-size: 14px;
                font-weight: 500;
                color: #000;
                margin-bottom: 4px;
            }

            .setting-desc {
                display: block;
                font-size: 12px;
                color: #999;
                line-height: 1.4;
            }
        }

        .setting-control {
            flex-shrink: 0;
        }
    }
}

.messageList {
    padding: 20px;
    padding-top: 0;
    height: calc(100vh - 200px);
    overflow-y: auto;
    
    .message-group {
        margin-bottom: 30px;
        
        &:last-child {
            margin-bottom: 0;
        }
        
        .group-title {
            font-size: 16px;
            font-weight: 600;
            color: #333;
            margin-bottom: 15px;
            padding-bottom: 8px;
        }
    }
    
    .setting-title {
        font-size: 16px;
        font-weight: 500;
        color: #000;
        margin-bottom: 10px;
    }
    

    .messageItem {
        position: relative;
        margin-bottom: 15px;
        padding: 15px;
        border-radius: 8px;
        background: #FFF;
        .title{
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 10px;
            .text{
                font-size: 14px;
                color: #000;
                cursor: pointer;
                pointer-events: auto;
                z-index: 2;
            }
        }

        .content {
            margin-bottom: 10px;
            min-height: 40px;

            .text-content {
                display: block;
                word-break: break-all;
                white-space: pre-wrap;
                line-height: 1.5;
                user-select: text;
                -webkit-user-select: text;
                
                &.text-collapsed {
                    display: -webkit-box;
                    -webkit-box-orient: vertical;
                    -webkit-line-clamp: 3;
                    line-clamp: 3;
                    overflow: hidden;
                }
            }

            .expand-toggle {
                color: #409eff;
                cursor: pointer;
                font-size: 13px;
                margin-top: 5px;
                transition: color 0.3s;
                text-align: right;
                &:hover {
                    color: #66b1ff;
                }
            }

            .text-input {
                width: 100%;
                border-radius: 4px;
                font-size: 14px;
                outline: none;
                transition: border-color 0.3s;
                resize: none;
                height: fit-content;

                &:focus {
                    border-color: #409eff;
                }

                &::placeholder {
                    color: #bbb;
                }
            }

            .preview-image {
                width: 100%;
                max-height: 200px;
                border-radius: 4px;
                object-fit: scale-down;
                cursor: pointer;
                transition: opacity 0.2s;

                &:hover {
                    opacity: 0.8;
                }
            }

            .video-loading {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 200px;
                background-color: #f5f5f5;
                border-radius: 4px;
                gap: 15px;

                .video-loading-spinner {
                    width: 40px;
                    height: 40px;
                    border: 3px solid rgba(64, 158, 255, 0.2);
                    border-top-color: #409eff;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                }

                .video-loading-text {
                    font-size: 14px;
                    color: #666;
                }
            }

            .video-wrapper {
                position: relative;
                width: 100%;
                cursor: pointer;
                border-radius: 4px;
                overflow: hidden;

                &:hover {
                    .preview-video {
                        opacity: 0.8;
                    }

                    .video-play-icon {
                        transform: translate(-50%, -50%) scale(1.1);
                    }
                }

                .preview-video {
                    width: 100%;
                    max-height: 200px;
                    border-radius: 4px;
                    display: block;
                    transition: opacity 0.2s;
                }

                .video-play-icon {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    pointer-events: none;
                    transition: transform 0.2s;
                    z-index: 1;

                    svg {
                        filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.3));
                    }
                }
            }
        }

        .operates {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 5px;

            div {
                cursor: pointer;
                font-size: 13px;
                color: #666;
                transition: color 0.2s;

                &:hover {
                    color: #409eff;
                }
            }
            .operate-item {
                cursor: pointer;
                width: 20px;
                height: 20px;
                img {
                    width: 100%;
                    height: 100%;
                }
                
                &.enabled-switch {
                    width: auto;
                    height: auto;
                    margin-right: 8px;
                }
            }
        }
    }
}

// 消息类型选择弹窗样式
.message-type-popup {
    position: fixed;
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    padding: 4px 0;
    z-index: 9999;
    min-width: 100px;
    animation: popupFadeIn 0.2s ease;
    app-region: no-drag;

    .popup-item {
        padding: 10px 20px;
        cursor: pointer;
        transition: background-color 0.2s;
        font-size: 14px;
        color: #333;
        text-align: center;
        user-select: none;

        &:hover {
            background-color: #f5f5f5;
        }

        &:active {
            background-color: #e8e8e8;
        }
    }
}

// 上传遮罩样式
.upload-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.7);
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: fadeIn 0.3s ease;

    .upload-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 20px;

        .upload-spinner {
            width: 50px;
            height: 50px;
            border: 4px solid rgba(255, 255, 255, 0.3);
            border-top-color: #fff;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }

        .upload-text {
            font-size: 16px;
            color: #fff;
            font-weight: 500;
        }
    }
}

@keyframes fadeIn {
    from {
        opacity: 0;
    }
    to {
        opacity: 1;
    }
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}
.no-content-tips{
    text-align: center;
    min-height: 100px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #888888;
    font-size: 14px;
}
// 媒体查看弹窗样式
.media-viewer-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: transparent;
    z-index: 10001;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: fadeIn 0.3s ease;

    .media-viewer-content {
        position: relative;
        width: 80vw;
        height: 80vh;
        background-color: #fff;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        padding: 20px;
        display: flex;
        align-items: center;
        justify-content: center;

        .media-viewer-close {
            position: absolute;
            top: 10px;
            right: 10px;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: #666;
            font-size: 24px;
            z-index: 10002;
            transition: all 0.2s;
            background-color: rgba(0, 0, 0, 0.05);
            border-radius: 50%;
            app-region: no-drag;

            &:hover {
                transform: scale(1.1);
                color: #409eff;
                background-color: rgba(64, 158, 255, 0.1);
            }

            span {
                line-height: 1;
            }
        }

        .media-viewer-wrapper {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;

            .media-viewer-image {
                max-width: 100%;
                max-height: 100%;
                object-fit: contain;
                border-radius: 8px;
            }

            .media-viewer-video {
                max-width: 100%;
                max-height: 100%;
                border-radius: 8px;
            }
        }
    }
}

// 右键菜单样式
.context-menu {
    position: fixed;
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
    z-index: 9999;
    padding: 4px 0;
    // min-width: 100px;

    .context-menu-item {
        padding: 8px 16px;
        font-size: 14px;
        color: #000;
        cursor: pointer;
        transition: background-color 0.2s;
        white-space: nowrap;

        &:hover {
            background-color: #f5f5f5;
        }
    }
}

// 圆形 checkbox 样式
.round-checkbox {
    position: relative;
    z-index: 1;
    cursor: pointer !important;
    pointer-events: auto !important;
    
    :deep(.el-checkbox__input) {
        .el-checkbox__inner {
            border-radius: 50%;
            width: 16px;
            height: 16px;
            cursor: pointer;
        }

        &.is-checked .el-checkbox__inner {
            background-color: #409eff;
            border-color: #409eff;
        }
    }

    :deep(.el-checkbox__label) {
        font-size: 14px;
        color: #000;
        padding-left: 8px;
        cursor: pointer;
    }
}

</style>

<style>
body{
    background: #F4F4F4;
}
</style>