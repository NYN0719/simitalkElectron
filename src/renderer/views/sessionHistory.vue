<template>
    <div class="session-history-container">
        <!-- 头部标题 -->
        <div class="header">
            <div class="title">{{ sessionName.substring(0,10) }}<span v-if="sessionName.length>20">...</span> 的聊天记录 <span v-if="thirdType === 1">({{ groupUserList.length }})</span></div>
        </div>

        <!-- 搜索框 -->
        <div class="search-bar">
            <el-input
                v-model.trim="searchText"
                class="search-input"
                :placeholder="$t('message.main.sessionHistory.searchPlaceholder')"
                clearable
                @input="debounceSearch"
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
                v-for="tab in getTabs()"
                :key="tab.key"
                class="tab-item"
                :class="{ active: activeTab === tab.key }"
                @click="handleTabClick(tab)"
            >
                
                <el-popover 
                    v-if="tab.key === 'date'" 
                    ref="calendarPopoverRef"
                    trigger="click"
                    :placement="thirdType !== 1 ? 'bottom-start' : 'bottom'"
                    :width="240"
                    :visible="calendarVisible"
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
                    :width="250"
                    placement="bottom-end"
                    :visible="memberPopoverVisible"
                    @update:visible="memberPopoverVisible = $event"
                >
                    <template #reference>
                        <span @click.prevent.stop="calendarVisible=false">{{ tab.label }}</span>
                    </template>
                    <div class="userList">
                        <div class="member-search-input-container">
                            <el-input
                            v-model.trim="memberSearchText"
                            class="member-search-input"
                            :placeholder="$t('message.main.sessionHistory.memberSearchPlaceholder')"
                            clearable
                            size="small"
                        >
                            <template #prefix>
                                <el-icon class="search-icon"><Search /></el-icon>
                            </template>
                        </el-input>
                        </div>
                        <!-- 吸顶分组标题 -->
                        <div v-if="currentStickyGroup" class="sticky-group-header">
                            {{ currentStickyGroup }}
                        </div>
                        <RecycleScroller
                            ref="userListScrollerRef"
                            class="virtual-user-list"
                            :items="flattenedUserList"
                            :item-size="50"
                            key-field="id"
                            :buffer="200"
                            v-slot="{ item }"
                            @scroll="onUserListScroll"
                        >
                            <div v-if="item.type === 'group'" class="groupType">
                                {{ item.groupType }}
                            </div>
                            <div v-else class="user-item" @click="getUserData(item)">
                                <CommonAvatar :url="item.userHeadUrl" :name="`user-${item.userId}`" class="avatar" />
                                <div>
                                <div class="userNick" v-if="memberPopoverVisible">
                                        <span v-if="memberSearchText" v-html="highlightText(item.userMarkName || item.markName || item.nickName || item.userNick)"></span>
                                        <authBadge 
                                            v-else
                                            :nickname="item.userMarkName || item.markName || item.nickName || item.userNick"
                                            :user-id="item.userId"
                                            type="user"
                                            :border-radius="4"
                                            custom-padding="1px 2px"
                                            :icon-size="12"
                                            class="chat-item-auth-badge"
                                        />
                                    </div>
                                    <div>ID:<span v-if="memberSearchText" v-html="highlightText(item.userName)"></span><template v-else>{{ item.userName }}</template></div>
                                </div>
                            </div>
                        </RecycleScroller>
                    </div>
                </el-popover>
                <span v-else>{{ tab.label }}</span>
            </div>
        </div>

        <!-- 搜索结果列表 -->
        <div class="result-list">
            <CustomScrollContainer
                thumbColor="#a9a9a9"
                ref="customScrollContainerRef"
                :scroll-buttons="true"
                @scroll-to-bottom="onScrollToBottom"
                @scroll-to-top="onScrollToTop"
            >
            <div id="historyList">
            <div v-if="!selectedType" ref="commonList">
                <HistoryList v-if="resultList.length > 0" :data="resultList" />
                <div v-else-if="isLoading" class="loading-container">
                    <el-icon class="loading-icon"><Loading /></el-icon>
                    <span class="loading-text">{{ $t('message.main.sessionHistory.loading') || '加载中...' }}</span>
                </div>
                <el-empty v-else :description="$t('message.main.sessionHistory.noData')" />
            </div>
            
            <div v-else-if="selectedType.key === 'file'">
                <template v-if="files.length > 0">
                    <div class="file-item" v-for="(item, index) in files" :key="index" @click="handleFileClick(item)" @contextmenu.prevent="showContextMenu($event, item)" :id="item.clientMsgID">
                        <div class="icon">
                            <!-- 下载进度环：当 fileState 为 0（下载中）或 2（暂停）时显示 -->
                            <div v-if="getFileState(item) === 0 || getFileState(item) === 2" class="progress-ring">
                                <svg class="progress-svg" viewBox="0 0 36 36">
                                    <circle class="progress-bg" cx="18" cy="18" r="15.9" fill="none" stroke="#e6e6e6" stroke-width="3"/>
                                    <circle class="progress-bar" cx="18" cy="18" r="15.9" fill="none" :stroke="getFileState(item) === 2 ? '#999' : '#3988FF'" stroke-width="3"
                                        :stroke-dasharray="`${getFileProgress(item)}, 100`"
                                        stroke-linecap="round"/>
                                </svg>
                                <span class="progress-text">{{ getFileProgress(item) }}%</span>
                                <!-- 暂停/继续按钮 -->
                                <div class="download-control" @click.stop="toggleFileDownload(item)">
                                    <!-- 继续下载按钮：进度为0 或 状态为暂停(2)且不在loading -->
                                    <img
                                        src="@/assets/images/upload.png"
                                        v-if="(getFileState(item) === 0 && getFileProgress(item) === 0) || (getFileState(item) === 2 && !fileDownloadLoading[item.clientMsgID])"
                                        alt=""
                                        class="control-icon rotated"
                                    />
                                    <!-- 暂停按钮：状态为下载中(0) 且 进度>0 且 不在loading -->
                                    <img
                                        src="@/assets/images/pause.png"
                                        v-else-if="getFileState(item) === 0 && getFileProgress(item) > 0 && !fileDownloadLoading[item.clientMsgID]"
                                        alt=""
                                        class="control-icon"
                                    />
                                    <!-- Loading状态 -->
                                    <el-icon v-if="fileDownloadLoading[item.clientMsgID] && getFileProgress(item) > 0" class="control-icon loading-icon"><Loading /></el-icon>
                                </div>
                            </div>
                            <img v-else :src="getFileTypeImagesByUrlOrType(item.msgContent.fileURL,item.msgContent.fileType)" alt="">
                        </div>
                        <div class="info">
                            <div class="basic">
                                <div class="name">{{ item.msgContent.fileName }}</div>
                                <div class="userName">{{ getUserName(item.senderID) }}</div>
                            </div>
                            <div class="date">
                                <span class="time">{{ formatDate(item.msgTime) }}</span>
                                <span class="fileSize">{{ item.msgContent.fileSize }}</span>
                            </div>
                        </div>
                    </div>
                </template>
                <div v-else-if="isLoading" class="loading-container">
                    <el-icon class="loading-icon"><Loading /></el-icon>
                    <span class="loading-text">{{ $t('message.main.sessionHistory.loading') || '加载中...' }}</span>
                </div>
                <el-empty v-else :description="$t('message.main.sessionHistory.noFile')" />
            </div>
            <div v-else-if="selectedType.key === 'media'" class="media-container">
                <template v-if="medias.length > 0">
                    <!-- 日期分组 -->
                    <div class="date-group" v-for="(item, index) in medias" :key="index">
                        <div class="date-label">{{ item.month }}</div>
                        <div class="media-grid">
                            <!-- 媒体项 -->
                            <div class="media-item" v-for="(mediaItem, index) in item.items" :key="index" @click="showMedia(mediaItem)" @contextmenu.prevent="showContextMenu($event, mediaItem)" :id="mediaItem.clientMsgID">
                                <img v-if="mediaItem.fileUrl" :src="`file://${mediaItem.fileUrl}`" />
                                <img class="emptyImage" v-else :src="mediaItem.msgType === MESSAGE_TYPE.VIDEO ? emptyVideo : emptyImage" />
                                <!-- 下载进度显示 -->
                                <div class="media-loading" v-if="mediaDownloading[mediaItem.clientMsgID] || (videoDownloadProgress[mediaItem.clientMsgID] !== undefined && videoDownloadProgress[mediaItem.clientMsgID] < 100)">
                                    <div v-if="getVideoState(mediaItem) === 0 || getVideoState(mediaItem) === 2" class="video-progress">
                                        <svg class="progress-svg" viewBox="0 0 36 36">
                                            <circle class="progress-bg" cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3"/>
                                            <circle class="progress-bar" cx="18" cy="18" r="15.9" fill="none" :stroke="getVideoState(mediaItem) === 2 ? '#999' : '#fff'" stroke-width="3"
                                                :stroke-dasharray="`${videoDownloadProgress[mediaItem.clientMsgID]}, 100`"
                                                stroke-linecap="round"/>
                                        </svg>
                                        <span class="progress-text" v-if="getVideoState(mediaItem) === 0">{{ videoDownloadProgress[mediaItem.clientMsgID] }}%</span>
                                        <!-- 暂停/继续按钮 -->
                                        <div class="download-control" :class="{ 'control-hidden': getVideoState(mediaItem) === 0 }" @click.stop="toggleVideoDownload(mediaItem)">
                                            
                                            <img
                                                src="@/assets/images/upload.png"
                                                v-if="(getVideoState(mediaItem) === 0 && getVideoProgress(mediaItem) === 0) || (getVideoState(mediaItem) === 2 && !videoDownloadLoading[mediaItem.clientMsgID])"
                                                alt=""
                                                class="control-icon rotated"
                                            />
                                            
                                            <img
                                                src="@/assets/images/pause.png"
                                                v-else-if="getVideoState(mediaItem) === 0 && getVideoProgress(mediaItem) > 0 && !videoDownloadLoading[mediaItem.clientMsgID]"
                                                alt=""
                                                class="control-icon"
                                            />
                                            
                                            <el-icon v-if="videoDownloadLoading[mediaItem.clientMsgID] && getVideoProgress(mediaItem) > 0" class="control-icon loading-icon"><Loading /></el-icon>
                                        </div>
                                    </div>
                                    <el-icon v-else class="loading-spin"><Loading /></el-icon>
                                </div>
                                <div class="media-thumbnail" v-if="mediaItem.msgType === MESSAGE_TYPE.VIDEO">
                                    <!-- 视频播放按钮 -->
                                    <div class="playClass-container">
                                        <div class="playClass"></div>
                                    </div>
                                    <!-- 视频标识 -->
                                    <!-- <div class="video-info">
                                        <svg class="video-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M17 10.5V7C17 6.44772 16.5523 6 16 6H4C3.44772 6 3 6.44772 3 7V17C3 17.5523 3.44772 18 4 18H16C16.5523 18 17 17.5523 17 17V13.5L21 16.5V7.5L17 10.5Z" fill="currentColor"/>
                                        </svg>
                                        <span class="duration">{{getDuration(mediaItem)}}</span>
                                    </div> -->
                                </div>
                            </div>
                        </div>
                    </div>
                </template>
                <div v-else-if="isLoading" class="loading-container">
                    <el-icon class="loading-icon"><Loading /></el-icon>
                    <span class="loading-text">{{ $t('message.main.sessionHistory.loading') || '加载中...' }}</span>
                </div>
                <el-empty v-else :description="$t('message.main.sessionHistory.noMediaAndVideo')" />
            </div>

            <div v-else-if="selectedType.key === 'link'">
                <template v-if="links.length > 0">
                    <div class="link-item" v-for="(item, index) in links" :key="index" @click="openLink(item.msgContent.content)" @contextmenu.prevent="showContextMenu($event, item)" :id="item.clientMsgID">
                        <div class="icon">
                            <img class="default" src="@/assets/collect-link.png" alt="">
                            <img :src="item.msgContent.logo" alt="">
                        </div>
                        <div class="info">
                            <div class="basic">
                                <div class="name">{{ item.msgContent.name }}</div>
                                <div class="user">{{ getUserName(item.senderID) }}</div>
                            </div>
                            <div class="date">
                                <span>{{ formatDate(item.msgTime) }}</span>
                            </div>
                        </div>
                    </div>
                </template>
                <div v-else-if="isLoading" class="loading-container">
                    <el-icon class="loading-icon"><Loading /></el-icon>
                    <span class="loading-text">{{ $t('message.main.sessionHistory.loading') || '加载中...' }}</span>
                </div>
                <el-empty v-else :description="$t('message.main.sessionHistory.noLink')" />
            </div>
            <div v-else-if="selectedType.key === 'date'" class="dateListContain">
                <div class="dateDisplay" v-if="selectedType.key === 'date'">日期: {{ displayDate }}</div>
                <HistoryList v-if="dateList.length > 0" :data="dateList" />
                <div v-else-if="isLoading" class="loading-container">
                    <el-icon class="loading-icon"><Loading /></el-icon>
                    <span class="loading-text">{{ $t('message.main.sessionHistory.loading') || '加载中...' }}</span>
                </div>
                <el-empty v-else :description="$t('message.main.sessionHistory.noData')" />
            </div>
            <div v-else-if="selectedType.key === 'member'">
                <HistoryList v-if="userData.length > 0" :data="userData" />
                <div v-else-if="isLoading" class="loading-container">
                    <el-icon class="loading-icon"><Loading /></el-icon>
                    <span class="loading-text">{{ $t('message.main.sessionHistory.loading') || '加载中...' }}</span>
                </div>
                <el-empty v-else :description="$t('message.main.sessionHistory.noData')" />
            </div>
            </div>
        </CustomScrollContainer>
        </div>
        
        <!-- 右键菜单 -->
        <div 
            v-if="contextMenuVisible" 
            class="context-menu"
            :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
        >
            <div class="context-menu-item" @click="handleLocateToChat">
                {{ $t('message.main.sessionHistory.locateToChat') }}
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, computed, nextTick, reactive } from "vue";
import { dayjs } from "element-plus";
import CustomScrollContainer from "@/components/customScrollContainer.vue";
import { Grid, Close, Loading, CaretRight, VideoPause } from "@element-plus/icons-vue";
import CommonAvatar from "@/components/commonAvatarImage.vue";
import { updateFileToChatOrGroup } from "@/common/utils/ipcRender/ipcRenderChat";
import CalendarPicker from "@/components/calendarPicker.vue";
import { MESSAGE_TYPE,PREVIEW_SOURCE } from "@/constants";
import useI18nPath from "@/hook/useI18n";
import authBadge from "@/components/authBadge.vue";
import { getFileTypeImagesByUrlOrType } from "@/common/utils/file";
import { getUserInfo } from "@/store";
import HistoryList from "../components/chatItemDisplay/historyList.vue";
import { searchAndHighlight, debounce } from "@/common/utils";
import { RecycleScroller } from "vue-virtual-scroller";
import { ElMessage } from "element-plus";

const emptyImage = new URL('@/assets/images/emptyImg.png', import.meta.url).href;
const emptyVideo = new URL('@/assets/images/emptyVideo.png', import.meta.url).href;

const { getI18nPath, $t } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;

const customScrollContainerRef = ref(null);
const userInfo = ref({});
const searchText = ref('');
const activeTab = ref('');
const selectedType = ref(null);
const sessionName = ref('');
const resultCount = ref(0);
const groupUserList = ref([]);
const activeDates = ref([]);
const medias = ref([]);
const files = ref([]);
const links = ref([]);
const dateList = ref([]);
const calendarVisible = ref(false);
const calendarPopoverRef = ref(null);
const memberPopoverVisible = ref(false);
const displayDate = ref('');
const userData = ref([]);
const fileDownloadProgress = reactive({});
const fileDownloadStatus = reactive({}); // 'downloading' | 'paused' | undefined
const fileDownloadLoading = reactive({}); // 加载状态
const videoDownloadProgress = reactive({});
const videoDownloadStatus = reactive({});
const videoDownloadLoading = reactive({});
const mediaDownloading = reactive({});
const thirdType = ref(null);
const selectedDate = ref(null);
const memberSearchText = ref('');
const contextMenuVisible = ref(false);
const contextMenuPosition = reactive({ x: 0, y: 0 });
const contextMenuItem = ref(null);
const currentStickyGroup = ref('');
const userListScrollerRef = ref(null);
let currentVisibleNode = null
const isLoading = ref(false);
let loadingStartTime = 0;

const tabs = [
    { key: 'file', label: $t('message.main.sessionHistory.tabFile') },
    { key: 'media', label: $t('message.main.sessionHistory.tabMedia') },
    { key: 'link', label: $t('message.main.sessionHistory.tabLink') },
    { key: 'date', label: $t('message.main.sessionHistory.tabDate') },
    { key: 'member', label: $t('message.main.sessionHistory.tabMember') },
];

function getTabs(){
    if(thirdType.value === 1){
        return tabs;
    }else{
        return tabs.filter(tab => tab.key !== 'member');
    }
}

// 示例数据
const resultList = ref([]);

const timeoutIds = new Set();
function scheduleTimeout(fn, delay) {
    const id = window.setTimeout(() => {
        timeoutIds.delete(id);
        fn();
    }, delay);
    timeoutIds.add(id);
    return id;
}

function clearAllTimeouts() {
    timeoutIds.forEach((id) => window.clearTimeout(id));
    timeoutIds.clear();
}

const onSessionInfo = (_e, data) => {
    if (data?.sessionName) {
        sessionName.value = data.sessionName;
        thirdType.value = data.thirdType;
    }
};

const onSearchResult = (_e, data) => {
    (data || []).forEach(item => {
        item.showName = getUserName(item.senderID);
        item.userHeadUrl = getUserHeadUrl(item.senderID);
    });
    resultList.value = resultList.value.concat(data || []);
    stopLoading();
};

const onGroupUserList = (_e, data) => {
    groupUserList.value = data;
};

const onActiveDays = (_e, data) => {
    activeDates.value = data;
};

const onHistoryImages = async (_e, data) => {
    const processedData = await Promise.all((data || []).map(async (group) => {
        const processedItems = await Promise.all(group.items.map(async (item) => {
            const fileUrl = await getFileUrl(item);
            return { ...item, fileUrl };
        }));
        return { ...group, items: processedItems };
    }));
    medias.value = processedData;
    stopLoading();
};

const onHistoryFiles = (_e, data) => {
    files.value = data || [];
    stopLoading();
};

const onHistoryLinks = (_e, data) => {
    links.value = data || [];
    stopLoading();
};

const onHistoryDay = (_e, data) => {
    const scrollContainer = customScrollContainerRef.value?.getScrollContainer();
    const oldScrollHeight = scrollContainer?.scrollHeight || 0;
    const oldScrollTop = scrollContainer?.scrollTop || 0;

    let isScrollToTop = dateList.value.length === 0;
    (data?.rows || []).forEach(item => {
        item.showName = getUserName(item.senderID);
        item.userHeadUrl = getUserHeadUrl(item.senderID);
    });
    if (data?.type === "before") {
        dateList.value = [...(data.rows || []), ...dateList.value] || [];
    } else {
        dateList.value = [...dateList.value, ...(data?.rows || [])] || [];
    }

    if (isScrollToTop && dateList.value.length < 10) {
        const day = dayjs(selectedDate.value).format('YYYY-MM-DD');
        const index = activeDates.value.findIndex(item => item === day);
        if (index !== -1 && index < activeDates.value.length - 1) {
            const nextDay = activeDates.value[index + 1];
            getDateList({
                start: dayjs(nextDay).startOf('day').valueOf(),
                end: dayjs(nextDay).endOf('day').valueOf(),
                type: 'after'
            });
        }
    }

    nextTick(() => {
        addDateObserver();
        if (data?.type === "before" && !isScrollToTop && scrollContainer) {
            const newScrollHeight = scrollContainer.scrollHeight;
            const newScrollTop = newScrollHeight - oldScrollHeight + oldScrollTop;
            customScrollContainerRef.value?.scrollTo(newScrollTop, 'auto');
        } else if (isScrollToTop) {
            customScrollContainerRef.value?.scrollTo(100);
        }
    });
    stopLoading();
};

const onHistoryUser = (_e, data) => {
    (data || []).forEach(item => {
        item.showName = getUserName(item.senderID);
        item.userHeadUrl = getUserHeadUrl(item.senderID);
    });
    userData.value = data || [];
    stopLoading();
};

const onCommonDownloadProgress = (_e, data) => {
    if (data?.isVideo) {
        videoDownloadProgress[data.downloadId] = data.progress;
    } else {
        fileDownloadProgress[data.downloadId] = data.progress;
    }
};

const onCommonDownloadComplete = async (_e, data) => {
    if (!data?.downloadId) return;

    if (data.isVideo) {
        videoDownloadProgress[data.downloadId] = 100;
        scheduleTimeout(async () => {
            delete videoDownloadProgress[data.downloadId];
            delete videoDownloadStatus[data.downloadId];
            if (data.localPath) {
                for (const group of medias.value) {
                    const mediaItem = group.items.find(item => item.clientMsgID === data.downloadId);
                    if (mediaItem) {
                        mediaItem.msgContent.localUrl = data.localPath;
                        window.electron.ipcRenderer.send('open-media-preview', {
                            clientMsgID: mediaItem.clientMsgID,
                            url: data.localPath,
                            type: 'video',
                            nowSession: {
                                thirdID: mediaItem.sessionID,
                                thirdType: mediaItem.chatType,
                            },
                            source: PREVIEW_SOURCE.CHAT,
                        });
                        mediaItem.msgContent.fileState = 1;
                        updateFileToChatOrGroup({
                            thirdID: mediaItem.sessionID,
                            thirdType: mediaItem.chatType,
                            clientMsgID: mediaItem.clientMsgID,
                            msgContent: JSON.stringify(mediaItem.msgContent),
                        });
                        break;
                    }
                }
            }
        }, 500);
    } else {
        fileDownloadProgress[data.downloadId] = 100;
        scheduleTimeout(async () => {
            delete fileDownloadProgress[data.downloadId];
            delete fileDownloadStatus[data.downloadId];
            const mediaItem = files.value.find(item => item.clientMsgID === data.downloadId);
            if (mediaItem) {
                mediaItem.fileUrl = data.localPath;
                mediaItem.msgContent.localUrl = data.localPath;
                mediaItem.msgContent.downloadStatus = 1;
                mediaItem.msgContent.fileState = 1;

                updateFileToChatOrGroup({
                    thirdID: mediaItem.sessionID,
                    thirdType: mediaItem.chatType,
                    clientMsgID: mediaItem.clientMsgID,
                    msgContent: JSON.stringify(mediaItem.msgContent),
                });
            }

            if (data.localPath) {
                try {
                    const result = await window.electron.ipcRenderer.invoke('open-file', data.localPath);
                    if (!result.success) {
                        console.error('打开文件失败:', result.error);
                    }
                } catch (e) {
                    console.error('打开文件失败:', e);
                }
            }
        }, 500);
    }
};

const onCommonDownloadError = (_e, data) => {
    if (data?.isVideo) {
        delete videoDownloadProgress[data.downloadId];
        delete videoDownloadStatus[data.downloadId];
        console.error('视频下载失败:', data.error);
    } else {
        delete fileDownloadProgress[data.downloadId];
        delete fileDownloadStatus[data.downloadId];
        console.error('文件下载失败:', data.error);
    }
};

const onCommonDownloadPaused = (_e, data) => {
    if (!data?.isVideo) {
        fileDownloadStatus[data.downloadId] = 'paused';
    } else {
        videoDownloadStatus[data.downloadId] = 'paused';
    }
};

const onCommonDownloadResumed = (_e, data) => {
    if (!data?.isVideo) {
        fileDownloadStatus[data.downloadId] = 'downloading';
    } else {
        videoDownloadStatus[data.downloadId] = 'downloading';
    }
};

// 点击页面其它部分时关闭日历弹窗
function handleClickOutside(event) {
    // 隐藏右键菜单
    if (contextMenuVisible.value) {
        const contextMenu = document.querySelector('.context-menu');
        if (contextMenu && !contextMenu.contains(event.target)) {
            contextMenuVisible.value = false;
            contextMenuItem.value = null;
        }
    }
    
    if (!calendarVisible.value) return;
    
    // 检查点击是否在日历弹窗内
    const popoverEl = calendarPopoverRef.value?.$el || calendarPopoverRef.value;
    const popoverContent = document.querySelector('.el-popover');
    
    if (popoverEl && popoverEl.contains && popoverEl.contains(event.target)) {
        return;
    }
    if (popoverContent && popoverContent.contains(event.target)) {
        return;
    }
    
    calendarVisible.value = false;
}

onMounted(async () => {
    document.addEventListener('click', handleClickOutside);
    userInfo.value = await getUserInfo();

    ipcRenderer.send("sessionHistory", {
        method: "getSessionInfo",
    });
    ipcRenderer.on("session-info", onSessionInfo);
    ipcRenderer.on("search-result", onSearchResult);
    ipcRenderer.on("group-user-list", onGroupUserList);
    ipcRenderer.on("active-days", onActiveDays);
    ipcRenderer.on("history-images", onHistoryImages);
    ipcRenderer.on("history-files", onHistoryFiles);
    ipcRenderer.on("history-links", onHistoryLinks);
    ipcRenderer.on("history-day", onHistoryDay);
    ipcRenderer.on("history-user", onHistoryUser);

    getGroupUserList();
    getCommonList();
    // getActiveDays();
    // getImages();
    
    // 监听下载进度
    ipcRenderer.on("common-download-progress", onCommonDownloadProgress);
    ipcRenderer.on("common-download-complete", onCommonDownloadComplete);
    ipcRenderer.on("common-download-error", onCommonDownloadError);
    ipcRenderer.on("common-download-paused", onCommonDownloadPaused);
    ipcRenderer.on("common-download-resumed", onCommonDownloadResumed);
});

onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside);

    ipcRenderer.removeListener("session-info", onSessionInfo);
    ipcRenderer.removeListener("search-result", onSearchResult);
    ipcRenderer.removeListener("group-user-list", onGroupUserList);
    ipcRenderer.removeListener("active-days", onActiveDays);
    ipcRenderer.removeListener("history-images", onHistoryImages);
    ipcRenderer.removeListener("history-files", onHistoryFiles);
    ipcRenderer.removeListener("history-links", onHistoryLinks);
    ipcRenderer.removeListener("history-day", onHistoryDay);
    ipcRenderer.removeListener("history-user", onHistoryUser);
    ipcRenderer.removeListener("common-download-progress", onCommonDownloadProgress);
    ipcRenderer.removeListener("common-download-complete", onCommonDownloadComplete);
    ipcRenderer.removeListener("common-download-error", onCommonDownloadError);
    ipcRenderer.removeListener("common-download-paused", onCommonDownloadPaused);
    ipcRenderer.removeListener("common-download-resumed", onCommonDownloadResumed);

    observer.disconnect();
    clearAllTimeouts();
});

watch([resultList,files,medias,links,userData,dateList], (newVal, oldVal) => {
    if(newVal.length && searchText.value){
        nextTick(() => {
            scheduleTimeout(() => {
                searchAndHighlight(searchText.value,document.getElementById("historyList"),(node)=>{
                    return node.classList.contains("userNick") || node.classList.contains("date") || node.classList.contains("msgTime") || node.classList.contains("dateDisplay")? NodeFilter.FILTER_REJECT: NodeFilter.FILTER_ACCEPT
                });
            }, 200);
            
        })
    }
})

const groupedUserList = computed(() => {
    if (!Array.isArray(groupUserList.value)) return [];
    const grouped = groupUserList.value.reduce((groups, user) => {
        let key;
        if (user.isGroupMaster) {
            key = $t('message.main.sessionHistory.groupOwner');
        } else if (user.isDeputyGroupMaster) {
            key = $t('message.main.sessionHistory.groupAdmin');
        } else {
            key = user.groupType || $t('message.main.sessionHistory.ungrouped');
        }
        if (!groups[key]) {
            groups[key] = [];
        }
        groups[key].push(user);
        return groups;
    }, {});
    
    // 定义排序优先级：群主 > 管理员 > 其他
    const priorityOrder = [$t('message.main.sessionHistory.groupOwner'), $t('message.main.sessionHistory.groupAdmin')];
    const data = Object.keys(grouped)
        .sort((a, b) => {
            const aIndex = priorityOrder.indexOf(a);
            const bIndex = priorityOrder.indexOf(b);
            if (aIndex !== -1 && bIndex !== -1) {
                return aIndex - bIndex;
            }
            if (aIndex !== -1) return -1;
            if (bIndex !== -1) return 1;
            if(a === "#") return 1;
            if(b === "#") return -1;
            return a.localeCompare(b);
        })
        .map(key => ({
            groupType: key,
            groups: grouped[key]
        }));
    return data;
});

const filteredGroupedUserList = computed(() => {
    const searchKeyword = memberSearchText.value.toLowerCase();
    if (!searchKeyword) {
        return groupedUserList.value;
    }
    
    return groupedUserList.value
        .map(group => ({
            groupType: group.groupType,
            groups: group.groups.filter(user => {
                const nickName = (user.nickName || '').toLowerCase();
                const markName = (user.markName || '').toLowerCase();
                const userNick = (user.userNick || '').toLowerCase();
                const userName = (user.userName || '').toLowerCase();
                const userMarkName = (user.userMarkName || '').toLowerCase();
                return userMarkName.includes(searchKeyword) ||
                       nickName.includes(searchKeyword) ||
                       markName.includes(searchKeyword) ||
                       userNick.includes(searchKeyword) ||
                       userName.includes(searchKeyword) 
            })
        }))
        .filter(group => group.groups.length > 0);
});

// 将分组用户列表扁平化，用于虚拟滚动
const flattenedUserList = computed(() => {
    const result = [];
    filteredGroupedUserList.value.forEach((group, groupIndex) => {
        // 添加分组标题
        result.push({
            id: `group-${groupIndex}-${group.groupType}`,
            type: 'group',
            groupType: group.groupType,
            size: 35
        });
        // 添加该分组下的用户
        group.groups.forEach(user => {
            result.push({
                ...user,
                id: `user-${user.userId}`,
                type: 'user',
                size: 50
            });
        });
    });
    return result;
});

function highlightText(text) {
    if (!text || !memberSearchText.value) return text || '';
    const keyword = memberSearchText.value;
    const regex = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<span class="highlight">$1</span>');
}


// 处理用户列表滚动，更新吸顶分组标题
function onUserListScroll(e) {
    const scrollTop = e.target.scrollTop;
    const itemSize = 50; // 与 RecycleScroller 的 item-size 保持一致
    
    // 计算当前滚动到的项目索引
    const currentIndex = Math.floor(scrollTop / itemSize);
    
    // 在 flattenedUserList 中向上查找最近的 group 类型项
    let currentGroup = '';
    for (let i = currentIndex; i >= 0; i--) {
        const item = flattenedUserList.value[i];
        if (item && item.type === 'group') {
            currentGroup = item.groupType;
            break;
        }
    }
    
    // 只有当滚动超过第一个分组标题时才显示吸顶
    if (scrollTop > 0) {
        currentStickyGroup.value = currentGroup;
    } else {
        currentStickyGroup.value = '';
    }
}


const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)
    if (visible[0] && visible[0].target !== currentVisibleNode) {
        currentVisibleNode = visible[0].target
        const time = visible[0].target.id;
        if(time){
            displayDate.value = dayjs(Number(time)).format("YYYY年MM月DD日");
        }
    }
}, {
    root: document.querySelector('.result-list'),
    threshold: 0.5
})

function addDateObserver(){
    observer.disconnect();
    const items = document.querySelectorAll('.date')
    items.forEach(item => observer.observe(item))

}

function handleBottom(){
    console.log("bottom")
}

// 开启loading
function startLoading() {
    isLoading.value = true;
    loadingStartTime = Date.now();
}

// 关闭loading（确保最少显示1秒）
function stopLoading() {
    const elapsed = Date.now() - loadingStartTime;
    const minDuration = 1000; // 最少1秒
    const remaining = minDuration - elapsed;
    
    if (remaining > 0) {
        scheduleTimeout(() => {
            isLoading.value = false;
        }, remaining);
    } else {
        isLoading.value = false;
    }
}

function getCommonList(){
    startLoading();
    ipcRenderer.send("sessionHistory", {
        method: "getSearchResult",
        data:{
            msgTime: resultList.value.length>0?resultList.value[resultList.value.length - 1].msgTime : Date.now(),
            keyword: searchText.value || ''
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
            case "media":
                getImages();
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
    switch(selectedType.value?selectedType.value.key:null){
        case null:
            getCommonList();
            break;
        case "file":
            getFiles();
            break;
        case "link":
            getLinks();
            break;
        case "date":

            const last = dateList.value[dateList.value.length - 1];
            const day = dayjs(last.msgTime).format('YYYY-MM-DD');
            const index = activeDates.value.findIndex(item => item === day);
            if(index === activeDates.value.length-1){
                return;
            }
            const nextDay = activeDates.value[index+1];
            getDateList({
                start: dayjs(nextDay).startOf('day').valueOf(),
                end: dayjs(nextDay).endOf('day').valueOf(),
                type: 'after'
            });
            break;
        default:
            break;
    }
}

function onScrollToTop(){
    switch(selectedType.value.key){
        case "date":
            const first = dateList.value[0];
            const day = dayjs(first.msgTime).format('YYYY-MM-DD');
            const index = activeDates.value.findIndex(item => item === day);
            console.log("index",index,day,activeDates.value)
            if(index === 0){
                return;
            }
            const beforeDay = activeDates.value[index-1];
            getDateList({
                start: dayjs(beforeDay).startOf('day').valueOf(),
                end: dayjs(beforeDay).endOf('day').valueOf(),
                type: 'before'
            });
            break;
        default:
            break;
    }
}

function clearSelectedType() {
    activeTab.value = '';
    selectedType.value = null;
    getCommonList();
}

const debounceSearch = debounce(search, 500);

function search() {
    // 清空现有结果
    resultList.value = [];
    files.value = [];
    medias.value = [];
    links.value = [];
    dateList.value = [];
    userData.value = [];
    
    // 根据当前选中的类型重新查询
    if (!selectedType.value) {
        getCommonList();
    } else {
        switch(selectedType.value.key){
            case "file":
                getFiles();
                break;
            case "media":
                getImages();
                break;
            case "link":
                getLinks();
                break;
            case "date":
                if(selectedDate.value){
                    handleDateClick(selectedDate.value);
                }
                break;
            case "member":
                if(selectedUserId.value){
                    getUserData({userId: selectedUserId.value});
                }
                break;
            default:
                getCommonList();
                break;
        }
    }
    
}

function formatDate(timestamp) {
    return dayjs(timestamp).format("YYYY/MM/DD");
}

function locateToChat(item) {
    ipcRenderer.send("notifyTargetWindow", {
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

function showContextMenu(event, item) {
    // 日期列表不需要右键菜单，直接返回
    if (selectedType.value?.key === 'date') return;

    contextMenuItem.value = item;
    // 避免菜单超出左侧或右侧边界
    const menuWidth = 180;
    const maxX = Math.max(0, window.innerWidth - menuWidth);
    contextMenuPosition.x = Math.min(Math.max(event.clientX, 0), maxX);
    contextMenuPosition.y = event.clientY;
    contextMenuVisible.value = true;
}

function handleLocateToChat() {
    if (contextMenuItem.value) {
        locateToChat(contextMenuItem.value);
    }
    contextMenuVisible.value = false;
    contextMenuItem.value = null;
}

function hideContextMenu() {
    contextMenuVisible.value = false;
    contextMenuItem.value = null;
}

function handleDateClick(dateInfo) {
    console.log('Selected date:', dateInfo);
    memberPopoverVisible.value = false;
    selectedDate.value = dateInfo;
    displayDate.value = dateInfo.date;
    calendarVisible.value = false;
    selectedType.value = tabs.find(item=> item.key === 'date');
    dateList.value = [];
    getDateList({
        start: dayjs(dateInfo.date).startOf('day').valueOf(),
        end: dayjs(dateInfo.date).endOf('day').valueOf(),
        type: 'after'
    })
}

function getDateList({start,end,type}){
    startLoading();
    ipcRenderer.send("sessionHistory", {
        method: "getDateList",
        data:{
            start,
            end,
            type,
            keyword: searchText.value || ''
        }
    })
}

function getGroupUserList(){
    ipcRenderer.send("sessionHistory", {
        method: "getGroupUserList",
        data:{
            
        }
    })
}

function getActiveDays(){
    if(calendarVisible.value){
        calendarVisible.value = false;
        return;
    }
    calendarVisible.value = true;
    ipcRenderer.send("sessionHistory", {
        method: "getActiveDays",
        data:{
            
        }
    })
}

function getImages(){
    startLoading();
    ipcRenderer.send("sessionHistory", {
        method: "getImages",
        data:{
            keyword: searchText.value || ''
        }
    })
}

function getFiles(){
    startLoading();
    ipcRenderer.send("sessionHistory", {
        method: "getFiles",
        data:{
            keyword: searchText.value || ''
        }
    })
}

function getLinks(){
    startLoading();
    ipcRenderer.send("sessionHistory", {
        method: "getLinks",
        data:{
            keyword: searchText.value || ''
        }
    })
}

const selectedUserId = ref(null);

function getUserData(user){
    calendarVisible.value = false;
    memberPopoverVisible.value = false;
    selectedType.value = tabs.find(item=> item.key === 'member');
    selectedUserId.value = user.userId;
    startLoading();
    ipcRenderer.send("sessionHistory", {
        method: "getUserData",
        data:{
            userId: user.userId,
            keyword: searchText.value || ''
        }
    })
}

async function getFileUrl(data){
    const content = data.msgContent;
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

function getUserName(userId){
    const user = groupUserList.value.find(item => item.userId === userId)
    return user?.userMarkName || user?.userNick;
}

function getUserHeadUrl(userId){
    const user = groupUserList.value.find(item => item.userId === userId)
    return user?.userHeadUrl;
}

function openLink(url){
    if(url){
        window.open(url, '_blank');
    }
}

async function showMedia(mediaItem){
    console.log('preview-item',mediaItem)
    const clientMsgID = mediaItem.clientMsgID;
    
    // 如果正在下载中，不重复操作
    if (mediaDownloading[clientMsgID]) {
        return;
    }
    
    if (mediaItem.msgType === MESSAGE_TYPE.VIDEO && getVideoState(mediaItem) === 0) {
        return;
    }
    
    // 对于视频，需要检查实际的视频文件（localUrl）是否存在
    // 对于图片，检查图片文件（fileUrl 或 localUrl）是否存在
    let filePathToCheck = null;
    if (mediaItem.msgType === MESSAGE_TYPE.VIDEO) {
        // 视频类型：检查视频文件本身
        filePathToCheck = mediaItem.msgContent.localUrl;
    } else if (mediaItem.msgType === MESSAGE_TYPE.IMAGE) {
        // 图片类型：检查图片文件
        filePathToCheck = mediaItem.fileUrl || mediaItem.msgContent.localUrl;
    }
    
    console.log('check file path:', filePathToCheck);
    
    // 检查文件是否存在
    if (filePathToCheck) {
        try {
            const result = await window.api.checkFileExists(filePathToCheck);
            console.log('file exists result:', result);
            if (result.exists) {
                // 文件存在，直接预览
                openMediaPreview(mediaItem);
                return;
            }
        } catch (e) {
            console.error('检查文件是否存在时出错:', e);
        }
    }
    
    // 文件不存在，需要下载
    await downloadAndShowMedia(mediaItem);
}

async function downloadAndShowMedia(mediaItem){
    const clientMsgID = mediaItem.clientMsgID;
    const msgContent = mediaItem.msgContent;
    const nowSession = {
        thirdID: mediaItem.sessionID,
        thirdType: mediaItem.chatType,
    };
    
    // 设置下载状态
    mediaDownloading[clientMsgID] = true;
    
    try {
        if (mediaItem.msgType === MESSAGE_TYPE.IMAGE) {
            // 下载图片
            const result = await window.api.downloadImage({
                msgContent: JSON.stringify(msgContent),
                ...msgContent,
                clientMsgID: clientMsgID,
                thirdType: nowSession.thirdType,
                thirdID: nowSession.thirdID,
                groupId: nowSession.thirdID,
            });
            
            if (result.success && result.localUrl) {
                // 更新本地状态
                mediaItem.fileUrl = result.localUrl;
                msgContent.localUrl = result.localUrl;
                msgContent.downloadStatus = 1;
                msgContent.fileState = 0;
                
                // 同步到数据库
                updateFileToChatOrGroup({
                    thirdID: nowSession.thirdID,
                    thirdType: nowSession.thirdType,
                    clientMsgID: clientMsgID,
                    msgContent: JSON.stringify(msgContent),
                });
                
                // 打开预览
                openMediaPreview(mediaItem);
            } else {
                console.error('图片下载失败');
                ElMessage({
                    type: "error",
                    message: "图片下载失败"
                });
            }
        } else if (mediaItem.msgType === MESSAGE_TYPE.VIDEO) {
            // 同时下载视频缩略图和视频文件
            const videoImageUrl = msgContent.videoImageUrl;
            const fileURL = msgContent.fileURL;
            
            // 下载缩略图
            if (videoImageUrl) {
                const downloadParams = {
                    messageBody: {
                        videoImageUrl: videoImageUrl,
                        clientMessageId: clientMsgID,
                    },
                    chartType: nowSession.thirdType,
                    clientTableId: nowSession.thirdID,
                    groupId: nowSession.thirdType === 1 ? nowSession.thirdID : null,
                    msgContent: JSON.stringify(msgContent),
                };
                const msgData = {
                    clientMsgID: clientMsgID,
                    msgContent: JSON.stringify(msgContent),
                };
                
                const result = await window.api.downloadVideoImage(downloadParams, msgData);
                if (result) {
                    // 更新本地状态
                    mediaItem.fileUrl = result;
                    msgContent.videoImageLocalUrl = result;
                }
            }
            
            // 下载视频文件
            if (fileURL) {
                // 初始化下载进度
                videoDownloadProgress[clientMsgID] = 0;
                videoDownloadStatus[clientMsgID] = 'downloading';
                
                try {
                    const result = await window.electron.ipcRenderer.invoke('common-download-file', {
                        downloadId: clientMsgID,
                        fileUrl: fileURL,
                        fileName: `${msgContent.fileName}.${msgContent.fileSuffix}`,
                        downloadPath: 'downloads',
                        isNeedSignature: true,
                        isVideo: true  // 标记为视频下载
                    });
                    
                    if (!result.success) {
                        delete videoDownloadProgress[clientMsgID];
                        delete videoDownloadStatus[clientMsgID];
                        console.error('视频下载失败:', result.error);
                        ElMessage({
                            type: "error",
                            message: "视频下载失败"
                        });
                    }
                } catch (error) {
                    delete videoDownloadProgress[clientMsgID];
                    delete videoDownloadStatus[clientMsgID];
                    console.error('视频下载请求失败:', error);
                    ElMessage({
                        type: "error",
                        message: "视频下载请求失败"
                    });
                }
            } else {
                console.error('视频文件URL不存在');
                ElMessage({
                    type: "error",
                    message: "视频文件不存在"
                });
            }
        }
    } catch (error) {
        console.error('下载媒体文件时出错:', error);
        ElMessage({
            type: "error",
            message: "下载失败"
        });
    } finally {
        mediaDownloading[clientMsgID] = false;
    }
}

function openMediaPreview(mediaItem){
    const mediaType = mediaItem.msgType === MESSAGE_TYPE.VIDEO ? 'video' : 'image';
    window.electron.ipcRenderer.send('open-media-preview', {
        clientMsgID: mediaItem.clientMsgID,
        url: mediaType === 'video' ? mediaItem.msgContent.localUrl : mediaItem.fileUrl,
        type: mediaType,
        nowSession: {
            thirdID: mediaItem.sessionID,
            thirdType: mediaItem.chatType,
        },
        source: PREVIEW_SOURCE.CHAT,
    });
}

async function handleFileClick(item) {
    const localUrl = item.msgContent.localUrl;
    const fileUrl = item.msgContent.fileURL;
    const fileName = item.msgContent.fileName;
    const downloadId = item.clientMsgID;
    
    // 如果正在下载中，不重复操作
    if (fileDownloadProgress[downloadId] !== undefined) {
        return;
    }
    
    // 检查本地文件是否存在
    if (localUrl) {
        try {
            const res = await window.api.checkFileExists(localUrl);
            if (res.exists) {
                // 本地文件存在，直接打开
                console.log("尝试打开文件:", localUrl);
                const result = await window.electron.ipcRenderer.invoke('open-file', localUrl);
                if (result.success) {
                    console.log("文件打开成功");
                } else {
                    throw new Error(result.error);
                }
                return;
            }
        } catch (e) {
            console.error('打开文件失败:', e);
            ElMessage({
                type: "error",
                message: "打开文件失败"
            });
            return;
        }
    }
    
    // 本地文件不存在，开始下载
    if (!fileUrl) {
        console.error('文件URL不存在，无法下载');
        ElMessage({
            type: "error",
            message: "文件URL不存在，无法下载"
        });
        return;
    }
    
    // 初始化下载进度和状态
    fileDownloadProgress[downloadId] = 0;
    fileDownloadStatus[downloadId] = 'downloading';
    
    try {
        const result = await window.electron.ipcRenderer.invoke('common-download-file', {
            downloadId,
            fileUrl,
            fileName,
            downloadPath: 'downloads',
            isNeedSignature: true
        });
        
        if (!result.success) {
            delete fileDownloadProgress[downloadId];
            delete fileDownloadStatus[downloadId];
            console.error('下载失败:', result.error);
            ElMessage({
                type: "error",
                message: "文件下载失败"
            });
        }
    } catch (error) {
        delete fileDownloadProgress[downloadId];
        delete fileDownloadStatus[downloadId];
        console.error('下载请求失败:', error);
        ElMessage({
            type: "error",
            message: "下载请求失败"
        });
    }
}

// 获取文件状态：0-下载中, 1-已完成, 2-暂停
function getFileState(item) {
    const downloadId = item.clientMsgID;
    // 如果有明确的暂停状态
    if (fileDownloadStatus[downloadId] === 'paused') {
        return 2;
    }
    // 如果有下载进度且未完成
    if (fileDownloadProgress[downloadId] !== undefined && fileDownloadProgress[downloadId] < 100) {
        return 0;
    }
    // 如果进度为100或没有进度记录，检查文件本身状态
    if (item.msgContent?.downloadStatus === 1 || item.msgContent?.fileState === 1) {
        return 1;
    }
    // 默认返回已完成（显示图标）
    return 1;
}

// 获取文件下载进度
function getFileProgress(item) {
    const downloadId = item.clientMsgID;
    return fileDownloadProgress[downloadId] ?? 0;
}

// 切换文件下载状态（暂停/继续）
function toggleFileDownload(item) {
    const downloadId = item.clientMsgID;
    if (fileDownloadLoading[downloadId]) return; // 如果正在加载，直接返回
    
    const fileState = getFileState(item);
    const progress = getFileProgress(item);
    
    // 当进度为0或状态为暂停时，继续/开始下载
    if ((fileState === 0 && progress === 0) || fileState === 2) {
        resumeFileDownload(item);
    } else {
        // 否则暂停下载
        pauseFileDownload(item);
    }
}

// 暂停文件下载
async function pauseFileDownload(item) {
    const downloadId = item.clientMsgID;
    fileDownloadLoading[downloadId] = true;
    try {
        const result = await window.electron.ipcRenderer.invoke('pause-common-download', {
            downloadId
        });
        if (!result.success) {
            console.error('暂停下载失败:', result.error);
            ElMessage({
                type: "error",
                message: result.error || "暂停下载失败"
            });
        }
    } catch (error) {
        console.error('暂停下载请求失败:', error);
        ElMessage({
            type: "error",
            message: "暂停下载失败"
        });
    }
    scheduleTimeout(() => {
        fileDownloadLoading[downloadId] = false;
    }, 1000);
}

// 继续文件下载
async function resumeFileDownload(item) {
    const downloadId = item.clientMsgID;
    fileDownloadLoading[downloadId] = true;
    try {
        const result = await window.electron.ipcRenderer.invoke('resume-common-download', {
            downloadId
        });
        if (!result.success) {
            console.error('继续下载失败:', result.error);
            // 如果实例不存在，需要重新开始下载
            if (result.error === "下载实例不存在，请重新下载") {
                delete fileDownloadProgress[downloadId];
                delete fileDownloadStatus[downloadId];
                delete fileDownloadLoading[downloadId];
                // 重新开始下载
                handleFileClick(item);
            } else {
                ElMessage({
                    type: "error",
                    message: result.error || "继续下载失败"
                });
            }
        }
    } catch (error) {
        console.error('继续下载请求失败:', error);
        ElMessage({
            type: "error",
            message: "继续下载失败"
        });
    }
    scheduleTimeout(() => {
        fileDownloadLoading[downloadId] = false;
    }, 1000);
}

// 获取视频状态：0-下载中, 2-暂停
function getVideoState(item) {
    const downloadId = item.clientMsgID;
    if (videoDownloadStatus[downloadId] === 'paused') {
        return 2;
    }
    if (videoDownloadProgress[downloadId] !== undefined && videoDownloadProgress[downloadId] < 100) {
        return 0;
    }
    return 1;
}

// 获取视频下载进度
function getVideoProgress(item) {
    const downloadId = item.clientMsgID;
    return videoDownloadProgress[downloadId] ?? 0;
}

// 切换视频下载状态
function toggleVideoDownload(item) {
    const downloadId = item.clientMsgID;
    if (videoDownloadLoading[downloadId]) return;
    
    const state = getVideoState(item);
    const progress = getVideoProgress(item);
    
    if ((state === 0 && progress === 0) || state === 2) {
        resumeVideoDownload(item);
    } else {
        pauseVideoDownload(item);
    }
}

// 暂停视频下载
async function pauseVideoDownload(item) {
    const downloadId = item.clientMsgID;
    videoDownloadLoading[downloadId] = true;
    try {
        const result = await window.electron.ipcRenderer.invoke('pause-common-download', {
            downloadId
        });
        if (!result.success) {
            console.error('暂停视频下载失败:', result.error);
        }
    } catch (error) {
        console.error('暂停视频下载请求失败:', error);
    }
    scheduleTimeout(() => {
        videoDownloadLoading[downloadId] = false;
    }, 1000);
}

// 继续视频下载
async function resumeVideoDownload(item) {
    const downloadId = item.clientMsgID;
    videoDownloadLoading[downloadId] = true;
    try {
        const result = await window.electron.ipcRenderer.invoke('resume-common-download', {
            downloadId
        });
        if (!result.success) {
             console.error('继续视频下载失败:', result.error);
             if (result.error === "下载实例不存在，请重新下载") {
                delete videoDownloadProgress[downloadId];
                delete videoDownloadStatus[downloadId];
                delete videoDownloadLoading[downloadId];
                downloadAndShowMedia(item);
            }
        }
    } catch (error) {
        console.error('继续视频下载请求失败:', error);
    }
    scheduleTimeout(() => {
        videoDownloadLoading[downloadId] = false;
    }, 1000);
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
            
            position: relative;
            transition: color 0.2s;
            
            &:hover {
                color: #3988FF;
                background: rgba(0,0,0,0.05);
            }
            
            &.active {
                color: #3988FF;
                font-weight: 500;
            }

            &>span{padding: 6px 12px; display: inline-block;}
        }
    }
    
    .result-list {
        flex: 1;
        overflow-y: hidden;
        padding: 0;
        background-color: #f7f7f7;
        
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
                        
                        .media-loading{
                            position: absolute;
                            top: 0;
                            left: 0;
                            width: 100%;
                            height: 100%;
                            background: rgba(0, 0, 0, 0.5);
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            z-index: 10;
                            
                            .loading-spin{
                                color: #fff;
                                font-size: 24px;
                                animation: loading-rotate 1s linear infinite;
                            }
                            
                            .video-progress {
                                width: 50px;
                                height: 50px;
                                position: relative;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                
                                .progress-svg {
                                    width: 100%;
                                    height: 100%;
                                    transform: rotate(-90deg);
                                    
                                    .progress-bg {
                                        stroke-opacity: 0.3;
                                    }
                                    
                                    .progress-bar {
                                        transition: stroke-dasharray 0.3s ease;
                                    }
                                }
                                
                                .progress-text {
                                    position: absolute;
                                    font-size: 10px;
                                    color: #fff;
                                    font-weight: 500;
                                }

                                .download-control {
                                    position: absolute;
                                    top: 0;
                                    left: 0;
                                    width: 100%;
                                    height: 100%;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    cursor: pointer;
                                    z-index: 10;
                                    transition: opacity 0.2s;

                                    &.control-hidden {
                                        opacity: 0; 
                                    }
                                    
                                    &:hover {
                                        opacity: 1;
                                    }
                                    
                                    .control-icon {
                                        width: 50%;
                                        height: 50%;
                                        color: #fff;
                                        position: absolute;
                                        top: 25%;
                                        left: 25%;
                                        
                                        &.rotated {
                                            transform: rotate(180deg);
                                        }
                                        
                                        &.loading-icon {
                                            width: 20px;
                                            height: 20px;
                                            color: #fff;
                                            animation: loading-rotate 1s linear infinite;
                                        }
                                    }
                                }
                            }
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
                            
                            .playClass-container {
                                cursor: pointer;
                                position: absolute;
                                top: 50%;
                                left: 50%;
                                transform: translate(-50%, -50%);
                                width: 36px;
                                height: 36px;
                                border-radius: 50%;
                                border: 1px solid #fff;
                                background: rgba(0, 0, 0, 0.3);
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                z-index: 2;
                                
                                .playClass {
                                    width: 0;
                                    height: 0;
                                    border-top: 8px solid transparent;
                                    border-bottom: 8px solid transparent;
                                    border-left: 12px solid white;
                                    cursor: pointer;
                                    transform: translate(1px);
                                }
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
                width: 32px; height: 32px; position: relative;
                img{
                    height: 100%;
                }
                
                .progress-ring {
                    width: 32px;
                    height: 32px;
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: rgba(0, 0, 0, 0.3);
                    
                    .progress-svg {
                        width: 100%;
                        height: 100%;
                        transform: rotate(-90deg);
                        
                        .progress-bg {
                            stroke-opacity: 0.3;
                        }
                        
                        .progress-bar {
                            transition: stroke-dasharray 0.3s ease, stroke 0.3s ease;
                        }
                    }
                    
                    .progress-text {
                        position: absolute;
                        font-size: 8px;
                        color: #3988FF;
                        font-weight: 500;
                        opacity: 1;
                        transition: opacity 0.2s ease;
                    }
                    
                    .download-control {
                        position: absolute;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        
                        .control-icon {
                            width: 15px;
                            height: 15px;
                            color: #fff;
                            
                            &.rotated {
                                transform: rotate(180deg);
                            }
                            
                            &.loading-icon {
                                width: 20px;
                                height: 20px;
                                color: #fff;
                                animation: loading-rotate 1s linear infinite;
                            }
                        }
                    }
                }
            }
            .info{
                height: 50px; border-bottom: 1px solid #ccc; flex-grow: 1; display: flex; justify-content: space-between;
                .basic,.date{gap: 10px; display: flex; flex-direction: column; color: #a9a9a9;}
                .basic{
                    .name{ color: #000; max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
                }
                .fileSize,.userName,.time{
                    font-size: 12px;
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
                    height: 100%; position: relative; z-index: 1; max-width: 32px; object-fit: cover;
                }
                .default{
                    position: absolute; top: 0; left: 0; z-index: 0;
                }
                
            }
            .info{
                height: 50px; border-bottom: 1px solid #ccc; flex-grow: 1; display: flex; justify-content: space-between;
                .basic,.date{gap: 10px; display: flex; flex-direction: column; color: #a9a9a9;}
                .basic{
                    .name{ color: #000; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;}
                    .user{
                        font-size: 12px;
                    }
                }
                .date{
                    font-size: 12px;
                }
            }
        }
    }
}

::-webkit-scrollbar{
    width: 5px;
    z-index: 100;
}
.userList{
    position: relative;
    max-height: calc(100vh - 200px); overflow: hidden;
    padding: 5px; box-sizing: border-box;
    display: flex;
    flex-direction: column;
    .virtual-user-list {
        flex: 1;
        height: 300px;
        max-height: calc(100vh - 280px);
        overflow-y: auto;
        :deep(.vue-recycle-scroller__item-wrapper) {
            overflow: visible;
            margin-top: -20px;

            
        }
    }
    .member-search-input-container{
        background: #FFF;
        padding: 5px 0;
        position: sticky;
        top: -5px;
        z-index: 1;
    }
    .member-search-input{
        height: 30px;
        margin-bottom: 5px;
        background: #fff;
        .search-icon{
            color: #969696;
        }
    }
    .sticky-group-header {
        position: absolute;
        top: 40px;
        left: 0;
        right: 10px;
        color: #9d9d9d;
        font-size: 16px;
        height: 50px;
        line-height: 40px;
        padding-left: 5px;
        border-bottom: 1px solid #f5f5f5;
        box-sizing: border-box;
        background-color: #fff;
        z-index: 10;
    }
    .groupType{
        color: #9d9d9d;
        font-size: 16px;
        height: 50px;
        line-height: 40px;
        padding-top: 10px;
        border-bottom: 1px solid #f5f5f5;
        box-sizing: border-box;
        background-color: #fff;
    }
    .user-item{
        display: flex;
        align-items: center;
        height: 50px;
        gap: 10px;
        cursor: pointer;
        width: 100%;
        box-sizing: border-box;
        .userNick{
            max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        :deep{
            .auth-container{max-width: 150px;}
        }
        .highlight{
            background-color: #3988ff;
            color: inherit;
        }
        &>img{
            width: 32px; height: 32px; border-radius: 5px;
        }
    }
}

.dateListContain{
    .dateDisplay{
        position: sticky;
        top: 0;
        z-index: 1;
        padding: 10px 0;
        background: #f7f7f7;
        border-bottom: 1px solid #ccc;
    }
}

:global(.custom-scroll-container){
    padding: 0 20px;
    box-sizing: border-box;    
}

:global(.highlight){
    color: #3988ff;
}

:global(mark) {
    color: #3988FF;
    background-color: transparent;
}

@keyframes loading-rotate {
    0% {
        transform: rotate(0deg);
    }
    100% {
        transform: rotate(360deg);
    }
}

.context-menu {
    position: fixed;
    background: #ffffff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
    z-index: 9999;
    min-width: 120px;
    padding: 4px 0;
    
    .context-menu-item {
        padding: 8px 16px;
        cursor: pointer;
        font-size: 14px;
        color: #333;
        transition: background-color 0.2s;
        
        &:hover {
            background-color: #f5f5f5;
        }
    }
}

// Loading 容器样式（与el-empty位置一致）
.loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 0;
    
    .loading-icon {
        font-size: 32px;
        color: #3988FF;
        animation: loading-rotate 1s linear infinite;
    }
    
    .loading-text {
        margin-top: 12px;
        font-size: 14px;
        color: #909399;
    }
}
</style>
