<script setup>
import { ref, computed, nextTick } from "vue";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
import CommonAvatarImage from "./commonAvatarImage.vue"
import authBadge from "./authBadge.vue"
import {MESSAGE_TYPE} from "../constants/index";
import { messageIdGenerator } from "@/common/utils/encrypt";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;

const searkey = ref(""); // 搜索
const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);

import { getGroupList } from "@/common/utils/init";
import { createMessage } from "@/common/plugins/globalMessage";

// 获取好友列表
const initFriendList = async () => {
  try {
    const fiendListObj = await window.api.getFriendListOriginal();
    if (fiendListObj && fiendListObj.length > 0) {
      // 显示所有通讯录的人，不需要任何过滤
      fiendListObj.forEach((ele) => {
        ele.data = ele.data.map((item) => ({
          ...item,
          checkBox: false,
          disAble: false,
        }));
      });
      friendList.value = fiendListObj;
    } else {
    }
  } catch (error) {
    console.error('❌ 初始化好友列表失败:', error);
  }
};
initFriendList()
const props = defineProps({
  startGroupChatShow: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:startGroupChatShow", "changeNewSession"]);

// 监听对话框显示状态，加载通讯录数据



const cancle = async () => {
  // 清空选中列表
  selectList.value = [];
  emit("update:startGroupChatShow", false);
};

// 点击复选框
function checkChange(val, i) {
  
  // 切换选中状态
  const isSelected = selectList.value.some(item => item.userId === val.userId);
  
  if (isSelected) {
    // 如果已选中，则移除
    selectList.value = selectList.value.filter(item => item.userId !== val.userId);
  } else {
    // 如果未选中，则添加
    selectList.value.push(val);
  }

}

// 点击删除右侧取消选中
function deleSelectFriend(data, i) {
  selectList.value = selectList.value.filter((_, index) => index !== i);
}

// 过滤好友列表
const filteredList = computed(() => {
  
  const searchKeyLower = (searkey.value || "").toLowerCase();
  const filterData = (data) => {
    return data
      .map((ele) => {
        // 从 selectList 中获取当前选中状态
        const isSelected = selectList.value.some(
          (selected) => selected.userId === ele.userId
        );
        return {
          ...ele,
          checkBox: isSelected
        };
      })
      .filter((item) => {
        if (searchKeyLower === "") return true;
        const markName = (item.markName || "").toLowerCase();
        const userMarkName = (item.userMarkName || "").toLowerCase();
        const userNick = (item.userNick || "").toLowerCase();
        const userName = (item.userName || "").toLowerCase();
        return (
          markName.includes(searchKeyLower) ||
          userMarkName.includes(searchKeyLower) ||
          userNick.includes(searchKeyLower) ||
          userName.includes(searchKeyLower)
        );
      });
  };
  return friendList.value
    .map((item) => {
      const filteredData = filterData(item.data);
      return {
        ...item,
        data: filteredData,
      };
    })
    .filter((item) => item.data.length > 0);
});

// 创建群聊
const submit = async () => {
  if (selectList.value.length === 0) {
    createMessage(getI18nPath('pleaseSelectFriends'));
    return;
  }
  
  loading.value = true;
  let isCreateGroup = false;
  
  try {
    const userInfo = await getUserInfo();
    const selectListCopy = JSON.parse(JSON.stringify(selectList.value)); // 深拷贝选中的好友
    
    const obj = {
      groupUserId: userInfo.id, // 群主id
      groupManage: 1, //1:公开群，0：私密群，2：匿名群，默认1
      groupName:
        userInfo.userNick +
        "、" +
        selectListCopy
          .map((item) => item.userNick)
          .join("、"),
      userIdList: selectListCopy.map(
        (item) => item.userId
      ),
    };
    
    const respones = await useAsyncData("create", obj);
    if (respones.resultCode == 200) {
      isCreateGroup = true;
      await sendMsg(respones.content.groupInfo);
      loading.value = false;
      emit('changeNewSession', respones.content.groupInfo)
      emit('update:startGroupChatShow', false);
      // 在关闭窗口后显示成功提示
      setTimeout(() => {
        createMessage(getI18nPath('creatChatSuces'));
      }, 100);
    }
  } catch (error) {
    console.log(error)
    createMessage(getI18nPath('creatChatFail'))
    loading.value = false;
  }
  
  if (!isCreateGroup) {
    cancle();
  }
};

const sendMsg = async (obj) => {
  const thirdID = obj.id;
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 1,
    sessionPic: obj.groupHeadUrl,
    sessionName: obj.groupName,
    sessionContent: "",
    sessionTime: new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };
  chatStore.setNavInd(1);

  await ipcRenderer.invoke("syncInsertOrReplaceSessionToTable", sessionItem); 
  await getGroupList();
  const nowGroup = await window.api.getGroupByGroupId(thirdID)
  chatStore.setNowGroup(nowGroup);
};
</script>

<template>
  <div class="friendBox startGroupChat">
    <el-dialog
      :model-value="startGroupChatShow"
      width="600px"
      center
      style="border-radius: 15px"
      :show-close="false"
      :close-on-click-modal="false"
      @close="cancle"
    >
      <div class="content" v-loading="loading">
        <div class="contentFrientList">
          <el-input v-model="searkey" :placeholder="getI18nPath('search')">
            <template #prefix>
              <el-icon class="search-icon">
                <Search />
              </el-icon>
            </template>
          </el-input>
          <div class="frientListArr">
            <div class="contentList" v-for="(item, index) in filteredList" :key="index">
              <div
                v-for="(data, i) in item.data"
                :key="i"
                class="contentListItem"
                @click="data.disAble ? null : (data.checkBox = !data.checkBox, checkChange(data, i))"
              >
                <div class="checkBox">
                  <el-checkbox
                    :model-value="data.checkBox"
                    size="default"
                    @change="checkChange(data, i)"
                    :disabled="data.disAble"
                    @click.stop
                  >
                    <div class="header-box">
                      <CommonAvatarImage
                        class="header"
                        :url="data.userHeadUrl"
                        :name="`user-${data.userId}`"
                        style="width: 100%; height: 100%;border-radius: 12px;"
                      />
                    </div>
                    <authBadge 
                      :nickname="data.markName || data.userMarkName || data.userNick"
                      :user-id="data.userId"
                      type="user"
                    />
                  </el-checkbox>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="selectFriient">
          <div class="selectTitle">{{ getI18nPath('choseFriend') }}</div>
          <div class="frientListArr">
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem"
            >
              <div class="header-box">
                <CommonAvatarImage
                  class="header"
                  :url="data.userHeadUrl"
                  :name="`user-${data.userId}`"
                  style="width: 100%; height: 100%"
                />
              </div>
              <authBadge 
                :nickname="data.markName || data.userMarkName || data.userNick"
                :user-id="data.userId"
                type="user"
              />
              <div class="deleicon" @click="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
          <span slot="footer" class="dialog-footer">
            <el-button @click="cancle" :disabled="loading" class="cancel-btn">{{ getI18nPath('cancel') }}</el-button>
            <el-button
              type="primary"
              @click="submit"
              :disabled="selectList.length == 0 || loading"
              >{{ getI18nPath('confirm') }}</el-button>
          </span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="less">
.friendBox {
  border-radius: 12px;
}

.content {
  display: flex;
  height: 500px;
}

.contentFrientList {
  width: 45%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
  display: flex;
  flex-direction: column;
  padding: 30px 15px 30px 15px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.el-button {
  width: 95%;
}

.contentList {
  img {
    width: 30px;
    height: 30px;
    border-radius: 20px;
  }
}

.header-box {
  width: 36px;
  height: 36px;
  margin-right: 4px;
}

.header {
  border-radius: 12px;
  margin-bottom: 12px;
}

.contentListItem {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow: hidden;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background-color 0.2s ease;
  cursor: pointer;

  &:hover {
    background-color: #eaeaea;
  }

  span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: inline-block;
    max-width: 165px;
    flex: 1;
    margin-left: 10px;
    color: #000;
  }

  :deep(.auth-container) {
    max-width: 165px;
    margin-left: 5px;
    display: inline-flex !important;
    width: auto !important;
    
    .nickname {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
  width: 100%;
}

.frientListArr {
  flex: 1;
  overflow-x: hidden;
  overflow-y: auto;
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  padding: 30px 20px 20px 20px;
  border-radius: 0px 12px 12px 0;

  .selectTitle {
    padding-bottom: 20px;
    color: #000;
  }

  .frientListArr {
    height: 150px;
    overflow-x: hidden;
    overflow-y: auto;
  }
  
  .header {
    border-radius: 12px;
  }

  .deleicon {
    margin-left: auto;
    cursor: pointer;
    color: #909399;
    padding: 4px;
    border-radius: 50%;
    transition: background-color 0.1s;
    
    &:hover {
      background-color: rgba(0, 0, 0, 0.1);
      color: #F56C6C;
    }
  }
}

:deep(.el-checkbox__label) {
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}

:deep(.el-checkbox__inner) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  border: 1px solid #666;
}

:deep(.el-checkbox.is-disabled .el-checkbox__inner) {
  background-color: #409EFF !important;
  border-color: #409EFF !important;
  color: #fff !important;
  opacity: 0.6 !important;
}

:deep(.el-checkbox.is-disabled .el-checkbox__inner::after) {
  border-color: #fff !important;
}

:deep(.el-checkbox.is-disabled .el-checkbox__label) {
  color: #999 !important;
  cursor: not-allowed !important;
}
</style>

<style>
.startGroupChat .el-dialog {
  background-color: #f7f7f7;
  padding: 0;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
  margin-bottom: 12px;
}

.header-box .el-image {
  border-radius: 20px;
  object-fit: cover;
}

.startGroupChat .el-loading-mask {
  background-color: #f7f7f7 !important;
  border-radius: 12px 12px 0 0;
}

.startGroupChat .el-dialog__header {
  padding: 0 !important;
  margin: 0 !important;
}

.startGroupChat {
  --el-dialog-bg-color: #f7f7f7 !important;
}

.startGroupChat :deep(.el-dialog) {
  background: #c8c8c8 !important;
  padding: 0;
}

.startGroupChat :deep(.el-dialog__header) {
  padding: 0 !important;
  margin: 0 !important;
}

:deep(.el-input__wrapper) {
  border-radius: 15px !important;
}

.startGroupChat .el-dialog .el-dialog__header {
  padding: 0 !important;
  margin: 0 !important;
}

.search-icon {
  color: #909399;
  font-size: 16px;
}
</style>