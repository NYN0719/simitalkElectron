<template>
    <div class="pageTitle">
        <div class="title">{{ getI18nPath('title') }}</div>
        <div class="addMessage" @click="handleAddMessage">{{ getI18nPath('addNew') }}</div>
    </div>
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

        <!-- 动态渲染消息列表 -->
        <div
            v-for="(item, index) in messageList"
            :key="item.id"
            class="messageItem"
            v-if="messageList.length > 0"
        >
            <div class="title">
                <div class="text">
                    <template v-if="item.type === 'text'">{{ getI18nPath('textMessage', { index: index + 1 }) }}</template>
                    <template v-else-if="item.type === 'image'">{{ getI18nPath('imageMessage', { index: index + 1 }) }}</template>
                    <template v-else-if="item.type === 'video'">{{ getI18nPath('videoMessage', { index: index + 1 }) }}</template>
                </div>
                <div class="operates">
                    <div class="operate-item" @click="moveUp(index)" v-if="index > 0">
                        <img src="@/assets/images/settings/up.png" alt="上" />
                    </div>
                    <div class="operate-item" @click="moveDown(index)" v-if="index < messageList.length - 1">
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

        <!-- 消息类型选择弹窗 -->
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

        <!-- 上传遮罩 -->
        <div v-if="uploadingMask" class="upload-mask">
            <div class="upload-content">
                <div class="upload-spinner"></div>
                <div class="upload-text">{{ getI18nPath('uploading') }}</div>
            </div>
        </div>

        <!-- 媒体查看弹窗 -->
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

        <!-- 右键菜单 -->
        <div v-if="contextMenu.show" class="context-menu" :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }" @click.stop>
            <div class="context-menu-item" @click="copyText">{{ getI18nPath('copy') }}</div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch,getCurrentInstance } from "vue";
import useI18nPath from "@/hook/useI18n";
import { uploadImge, useAsyncData,uploadFile } from "@/api";
import { getUserState, setUserState, setUserStateSync } from "@/store/userStore";
import base64ToFile from "@/common/utils/base64ToFile";

const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
import { createMessage } from "@/common/plugins/globalMessage";

const { getI18nPath } = useI18nPath("message.renderer.views.newMessageManageWindow");

const switchValue = ref(1);
const messageList = ref([]);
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

const getConfig = async () => {
    const res = await useAsyncData("getUserConfig", {});
    console.log("res", res);
    if(res.resultCode === "200"){
        // switchValue.value = res.content.data.welcomeMessageSwitch;
        switchValue.value = !!res.content.data.welcomeSwitch;
    }
};

const handleSwitchChange = async (value) => {
    const res = await useAsyncData("updateUserWelcomeConfig", {
        welcome: switchValue.value ? 1 : 0,
    });
    getConfig();
};

// 处理点击空白处关闭弹窗
const handleClickOutside = () => {
    if (showPopup.value) {
        showPopup.value = false;
    }
};

// 处理添加消息按钮点击
const handleAddMessage = (event) => {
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
    const newMessage = {
        type: "text",
        content: "",
        isEditing: true,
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
    const res = await useAsyncData("getWelcomeMessageList", {});
    if(res.resultCode === "200"){
        let newMessageList = res.content.data.map(item=>{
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

// 关闭媒体查看器
const closeMediaViewer = () => {
    showMediaViewer.value = false;
    currentMedia.value = {};
};

// 判断文本是否超过3行
const isLongText = (content) => {
    if (!content) return false;
    // 粗略估算：假设平均每行50-60个字符，3行就是150-180个字符
    // 考虑到换行符，设置一个合理的阈值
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

.pageTitle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding:30px 20px 20px;
    border-bottom: 1px solid #e0e0e0;
    app-region: drag;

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
    height: calc(100vh - 200px);
    overflow-y: auto;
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
</style>

<style>
body{
    background: #F4F4F4;
}
</style>