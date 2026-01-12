<template>
    <div class="session-history-container">
        <!-- 头部标题 -->
        <div class="header">
            <div class="title">{{ sessionName }}的聊天记录({{ resultCount }})</div>
        </div>

        <!-- 搜索框 -->
        <div class="search-bar">
            <el-input
                v-model.trim="searchText"
                class="search-input"
                placeholder="搜索"
                clearable
                @keyup.enter="search"
            >
                <template #prefix>
                    <div class="prefix-container">
                        <!-- 类型标签 -->
                        <div v-if="selectedType" class="type-tag">
                            <img class="tag-icon" src="../assets/images/searchType.png" />
                            <span class="tag-text">{{ selectedType.label }}</span>
                            <el-icon class="tag-close" @click.stop="clearSelectedType"><Close /></el-icon>
                        </div>
                        <!-- 搜索图标 -->
                        <el-icon v-else class="search-icon">
                            <Search />
                        </el-icon>
                    </div>
                </template>
            </el-input>
        </div>

        <!-- Tab 导航 -->
        <div class="tab-nav">
            <div
                v-for="tab in tabs"
                :key="tab.key"
                class="tab-item"
                :class="{ active: activeTab === tab.key }"
                @click="handleTabClick(tab)"
            >
                
                <el-popover 
                    v-if="tab.key === 'date'" 
                    trigger="click"
                    :width="290"
                >
                    <template #reference>
                        <span @click.prevent.stop="getActiveDays">{{ tab.label }}</span>
                    </template>
                    <CalendarPicker 
                        :highlightedDates="activeDates || []"
                        @dateClick="handleDateClick"
                    />
                </el-popover>
                <el-popover 
                    v-else-if="tab.key === 'member'" 
                    trigger="click"
                    :width="200"
                    placement="bottom-end"
                >
                    <template #reference>
                        <span @click.prevent.stop="getGroupUserList">{{ tab.label }}</span>
                    </template>
                    <div class="userList">
                        <div class="user-item" v-for="user in groupUserList" :key="user.userId">
                            <CommonAvatar :url="user.avatar" :name="`user-${user.userId}`" class="avatar" />
                            <div>
                                <authBadge 
                                    :nickname="user.markName || user.nickName || user.userNick"
                                    :user-id="user.userId"
                                    type="user"
                                    :border-radius="4"
                                    custom-padding="1px 2px"
                                    :icon-size="12"
                                    class="chat-item-auth-badge"
                                />
                                <div>ID:{{ user.userName }}</div>
                            </div>
                        </div>
                    </div>
                </el-popover>
                <span v-else>{{ tab.label }}</span>
            </div>
        </div>

        <!-- 搜索结果列表 -->
        <div class="result-list">
            <CustomScrollContainer
                thumbColor="#ccc"
                :scroll-buttons="true"
                @scroll-to-bottom="onScrollToBottom"
            >
                <div v-if="!selectedType" ref="commonList">
                <div
                    v-for="(item, index) in resultList"
                    :key="index"
                    class="result-item"
                >
                    <CommonAvatar :url="item.avatar" :name="`user-${item.senderID}`" class="avatar" />
                    <div class="content">
                        
                        <TextNode v-if="item.msgType === MESSAGE_TYPE.TEXT" :chatItem="item" />
                        <ImageNode v-else-if="item.msgType === MESSAGE_TYPE.IMAGE" :chatItem="item" />
                        <VideoNode v-else-if="item.msgType === MESSAGE_TYPE.VIDEO" :chatItem="item" />
                        <FileNode v-else-if="item.msgType === MESSAGE_TYPE.FILE" :chatItem="item" />
                        <VoiceNode v-else-if="item.msgType === MESSAGE_TYPE.VOICE" :chatItem="item" />
                        <CardNode v-else-if="item.msgType === MESSAGE_TYPE.CARD" :chatItem="item" />
                        <ArticleNode v-else-if="item.msgType === MESSAGE_TYPE.ARTICLE" :chatItem="item" />
                        <ForwardNode v-else-if="item.msgType === MESSAGE_TYPE.FORWARD" :chatItem="item" />
                        <QuoteNode v-else-if="item.msgType === MESSAGE_TYPE.QUOTE" :chatItem="item" />
                        <CallNode v-else-if="item.msgType === MESSAGE_TYPE.VOICECALL" :chatItem="item" />
                        <div v-else class="unsupported-message-type">
                            {{ getI18nPath('noSupportMsgView') }} ({{ item.msgType }})
                        </div>
                                        
                    </div>
                    <div class="right-section">
                        <div class="date">{{ formatDate(item.msgTime) }}</div>
                        <div class="locate-btn" @click="locateToChat(item)">定位到聊天位置</div>
                    </div>
                </div>
            </div>
            
            <div v-else-if="selectedType.key === 'file'">
                <div class="file-item" v-for="(item, index) in files" :key="index">
                    <div class="icon">
                        <img :src="getFileTypeImagesByUrlOrType(item.msgContent.fileURL,item.msgContent.fileType)" alt="">
                    </div>
                    <div class="info">
                        <div class="basic">
                            <div class="name">{{ item.msgContent.fileName }}</div>
                            <div class="size">{{ item.senderID }}</div>
                        </div>
                        <div class="date">
                            <span>{{ formatDate(item.msgTime) }}</span>
                            <span>{{ item.msgContent.fileSize }}</span>
                        </div>
                    </div>

                </div>
            </div>
            <div v-else-if="selectedType.key === 'media'" class="media-container">
                <!-- 日期分组 -->
                <div class="date-group" v-for="(item, index) in medias" :key="index">
                    <div class="date-label">{{ item.month }}</div>
                    <div class="media-grid">
                        <!-- 媒体项 -->
                        <div class="media-item" v-for="(mediaItem, index) in item.items" :key="index">
                            <img v-if="mediaItem.fileUrl" :src="`file://${mediaItem.fileUrl}`" />
                            <img class="emptyImage" v-else :src="mediaItem.msgType === MESSAGE_TYPE.VIDEO ? emptyVideo : emptyImage" />
                            <div class="media-thumbnail" v-if="mediaItem.msgType === MESSAGE_TYPE.VIDEO">
                                <!-- 视频标识 -->
                                <div class="video-info">
                                    <svg class="video-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M17 10.5V7C17 6.44772 16.5523 6 16 6H4C3.44772 6 3 6.44772 3 7V17C3 17.5523 3.44772 18 4 18H16C16.5523 18 17 17.5523 17 17V13.5L21 16.5V7.5L17 10.5Z" fill="currentColor"/>
                                    </svg>
                                    <span class="duration">{{getDuration(mediaItem)}}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div v-else-if="selectedType.key === 'link'">
                <div class="link-item" v-for="(item, index) in links" :key="index">
                    <div class="icon">
                        <img class="default" src="@/assets/collect-link.png" alt="">
                        <img :src="item.msgContent.logo" alt="">
                    </div>
                    <div class="info">
                        <div class="basic">
                            <div class="name">{{ item.msgContent.name }}</div>
                            <div class="size">{{ item.senderID }}</div>
                        </div>
                        <div class="date">
                            <span>{{ formatDate(item.msgTime) }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </CustomScrollContainer>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted,watch } from "vue";
import { dayjs } from "element-plus";
import CustomScrollContainer from "@/components/customScrollContainer.vue";
import { Grid, Close } from "@element-plus/icons-vue";
import CommonAvatar from "@/components/commonAvatarImage.vue";
import CalendarPicker from "@/components/calendarPicker.vue";
import TextNode from "@/components/chatItemDisplay/textNode.vue";
import ImageNode from "@/components/chatItemDisplay/imageNode.vue";
import VideoNode from "@/components/chatItemDisplay/videoNode.vue";
import FileNode from "@/components/chatItemDisplay/fileNode.vue";
import VoiceNode from "@/components/chatItemDisplay/voiceNode.vue";
import CardNode from "@/components/chatItemDisplay/cardNode.vue";
import ArticleNode from "@/components/chatItemDisplay/articleNode.vue";
import ForwardNode from "@/components/chatItemDisplay/forwardNode.vue";
import QuoteNode from "@/components/chatItemDisplay/quoteNode.vue";
import CallNode from "@/components/chatItemDisplay/callNode.vue";
import { MESSAGE_TYPE } from "@/constants";
import useI18nPath from "@/hook/useI18n";
import { nextTick } from "process";
import authBadge from "@/components/authBadge.vue";
import { getFileTypeImagesByUrlOrType } from "@/common/utils/file";

const emptyImage = new URL('@/assets/images/emptyImg.png', import.meta.url).href;
const emptyVideo = new URL('@/assets/images/emptyVideo.png', import.meta.url).href;

const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;

const searchText = ref('');
const activeTab = ref('');
const selectedType = ref(null);
const sessionName = ref('');
const resultCount = ref(0);
const groupUserList = ref(0);
const activeDates = ref([]);
const medias = ref([]);
const files = ref([]);
const links = ref([]);

const tabs = [
    { key: 'file', label: '文件' },
    { key: 'media', label: '图片与视频' },
    { key: 'link', label: '链接' },
    { key: 'date', label: '日期' },
    { key: 'member', label: '群成员' },
];

// 示例数据
const resultList = ref([]);

onMounted(() => {

    ipcRenderer.send("sessionHistory", {
        method: "getSessionInfo",
    });
    ipcRenderer.on("session-info", (e, data) => {
        if (data.sessionName) {
            sessionName.value = data.sessionName;
        }
    });

    ipcRenderer.on("search-result", (e, data) => {
        console.log('common-list',data)
        resultList.value = resultList.value.concat(data);
    });

    ipcRenderer.on("group-user-list", (e, data) => {
        console.log(data)
        groupUserList.value = data;
    })

    ipcRenderer.on("active-days", (e, data) => {
        console.log('active-days',data)
        activeDates.value = data;
    })

    ipcRenderer.on("history-images", async (e, data) => {
        console.log('images',data)
        // 预计算每个媒体项的文件URL
        const processedData = await Promise.all((data || []).map(async (group) => {
            const processedItems = await Promise.all(group.items.map(async (item) => {
                const fileUrl = await getFileUrl(item);
                return { ...item, fileUrl };
            }));
            return { ...group, items: processedItems };
        }));
        medias.value = processedData;
    })

    ipcRenderer.on("history-files", (e, data) => {
        console.log('files',data)
        files.value = data || [];
    })

    ipcRenderer.on("history-links", (e, data) => {
        console.log('links',data)
        links.value = data || [];
    })

    getCommonList();
    // getGroupUserList();
    // getActiveDays();
    // getImages();
    
});

function handleBottom(){
    console.log("bottom")
}

function getCommonList(){
    ipcRenderer.send("sessionHistory", {
        method: "getSearchResult",
        data:{
            msgTime: resultList.value.length>0?resultList.value[resultList.value.length - 1].msgTime : Date.now()
        }
    });
}


function handleTabClick(tab) {
    if (activeTab.value === tab.key) {
        // 再次点击同一个tab，取消选中
        activeTab.value = '';
        selectedType.value = null;
    } else {
        // 选中新的tab
        activeTab.value = tab.key;
        selectedType.value = tab;

        switch(tab.key){
            case "file":
                getFiles();
                break;
            case "link":
                getLinks();
                break;
            default:
                break;
        }
    }
}

function onScrollToBottom() {
    switch(selectedType.value){
        case null:
            getCommonList();
            break;
        case "file":
            getFiles();
            break;
        case "link":
            getLinks();
            break;
        default:
            break;
    }
}

function clearSelectedType() {
    activeTab.value = '';
    selectedType.value = null;
}

function search() {
    if (!searchText.value) return;
    // TODO: 实现搜索逻辑
}

function formatDate(timestamp) {
    return dayjs(timestamp).format("YYYY/MM/DD");
}

function locateToChat(item) {
    console.log(item);
    ipcRenderer.send("notifyMainWindow", {
        method: "changeNowSession",
        focus: true,
        data: {
            thirdID: item.sessionID,
            chartType: item.chatType,
            locateMsgId: item.clientMsgID,
            isFirst: true
        }
    });
}

function handleDateClick(dateInfo) {
    console.log('Selected date:', dateInfo);
    // TODO: 实现日期筛选逻辑
    // dateInfo 包含: { date, year, month, day }
}

function getGroupUserList(){
    ipcRenderer.send("sessionHistory", {
        method: "getGroupUserList",
        data:{
            
        }
    })
}

function getActiveDays(){
    ipcRenderer.send("sessionHistory", {
        method: "getActiveDays",
        data:{
            
        }
    })
}

function getImages(){
    ipcRenderer.send("sessionHistory", {
        method: "getImages",
        data:{
            
        }
    })
}

function getFiles(){
    ipcRenderer.send("sessionHistory", {
        method: "getFiles",
        data:{
            
        }
    })
}

function getLinks(){
    ipcRenderer.send("sessionHistory", {
        method: "getLinks",
        data:{
            
        }
    })
}

async function getFileUrl(data){
    const content = JSON.parse(data.msgContent);
    let filePath = null;
    if(data.msgType === MESSAGE_TYPE.IMAGE){
        filePath = content.localUrl;
    }
    if(data.msgType === MESSAGE_TYPE.VIDEO){
        filePath = content.videoImageLocalUrl;
    }
    if(!filePath) return false;
    try {
        const res = await window.api.checkFileExists(filePath);
        return res.exists ? filePath : false;
    } catch (e) {
        return false;
    }
}

function getDuration(data){
    return '00:00'
    const content = JSON.parse(data.msgContent);
    return content.duration;
}
</script>

<style scoped lang="less">
.session-history-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background-color: #f7f7f7;
    
    .header {
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #e8e8e8;
        -webkit-app-region: drag;
        
        .title {
            font-size: 13px;
            color: #333;
            font-weight: 500;
        }
    }
    
    .search-bar {
        padding: 20px 24px;
        background-color: #f7f7f7;
        
        .search-input {
            width: 100%;
            
            :deep(.el-input__wrapper) {
                background-color: #fff;
                border-radius: 6px;
                box-shadow: none;
                border: 1px solid #e0e0e0;
                height: 30px;
                padding: 5px;
                
                &:hover, &:focus, &.is-focus {
                    box-shadow: none;
                    border-color: #3988FF;
                }
            }
            
            :deep(.el-input__inner) {
                font-size: 14px;
                color: #333;
                
                &::placeholder {
                    color: #999;
                }
            }
            
            .prefix-container {
                display: flex;
                align-items: center;
                
                .search-icon {
                    color: #999;
                }
                
                .type-tag {
                    display: flex;
                    align-items: center;
                    background-color: #f2f2f2;
                    border-radius: 4px;
                    padding: 0px 8px;
                    margin-right: 8px;
                    
                    .tag-icon {
                        font-size: 14px;
                        margin-right: 4px;
                        width: 22px;
                        height: 22px;
                    }
                    
                    .tag-text {
                        color: #000;
                        font-size: 13px;
                        margin-right: 6px;
                    }
                    
                    .tag-close {
                        color: #999;
                        font-size: 12px;
                        cursor: pointer;
                        transition: color 0.2s;
                        
                        &:hover {
                            color: #666;
                        }
                    }
                }
            }
        }
    }
    
    .tab-nav {
        display: flex;
        justify-content: space-around;
        padding: 0 20px 16px;
        background-color: #f7f7f7;
        border-bottom: 1px solid #e8e8e8;
        
        .tab-item {
            font-size: 14px;
            color: #3D8AF5;
            cursor: pointer;
            padding: 6px 12px;
            position: relative;
            transition: color 0.2s;
            
            &:hover {
                color: #3988FF;
            }
            
            &.active {
                color: #3988FF;
                font-weight: 500;
            }
        }
    }
    
    .result-list {
        flex: 1;
        overflow-y: hidden;
        padding: 0;
        background-color: #f7f7f7;
        
        .result-item {
            display: flex;
            padding: 16px 0;
            border-bottom: 1px solid transparent;
            
            &:hover {
                .right-section .locate-btn {
                    visibility: visible;
                }
            }
            
            .avatar {
                width: 40px;
                height: 40px;
                border-radius: 10px;
                flex-shrink: 0;
                margin-right: 12px;
            }
            
            .content {
                flex: 1;
                min-width: 0;
                
                .user-name {
                    font-size: 13px;
                    color: #666;
                    margin-bottom: 6px;
                }
                
                .message {
                    font-size: 14px;
                    color: #333;
                    line-height: 1.6;
                    word-break: break-all;
                    white-space: pre-wrap;
                    
                    :deep(.link-text) {
                        color: #3988FF;
                        text-decoration: none;
                        
                        &:hover {
                            text-decoration: underline;
                        }
                    }
                }
            }
            
            .right-section {
                display: flex;
                flex-direction: column;
                align-items: flex-end;
                margin-left: 16px;
                flex-shrink: 0;
                
                .date {
                    font-size: 12px;
                    color: #999;
                    margin-bottom: 8px;
                }
                
                .locate-btn {
                    font-size: 12px;
                    color: #3988FF;
                    cursor: pointer;
                    visibility: hidden;
                    padding: 4px 8px;
                    border-radius: 4px;
                    transition: background-color 0.2s;
                    
                    &:hover {
                        background-color: rgba(57, 136, 255, 0.1);
                    }
                }
            }
        }
        
        // 媒体容器样式
        .media-container {
            padding-top: 16px;
            
            .date-group {
                margin-bottom: 24px;
                
                .date-label {
                    font-size: 13px;
                    color: #999;
                    margin-bottom: 12px;
                    padding-left: 4px;
                }
                
                .media-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 12px;
                    
                    .media-item {
                        position: relative;
                        aspect-ratio: 1;
                        cursor: pointer;
                        border-radius: 6px;
                        overflow: hidden;
                        background: rgba(0, 0, 0, 0.4);

                        img{
                            width: 100%;
                            height: 100%;
                            object-fit: cover;
                            position: absolute;
                            top: 0;
                            left: 0;
                        }

                        .emptyImage{
                            width: 30px;
                            height: 30px;
                            object-fit: cover;
                            position: absolute;
                            top: 50%;
                            left: 50%;
                            transform: translate(-50%, -50%);
                        }
                        
                        .media-thumbnail {
                            width: 100%;
                            height: 100%;
                            display: flex;
                            align-items: flex-end;
                            padding: 10px;
                            position: relative;
                            box-sizing: border-box;
                            
                            &:hover {
                                opacity: 0.9;
                            }
                            
                            .video-info {
                                display: flex;
                                align-items: center;
                                gap: 6px;
                                color: #ffffff;
                                font-size: 13px;
                                z-index: 1;
                                
                                .video-icon {
                                    width: 18px;
                                    height: 18px;
                                    color: #ffffff;
                                }
                                
                                .duration {
                                    font-weight: 500;
                                    letter-spacing: 0.3px;
                                }
                            }
                        }
                    }
                }
            }
        }

        .file-item{
            display: flex;
            align-items: flex-start;
            gap: 10px;
            cursor: pointer;
            padding: 10px 0;

            .icon{
                width: 32px; height: 32px;
                img{
                    height: 100%;
                }
            }
            .info{
                height: 40px; border-bottom: 1px solid #ccc; flex-grow: 1; display: flex; justify-content: space-between;
                .basic,.date{gap: 4px; display: flex; flex-direction: column; color: #ccc;}
                .basic{
                    .name{ color: #000;}
                }
            }
        }

        .link-item{
            display: flex;
            align-items: flex-start;
            gap: 10px;
            cursor: pointer;
            padding: 10px 0;
            

            .icon{
                width: 32px; height: 32px; position: relative; text-align: center;              
                img{
                    height: 100%; position: relative; z-index: 1;
                }
                .default{
                    position: absolute; top: 0; left: 0; z-index: 0;
                }
                
            }
            .info{
                height: 40px; border-bottom: 1px solid #ccc; flex-grow: 1; display: flex; justify-content: space-between;
                .basic,.date{gap: 4px; display: flex; flex-direction: column; color: #ccc;}
                .basic{
                    .name{ color: #000; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
                }
            }
        }
    }
}

.userList{
    max-height: calc(100vh - 200px); overflow: auto;
    .user-item{
        display: flex;
        align-items: center;
        margin-bottom: 12px;
        gap: 10px;
        cursor: pointer;

        &>img{
            width: 32px; height: 32px; border-radius: 5px;
        }
    }
}

:global(.custom-scroll-container){
    padding: 0 20px;
    box-sizing: border-box;    
}
</style>
