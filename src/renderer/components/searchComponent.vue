<template>
    <div class="searchContain">
        <div>
            <el-input
                v-model.trim="searchText"
                class="sidebar-top-search"
                :placeholder="getI18nPath('searchTips')"
                @focus="searchInputFocus"
                ref="inputRef"
                @input="search"
            >
                <template #prefix>
                    <el-icon class="el-input__icon">
                        <Search/>
                    </el-icon>
                </template>
                <template #suffix>
                    <el-icon v-if="resultVisible && searchText" class="search-close" @click.stop="clearInput">
                        <close/>
                    </el-icon>
                </template>
            </el-input>
            <div class="searchResults"  v-show="resultVisible" @mouseenter="handleSearchResultsMouseEnter" @mouseleave="handleSearchResultsMouseLeave">
                <template v-if="friendList.length > 0 || groupList.length > 0 || chatHistoryList.length > 0">
                <dl v-if="friendList.length > 0">
                    <dt>{{ getI18nPath('contact') }}</dt>
                    <dd v-for="friend in (showMore.friend?friendList:friendList.slice(0,3))" :key="friend.userId" @click="changeCurrentSession(friend)">
                        <CommonAvatar :url="friend.userHeadUrl" :name="`user-${friend.userId}`" />
                        <div>
                            <authBadge 
                              v-if="friend.matchType === 'markName'"
                              :nickname="friend.markName"
                              :user-id="friend.userId"
                              :icon-url="friend.iconUrl || null"
                              type="user"
                            />
                            <authBadge 
                              v-else
                              :nickname="friend.markName"
                              :user-id="friend.userId"
                              :icon-url="friend.iconUrl || null"
                              type="user"
                            />

                            <div v-if="friend.matchType === 'userNick'" class="includeInfo">{{ getI18nPath('nickName') }}: <span v-html="getColorText(friend.userNick,friend.highLight)" /></div>
                        </div>
                    </dd>
                    <div class="showMore" v-if="!showMore.friend && friendList.length>3" @click="changeShowMore('friend',true)">{{ getI18nPath('seeMore') }}({{friendList.length}})</div>
                    <div class="showMore" v-if="showMore.friend && friendList.length>3" @click="changeShowMore('friend',false)">{{ getI18nPath('fold') }}</div>
                </dl>
                <dl v-if="groupList.length > 0">
                    <dt>{{ getI18nPath('group') }}</dt>
                    <dd v-for="group in (showMore.group?groupList:groupList.slice(0,3))" :key="group.id" @click="changeCurrentSession(group)">
                        <template v-if="!group.groupUserMatch">
                            <CommonAvatar :url="group.groupHeadUrl" :name="`group-${group.id}`" />
                            <authBadge 
                              :nickname="group.groupName"
                              :group-id="group.id"
                              type="group"
                            />
                        </template>
                        <template v-else>
                            <CommonAvatar :url="group.groupHeadUrl" :name="`group-${group.id}`" />
                            <div>
                                <authBadge 
                                  :nickname="group.groupName"
                                  :group-id="group.id"
                                  type="group"
                                />
                                <div class="includeInfo">
                                    {{ getI18nPath('include') }}: 
                                    <span v-if="group.userInfo.userMarkName && group.userInfo.matchType === 'userMarkName'" v-html="getColorText(group.userInfo.userMarkName,group.userInfo.highLight)" />
                                    <span v-else-if="group.userInfo.userMarkName && group.userInfo.matchType === 'userNick'">{{group.userInfo.userMarkName}} (<span v-html="getColorText(group.userInfo.userNick,group.userInfo.highLight)" />)</span>
                                    <span v-else-if="group.userInfo.matchType === 'userNick'" v-html="getColorText(group.userInfo.userNick,group.userInfo.highLight)"></span>
                                </div>
                            </div>
                        </template>
                    </dd>
                    <div class="showMore" v-if="!showMore.group && groupList.length>3" @click="changeShowMore('group',true)">{{ getI18nPath('seeMore') }}({{groupList.length}})</div>
                    <div class="showMore" v-if="showMore.group && groupList.length>3" @click="changeShowMore('group',false)">{{ getI18nPath('fold') }}</div>
                </dl>
                <dl v-if="chatHistoryList.length > 0">
                    <dt>{{ getI18nPath('chatHistory') }}</dt>
                    <dd v-for="history in chatHistoryList.slice(0,3)" :key="history.id" @click="showHistorySearchDetail(history)">
                
                        <CommonAvatar :url="history.avatar" :name="`${history.type}-${history.id}`" />
                        <div>
                            <authBadge 
                              v-if="history.type === 'friend' || history.type === 'user'"
                              :nickname="history.markName || history.nickName"
                              :user-id="history.id"
                              type="user"
                            />
                            <authBadge 
                              v-else-if="history.type === 'group'"
                              :nickname="history.markName || history.nickName || history.groupName"
                              :group-id="history.id"
                              type="group"
                            />
                            <span v-else>{{ history.markName || history.nickName }}</span>
                            <div class="includeInfo">{{history.count}}{{ getI18nPath('chatHistoryTips') }}</div>
                        </div>
                    </dd>
                    <div class="showMore" v-if="chatHistoryList.length>3" @click="showHistorySearchDetail()">{{ getI18nPath('seeAll') }}({{chatHistoryList.length}})</div>
                </dl>
                </template>
                <template v-else>
                    <div class="noResult" v-if="searchText">{{ getI18nPath('noResult') }}</div>
                    <div class="noResult" v-else>{{ getI18nPath('noResultTips') }}</div>
                </template>
            </div>
        </div>

    </div>

</template>

<script setup>
import {computed, onMounted, onUnmounted,ref,watch} from "vue";
import {debounce} from "@/common/utils";
import {useChatStore} from "@/store/pinia";
import CommonAvatar from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const inputRef = ref(null);
const searchText = ref('');
const resultVisible = ref(false);
const friendList = ref([]);
const groupList = ref([]);
const chatHistoryList = ref([]);
const showMore = ref({friend:false,group:false});
const latestRequestId = ref(0);

const pendingResults = ref({
    requestId: 0,
    searchText: '',
    friends: null,
    groups: null,
    history: null,
});

function resetPending(requestId, text) {
    pendingResults.value = {
        requestId,
        searchText: text,
        friends: null,
        groups: null,
        history: null,
    };
}

function tryCommitPending() {
    const pending = pendingResults.value;
    if (pending.requestId !== latestRequestId.value) return;
    if (pending.searchText !== searchText.value) return;
    if (pending.friends === null || pending.groups === null || pending.history === null) return;

    friendList.value = pending.friends;
    groupList.value = pending.groups;
    chatHistoryList.value = pending.history;
}

const { ipcRenderer } = window.electron
const chatStore = useChatStore();
const emit = defineEmits(['closeSearch']);

function getPayloadMeta(payload) {
    if (!payload || Array.isArray(payload)) return null;
    const requestId = typeof payload.requestId === 'number' ? payload.requestId : null;
    const payloadSearchText = typeof payload.searchText === 'string' ? payload.searchText : null;
    if (requestId === null || payloadSearchText === null) return null;
    return { requestId, searchText: payloadSearchText };
}

function getPayloadResult(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.result)) return payload.result;
    return [];
}

function isLatestPayload(payload) {
    const meta = getPayloadMeta(payload);
    if (!meta) return true;
    if (meta.requestId !== latestRequestId.value) return false;
    return meta.searchText === searchText.value;
}

const handleFriendsResult = (_event, payload) => {
    if (!searchText.value) {
        friendList.value = [];
        return;
    }
    if (!isLatestPayload(payload)) return;
    const result = getPayloadResult(payload);
    const meta = getPayloadMeta(payload);
    if (meta) {
        if (pendingResults.value.requestId !== meta.requestId || pendingResults.value.searchText !== meta.searchText) {
            resetPending(meta.requestId, meta.searchText);
        }
        pendingResults.value.friends = result;
        tryCommitPending();
        return;
    }
    // fallback: no meta, keep previous behavior
    friendList.value = result;
}

const handleGroupsResult = (_event, payload) => {
    if (!searchText.value) {
        groupList.value = [];
        return;
    }
    if (!isLatestPayload(payload)) return;
    const result = getPayloadResult(payload);
    const meta = getPayloadMeta(payload);
    if (meta) {
        if (pendingResults.value.requestId !== meta.requestId || pendingResults.value.searchText !== meta.searchText) {
            resetPending(meta.requestId, meta.searchText);
        }
        pendingResults.value.groups = result;
        tryCommitPending();
        return;
    }
    groupList.value = result;
}

const handleHistoryCountsResult = (_event, payload) => {
    if (!searchText.value) {
        chatHistoryList.value = [];
        return;
    }
    if (!isLatestPayload(payload)) return;
    const result = getPayloadResult(payload);
    const meta = getPayloadMeta(payload);
    if (meta) {
        if (pendingResults.value.requestId !== meta.requestId || pendingResults.value.searchText !== meta.searchText) {
            resetPending(meta.requestId, meta.searchText);
        }
        pendingResults.value.history = result;
        tryCommitPending();
        return;
    }
    chatHistoryList.value = result;
}

const handleWindowBlur = () => {
    clearInput();
}

onMounted(() => {
    ipcRenderer.on("search-result-friends", handleFriendsResult)
    ipcRenderer.on("search-result-groups", handleGroupsResult)
    ipcRenderer.on("search-result-history-counts", handleHistoryCountsResult)
    ipcRenderer.on("windowBlur", handleWindowBlur)

    document.addEventListener('click', handleClickOutside);
    //测试
    // ipcRenderer.send("mainSearch", searchText.value);
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
  ipcRenderer.removeListener("search-result-friends", handleFriendsResult)
  ipcRenderer.removeListener("search-result-groups", handleGroupsResult)
  ipcRenderer.removeListener("search-result-history-counts", handleHistoryCountsResult)
  ipcRenderer.removeListener("windowBlur", handleWindowBlur)
});

watch(()=> chatStore.nowSession,(newVal,oldVal)=>{
    if(newVal && oldVal && newVal.thirdID === oldVal.thirdID){
        return;
    }
    clearInput();
})

const search = debounce(() => {
    // 输入框为空时不要触发 clearInput（会 blur + 关面板），只清空列表并展示提示文案
    if (!searchText.value){
        resultVisible.value = true;
        friendList.value = [];
        groupList.value = [];
        chatHistoryList.value = [];
        showMore.value = {friend:false,group:false};
        return;
    }
    resultVisible.value = true;
    latestRequestId.value += 1;
    resetPending(latestRequestId.value, searchText.value);
    showMore.value = {friend:false,group:false};
    ipcRenderer.send("mainSearch", {
        text: searchText.value,
        requestId: latestRequestId.value,
    });
}, 120)




function searchInputFocus() {
    resultVisible.value = true;
}

function clearInput(e, options = {}) {
    const { blur = true, emitClose = true } = options;
    searchText.value = '';
    resultVisible.value = false;
    if (blur) inputRef.value?.blur();
    friendList.value = [];
    groupList.value = [];
    chatHistoryList.value = [];
    showMore.value = {friend:false,group:false};
    if (emitClose) emit('closeSearch');
}

function getColorText(text,highLight) {
    if (!searchText.value) return text;
    const prev = text.substring(0,highLight.start);
    const match = text.substring(highLight.start,highLight.start+highLight.length);
    const after = text.substring(highLight.start+highLight.length)
    return `${prev}<span class='blue'>${match}</span>${after}`
}

function changeCurrentSession(obj){
    const isSystem = obj.isSystem === true || obj.userId === 'system';
    chatStore.changeNowSession({
        thirdID: obj.userId || obj.id,
        chartType: isSystem ? 2 : (obj.userId ? 0 : 1),
        sessionPic: obj.userHeadUrl || obj.groupHeadUrl,
        sessionName: obj.markName || obj.nickName || obj.groupName,
    });
    clearInput();
}

function changeShowMore(type,value){
    showMore.value[type] = value;
}

function showHistorySearchDetail(history){
    
    if(!history){
        ipcRenderer.send("showHistorySearchDetail", {
            searchText: searchText.value,
        });
        clearInput();
        return;
    }
    ipcRenderer.send("showHistorySearchDetail", {
        searchText: searchText.value,
        type: history.type,
        id: history.id,
        avatar: history.avatar,
        name: history.name,
    });
    clearInput();
}

function handleClickOutside(event) {
    const searchContain = Array.from(document.querySelectorAll('.searchContain')).find(el => el.offsetParent !== null);
    if (searchContain && !searchContain.contains(event.target) && !event.target.classList.contains('showMore')) {
        clearInput();
    }
}
// 搜索结果鼠标移入 sidebar
function handleSearchResultsMouseEnter(){
    const sidebar = document.querySelector('.sidebar');
    if(sidebar){
        sidebar.style.overflow = 'hidden';
    }
}
// 搜索结果鼠标移出 恢复sessionList滚动
function handleSearchResultsMouseLeave(){
    const sidebar = document.querySelector('.sidebar');
    if(sidebar){
        sidebar.style.overflow = 'auto';
    }
}
</script>

<style scoped lang="less">
.searchContain {
    display: flex;
    align-items: center;
    width: 100%;
    box-sizing: border-box;
    position: sticky;
    top: 0;
    z-index: 1;
    background: #fff;
    -webkit-app-region: no-drag;

    & > div {
        width: 100%;
        position: relative;
    }

    .search-close {
        cursor: pointer;
    }

    .searchResults {
        position: absolute;
        border: 1px solid #e4e4e4;
        width: 100%;
        background: #FFF;
        padding: 10px 0;
        box-sizing: border-box;
        border-radius: 5px;
        box-shadow: 0 0 10px 2px rgb(0 0 0 / 10%);
        max-height: 80vh;
        overflow: auto;
       :deep::-webkit-scrollbar {
            width: 8px; /* 滚动条宽度 */
        }
        overscroll-behavior:contain;
        dl{
            padding-bottom: 15px;
            &:nth-last-child(1){padding-bottom: 0}
        }

        dt {
            color: #1a1a1a;
            font-size: calc(var(--global-font-size) * 0.8125);
            padding: 5px 5px 5px 10px;
            border-bottom: 1px solid #f2f2f2;
        }

        dd {
            display: flex;
            align-items: center;
            gap: 10px;
            cursor: pointer;
            padding: 10px;
            &:hover{
                background-color: #f2f2f2;
            }
            img {
                width: 36px;
                height: 36px;
                border-radius: 12px;
            }
            &>div{
                overflow: visible; // 改为visible，让边框能够完整显示
                flex: 1;
                min-width: 0;
            }

            & > span,&>div>div{
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                padding-bottom: 2px;
            }
            .includeInfo{
                color: #737373; font-size: calc(var(--global-font-size) * 0.75); margin-top: 10px;
            }

            :deep(.blue) {
                color: #3988FF;
            }
        }
        .showMore{
            color: #5B6B92;
            font-size: calc(var(--global-font-size) * 0.8125);
            cursor: pointer;
            padding-left: 10px;
            padding-top: 10px;
        }

        .noResult{color: #737373; font-size: calc(var(--global-font-size) * 0.9375); text-align: center; }
    }
    
    // authBadge 组件样式控制
    :deep(.auth-container) {
        max-width: calc(100% - 10px); // 为边框留出空间
        display: inline-flex;
        
        .nickname {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex: 1;
            min-width: 0;
        }
        
        &.user-auth {
            .nickname {
                max-width: none; // 移除固定宽度限制，让flex处理
            }
        }
    }
}

:deep(.el-input__wrapper) {
    background: #eaeaea !important;
    border-radius: 6px !important;
    outline: none !important;
}
:deep(.el-input__inner) {
    height: 32px;
    line-height: 32px;
    padding-top: 0px !important;
    padding-bottom: 0 !important;
    font-size: calc(var(--global-font-size) * 0.8125) !important;
}
:deep(.el-input__inner::placeholder) {
    font-size: calc(var(--global-font-size) * 0.8125) !important;
    line-height: 32px !important;
}
</style>