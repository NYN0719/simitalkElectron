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
                        <search/>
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
                    <dd v-for="friend in friendList">
                        <img :src="friend.userHeadUrl" />
                        <span>{{friend.userNick}}</span>
                    </dd>
                </dl>
                <dl>
                    <dt>群聊</dt>
                    <dd v-for="group in groupList">
                        <img :src="group.groupHeadUrl" />
                        <span>{{group.groupName}}</span>
                    </dd>
                </dl>
                <dl>
                    <dt>聊天记录</dt>
                </dl>
            </div>
        </div>

    </div>

</template>

<script setup>
import {onMounted, ref} from "vue";
import {debounce} from "@/common/utils";
import {getState} from "@/store";

const inputRef = ref(null);
const searchText = ref('');
const resultVisible = ref(true);
const friendList = ref([]);
const groupList = ref([]);

onMounted(()=>{
    initFriendList();
    initGroupList();
})

const search = debounce(()=>{
    if(!searchText.value) return;
    if(friendList.value.length === 0 ) initFriendList();
    if(groupList.value.length === 0) initGroupList();
    console.log(searchText.value)
},1000)

async function initFriendList(){
    const stateList = await getState('fiendList');
    friendList.value = stateList.reduce((p,c,index)=>{
        return p.concat(c.data);
    },[])
}

async function initGroupList(){
    const stateList = await getState('groupList');
    groupList.value = stateList.reduce((p,c,index)=>{
        return p.concat(c.data);
    },[])
}

function searchInputFocus(){
    resultVisible.value = true;
}

function clearInput(e){
    searchText.value = '';
    resultVisible.value = false;
    inputRef.value?.blur();
    friendList.value = [];
    groupList.value = [];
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

    .search-close{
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

        dt{
            color: #737373; font-size: 14px; padding: 5px; border-bottom: 1px solid #ccc;
        }
        dd{
            display: flex; align-items: center; gap: 10px; margin: 10px 0;
            img{width: 40px; height: 40px; border-radius: 5px;}
            span{white-space: nowrap; overflow: hidden; text-overflow: ellipsis;}
        }
    }
}

:deep(.el-input__wrapper) {
    background: #eaeaea !important;
    border-radius: 6px !important;
    outline: none !important;
}
</style>