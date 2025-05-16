<template>
    <div class="searchContain">
        <div>
            <el-input
                v-model="searchText"
                class="sidebar-top-search"
                placeholder="搜索"
                @focus="searchInputFocus"
                ref="inputRef"
                @keyup="search"
            >
                <template #prefix>
                    <el-icon class="el-input__icon">
                        <Search/>
                    </el-icon>
                </template>
                <template #suffix>
                    <el-icon v-if="resultVisible" class="search-close" @click.stop="clearInput">
                        <close/>
                    </el-icon>
                </template>
            </el-input>
            <div class="searchResults" v-if="resultVisible">
                <dl>
                    <dt>联系人</dt>
                    <dd v-for="friend in filteredFriendList">
                        <img :src="friend.userHeadUrl"/>
                        <span v-html="getColorText(friend.userNick,friend.highLigh)"/>
                    </dd>
                    <div v-if="filteredFriendList.length>3">查看全部({{filteredFriendList.length}})</div>
                </dl>
                <dl>
                    <dt>群聊</dt>
                    <dd v-for="group in filteredGroupList.slice(0,3)">
                        <img :src="group.groupHeadUrl"/>
                        <span v-html="getColorText(group.groupName,group.highLigh)"/>
                    </dd>
                    <div class="showMore" v-if="filteredGroupList.length>3">查看全部({{filteredGroupList.length}})</div>
                </dl>
                <dl>
                    <dt>聊天记录</dt>
                </dl>
            </div>
        </div>

    </div>

</template>

<script setup>
import {computed, onMounted, ref} from "vue";
import {debounce} from "@/common/utils";
import {getState} from "@/store";
import {pinyin} from 'pinyin-pro';

const inputRef = ref(null);
const searchText = ref('z');
const resultVisible = ref(true);
const friendList = ref([]);
const groupList = ref([]);
const { ipcRenderer } = window.electron

onMounted(() => {
    initFriendList();
    initGroupList();

    ipcRenderer.on("searchGroupUserResult",(event,data)=>{
        console.log("searchGroupUserResult",data)
    })
})

const filteredFriendList = computed(() => {
    return friendList.value.filter(item => {
        let searchIndex = item.userNick.indexOf(searchText.value);
        if (searchIndex > -1) {
            item.highLigh = {start: searchIndex, length: searchText.value.length};
            return true;
        }
        if (item.pinYin) {
            let string = searchText.value;
            let searchLength = 0;
            let prevMatch = -1;
            for (let i = 0; i < item.pinYin.length; i++) {
                if(prevMatch>-1 && i>prevMatch+1) break;
                if (string.startsWith(item.pinYin[i])) {
                    if (searchIndex === -1) searchIndex = i;
                    searchLength += 1;
                    string = string.replace(item.pinYin[i], "");
                    prevMatch = i;
                    if(string === "") break;
                }else if(item.pinYin[i].startsWith(string)){
                    if (searchIndex === -1) searchIndex = i;
                    searchLength += 1;
                    break;
                }
            }
            if(searchIndex>-1){
                item.highLigh = {start: searchIndex, length: searchLength};
                return true;
            }
        }
        return false;
    })
})

const filteredGroupList = computed(() => {
    const notmatchIds = [];
    const filterList = groupList.value.filter(item => {
        let searchIndex = item.groupName.indexOf(searchText.value);
        if (searchIndex > -1) {
            item.highLigh = {start: searchIndex, length: searchText.value.length};
            return true;
        }
        if (item.pinYin) {
            let string = searchText.value;
            let searchLength = 0;
            let prevMatch = -1;
            for (let i = 0; i < item.pinYin.length; i++) {
                if(prevMatch>-1 && i>prevMatch+1) break;
                if (string.startsWith(item.pinYin[i])) {
                    if (searchIndex === -1) searchIndex = i;
                    searchLength += 1;
                    string = string.replace(item.pinYin[i], "");
                    prevMatch = i;
                    if(string === "") break;
                }else if(item.pinYin[i].startsWith(string)){
                    if (searchIndex === -1) searchIndex = i;
                    searchLength += 1;
                    break;
                }
            }
            if(searchIndex>-1){
                item.highLigh = {start: searchIndex, length: searchLength};
                return true;
            }
        }
        notmatchIds.push(item.id)
        return false;
    })
    if(notmatchIds.length) ipcRenderer.send("searchGroupUsers", {
        text:searchText.value,
        groupIds: notmatchIds
    });
    return filterList;
})

const search = debounce(() => {
    if (!searchText.value) return;
    if (friendList.value.length === 0) initFriendList();
    if (groupList.value.length === 0) initGroupList();


}, 1000)

async function initFriendList() {
    const stateList = await getState('fiendList');
    friendList.value = stateList.reduce((p, c, index) => {
        c.data.forEach(item => {
            if(item.userNick) item.pinYin = pinyin(item.userNick, {toneType: 'none', type: 'array'});
        })
        return p.concat(c.data);
    }, [])
}

async function initGroupList() {
    const stateList = await getState('groupList');
    groupList.value = stateList.reduce((p, c, index) => {
        c.data.forEach(item => {
            item.pinYin = pinyin(item.groupName, {toneType: 'none', type: 'array'});
        })
        return p.concat(c.data);
    }, [])
}

function searchInputFocus() {
    resultVisible.value = true;
}

function clearInput(e) {
    searchText.value = '';
    resultVisible.value = false;
    inputRef.value?.blur();
    friendList.value = [];
    groupList.value = [];
}

function getColorText(text,highLigh) {
    if (!searchText.value) return text;
    const prev = text.substring(0,highLigh.start);
    const match = text.substring(highLigh.start,highLigh.start+highLigh.length);
    const after = text.substring(highLigh.start+highLigh.length)
    return `${prev}<span class='green'>${match}</span>${after}`
}

</script>

<style scoped lang="less">
.searchContain {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 15px;
    box-sizing: border-box;
    position: sticky;
    top: 0;
    z-index: 1;
    background: #fff;

    & > div {
        width: 100%;
        position: relative;
    }

    .search-close {
        cursor: pointer;
    }

    .searchResults {
        position: absolute;
        border: 1px solid #ccc;
        width: 100%;
        background: #FFF;
        padding: 10px;
        box-sizing: border-box;
        border-radius: 5px;
        box-shadow: 0 0 2px 2px rgb(0 0 0 / 10%);
        max-height: 80vh;
        overflow: auto;

        dt {
            color: #737373;
            font-size: 14px;
            padding: 5px;
            border-bottom: 1px solid #ccc;
        }

        dd {
            display: flex;
            align-items: center;
            gap: 10px;
            margin: 10px 0;

            img {
                width: 40px;
                height: 40px;
                border-radius: 5px;
            }

            & > span {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            :deep {
                .green {
                    color: #00dc82;
                }
            }
        }
        .showMore{
            color: blue;
        }
    }
}

:deep(.el-input__wrapper) {
    background: #eaeaea !important;
    border-radius: 6px !important;
    outline: none !important;
}
</style>