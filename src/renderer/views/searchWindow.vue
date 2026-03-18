<template>
    <div class="searchContainer">
        <div class="top">
            <el-input
                v-model.trim="searchText"
                class="topSearch"
                placeholder="搜索"
                ref="inputRef"
                @keyup="search"
                clearable
            >
                <template #prefix>
                    <el-icon class="el-input__icon">
                        <Search/>
                    </el-icon>
                </template>
                <template #suffix>
                    <el-icon v-if="searchText.value" class="search-close" @click.stop="clearInput">
                        <close/>
                    </el-icon>
                </template>
            </el-input>
        </div>
        <div class="bottom" >
            <template v-if="countList.length&&searchText">
              <ul class="personList" v-custom-scroll>
                <li v-for="item in countList" :key="item.id" @click="searchDetailList(item)" :class="{ current: selected && item.id === selected.id }">
                    <CommonAvatar :url="item.avatar" :name="`${item.type}-${item.id}`" />
                    <div>
                        <authBadge 
                          v-if="item.type === 'friend'"
                          :nickname="item.markName || item.nickName"
                          :userId="item.id"
                          type="user"
                          :border-radius="12"
                          custom-padding="1px 4px"
                          :icon-size="14"
                          class="search-user-badge"
                        />
                        <authBadge 
                          v-else-if="item.type === 'group'"
                          :nickname="item.markName || item.nickName"
                          :groupId="item.id"
                          type="group"
                        />
                        <span v-else>{{ item.markName || item.nickName }}</span>
                        <div>{{ item.count }}{{ getI18nPath('aboutMsgHistroy') }}</div>
                    </div>
                </li>
              </ul>
                <div class="historyList" style="margin-right: 4px;">
                    <div v-if="selected && selected.id" class="topInfo">
                        <div>{{ historyList.length }}{{ getI18nPath('number') }}"<span :title="searchText" style="color:#3988FF;white-space: nowrap;text-overflow: ellipsis; max-width: 250px; overflow: hidden;">{{searchText}}</span>"{{ getI18nPath('aboutMsg') }}</div>
                        <div class="changeSession" @click="changeSession">{{ getI18nPath('insert') }} <el-icon><ArrowRight /></el-icon></div>
                    </div>
                    <ul id="historyList">
                        <li v-for="item in historyList" :key="item.ID">
                            <CommonAvatar :url="item.userInfo.avatar" :name="`user-${item.userInfo.userId}`" />
                            <div>
                                <div class="titArea">
                                    <div>
                                        <authBadge 
                                          :nickname="item.userInfo.markName || item.userInfo.userNick"
                                          :user-id="item.userInfo.userId"
                                          type="user"
                                        />
                                    </div>
                                    <div class="msgTime">{{ chatFormatTimestamp(item.msgTime) }}</div>
                                </div>
                                <div class="chatDetail">
                                    <div class="msgContent">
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
                                        <div v-else-if="item.msgType === MESSAGE_TYPE.SYSTEM_FORWARD || item.msgType === 100" class="system-forward-content">
                                            <span v-if="parseSystemContent(item.msgContent).title">{{ parseSystemContent(item.msgContent).title }}</span>
                                            <span v-if="parseSystemContent(item.msgContent).mainBody">{{ parseSystemContent(item.msgContent).mainBody }}</span>
                                        </div>
                                        <div v-else class="unsupported-message-type">
                                            {{ getI18nPath('noSupportMsgView') }} ({{ item.msgType }})
                                        </div>
                                    </div>
                                    <div class="locate" @click="locate(item)">{{ getI18nPath('positionChat') }}</div>
                                </div>
                            </div>
                        </li>
                    </ul>
                </div>
            </template>
             <!-- 无搜索结果 -->
            <div class="noResult" v-if="!countList.length&&searchText" >
                <div class="noResultText">{{ getI18nPath('no') }} <span style="color:#3988FF;">"{{searchText}}"</span> {{getI18nPath('aboutMsg')}}</div>
            </div>
            <!-- 无搜索内容 -->
            <div v-if="!searchText" class="noSearchText">
                <div class="noSearchTextImg"></div>
            </div>
        </div>
    </div>
</template>

<script setup>
import {onMounted, ref, watch, nextTick} from "vue";
import {debounce} from "@/common/utils";
import {dayjs} from "element-plus";
import {useChatStore} from "@/store/pinia";
import { MESSAGE_TYPE } from "@/constants";
import { searchAndHighlight } from "@/common/utils";
import CommonAvatar from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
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
import {chatFormatTimestamp} from "@/common/utils";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const {ipcRenderer} = window.electron
const chatStore = useChatStore();
const searchText = ref('');
const countList = ref('');
const historyList = ref('');
const selected = ref(null);


onMounted(() => {
    document.title = getI18nPath('searchMsgHistory');
    
    ipcRenderer.on('search-result-history-counts', (e, data) => {
        countList.value = data || [];
        console.log('Received search-result-history-counts:', data);
    });
    ipcRenderer.on('search-result-history-details', (e, data) => {
        historyList.value = data || [];
        // 用实际详情条数修正左侧计数（SQL LIKE 粗筛数 > filterMsgType 精确过滤数）
        if (selected.value && Array.isArray(countList.value)) {
            const item = countList.value.find(c => c.id === selected.value.id);
            if (item) item.count = (data || []).length;
        }
    });

    ipcRenderer.on("initData",(e,data)=>{
        if(data.searchText){
            searchText.value = data.searchText;
            ipcRenderer.send("searchChatHistory", searchText.value, 'searchWindow');
        }
        if(data.id){
            selected.value = {
                id: data.id,
                type: data.type,
                avatar: data.avatar,
                name: data.name,
            };
            searchDetailList(selected.value);
        }
    })

    
})

watch(historyList, (newVal, oldVal) => {
    if(newVal.length){
        nextTick(() => {
            setTimeout(() => {
                searchAndHighlight(searchText.value,document.getElementById("historyList"),(node)=>{
                    return node.classList.contains("msgTime")? NodeFilter.FILTER_REJECT: NodeFilter.FILTER_ACCEPT
                });
            }, 200);
            
        })
    }
})

const search = debounce(() => {
    if (!searchText.value) return;
    ipcRenderer.send("searchChatHistory", searchText.value, "searchWindow");
    historyList.value = [];
    selected.value = null;
}, 100)

function searchDetailList(item){
    selected.value = item;
    historyList.value = [];
    ipcRenderer.send("searchChatDetails", {
        searchText: searchText.value,
        id: item.id,
        type: item.type,
        windowSource: "searchWindow",
    });
}

function formatTime(item){
    return dayjs(item).format("YYYY-MM-DD")
}

function changeSession(){
    if(!selected) return;
    const type = selected.value.type;
    const chartType = type === 'system' ? 2 : (type === 'friend' ? 0 : 1);
    ipcRenderer.send("notifyMainWindowOnly",{
        method: "changeNowSession",
        focus: true,
        data: {
            thirdID: selected.value.id,
            chartType,
            sessionPic: selected.value.avatar,
            sessionName: selected.value.name,
        }
    })
}

function locate(item){
    if(!selected) return;
    const type = selected.value.type;
    const chartType = type === 'system' ? 2 : (type === 'friend' ? 0 : 1);
    ipcRenderer.send("notifyMainWindowOnly",{
        method: "changeNowSession",
        focus: true,
        data: {
            thirdID: selected.value.id,
            chartType,
            sessionPic: selected.value.avatar,
            sessionName: selected.value.name,
            locateMsgId: item.clientMsgID,
            isFirst: true
        }
    })
}

function parseSystemContent(content) {
    try {
        let obj = typeof content === 'string' ? JSON.parse(content) : content;
        // 兼容 double-stringify
        if (typeof obj === 'string') obj = JSON.parse(obj);
        const locale = localStorage.getItem('language') || 'zh_CN';
        const localeMap = { zh_CN: 'zh_cn', en_US: 'english', zh_TW: 'zh_hk', ru: 'ru' };
        const localeContent = obj[localeMap[locale]] || obj['zh_cn'] || obj;
        return { title: localeContent.title || '', mainBody: localeContent.mainBody || '' };
    } catch {
        return { title: '', mainBody: content || '' };
    }
}
</script>

<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.searchContainer {
    .top { 
        display: flex; align-items: center; justify-content: center; height: 80px;
        background-color: #f7f7f7;
        .topSearch {width: 500px;height: 40px;}
    }

    .bottom {
        display: flex; height: calc(100vh - 80px); overflow: hidden; border-top: 1px solid #dfdfdf;
        box-sizing: border-box;
        background-color: #f3f3f3;
        .changeSession{
            height: 30px;
            line-height: 30px;
            padding: 0 4px;
            border-radius: 2px;
            &:hover{
                background-color: #dfdfdf;
            }
        }
    }

    .personList {
        width: 250px; height: 100%; overflow-y: auto; overflow-x: hidden; display: flex; align-items: center; flex-direction: column;  border-right: 1px solid #dfdfdf;
        background-color: #fff;
        li {
            width: 100%; display: flex; gap: 10px; padding: 10px; cursor: pointer;
            &.current {
                background-color: #e0e0e0;
                border-radius: 4px;
            }
            &>div{
                overflow: visible; // 改为visible，让边框能够完整显示
                flex: 1;
                min-width: 0;
                padding-right: 5px; // 为边框留出右侧空间
            }
            &>div>div:nth-child(1){white-space: nowrap; overflow-x: hidden; text-overflow: ellipsis; line-height: normal;}
            &>div>div:nth-child(2){color: #737373; font-size: calc(var(--global-font-size) * 0.75); margin-top: 5px;}
            &:hover{
                background-color: #f2f2f2;
            }
        }

        img {width: 36px; height: 36px; border-radius: 12px;margin-left: 10px;}

        & > span {white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}

        // authBadge 组件样式控制
        :deep(.auth-container) {
            max-width: calc(100% - 10px); // 为边框留出空间，防止截断
            display: inline-flex;
            
            .nickname {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                flex: 1;
                min-width: 0;
            }
            
            &.user-auth .nickname {
                max-width: none;
            }
        }
        
        // 搜索窗口中用户authBadge的特殊样式
        .search-user-badge :deep(.auth-container.user-auth) {
            border-width: 1.5px;
            font-size: calc(var(--global-font-size) * 0.85);
            max-width: calc(100% - 5px); // 确保边框不被截断
            
            .user-auth-icon {
                margin-right: 3px;
            }
            
            .nickname {
                max-width: 120px; // 限制昵称最大宽度，超出显示省略号
            }
        }
    }

    .historyList{
        background: #f3f3f3;  width: calc(100% - 200px); padding: 0 0 10px; overflow-x: hidden; overflow-y: auto; user-select: text;
        .topInfo{
            display: flex; justify-content: space-between; align-items: center; color: #737373; font-size: calc(var(--global-font-size) * 0.875); padding: 20px 16px 20px 20px; position: sticky; top: 0; background: #f3f3f3; z-index: 1;
            div{display: flex; align-items: center; span{padding-bottom: 2px;}}
            div:nth-child(2){cursor: pointer;}
           
        }
        ul{padding: 10px 20px;}
        li{
            display: flex; gap: 10px; margin-bottom: 15px;
            &>img:nth-child(1){width: 32px; height: 32px; border-radius: 10px; flex-shrink: 0;}
            &>div:nth-child(2){flex-grow: 1;  padding-bottom: 10px;}
            .titArea{display: flex; justify-content: space-between; margin-bottom: 5px; font-size: calc(var(--global-font-size) * 0.8125); color: #7f7f7f;}
            .chatDetail{
                display: flex;
                &>div:nth-child(1){word-break: break-all; font-size: calc(var(--global-font-size) * 0.9375); flex-grow: 1; }
                .locate{color: #033d95; cursor: pointer; font-size: calc(var(--global-font-size) * 0.75); flex-shrink: 0; text-align: right; 
                    margin-top: 2px;
                    line-height: 20px;
                    height: 20px;
                    width: auto;
                    padding: 0 5px;
                    border-radius: 2px;
                    visibility: hidden;
                &:hover{
                    background-color: #dfdfdf;
                 }
                }
            }
            &:hover{
                .locate{visibility: visible;}
            }
        }
        :deep(mark) {
            color: #3988FF;
            background-color: transparent;
        }
    }
    .noResult{
        display: flex; 
        justify-content: center; 
        align-items: center; 
        height: 100%;
        flex: 1;
        color: #7e7e7e;
        font-size: calc(var(--global-font-size) * 0.875);
        
        .noResultText{
            margin-top: 20px;
            span{
                display: inline-block;            
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 300px;
            }
        }
    }
    .noSearchText{
        display: flex; 
        justify-content: center; 
        align-items: center; 
        flex: 1;
        .noSearchTextImg{
            width: 80px;
            height: 80px;
            background: url(../assets/images/simiEmpty.png) no-repeat;
            background-size: 100%;
        }
    }
}
</style>