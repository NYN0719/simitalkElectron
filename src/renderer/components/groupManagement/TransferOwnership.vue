<template>
  <div class="transfer-ownership">
    <div class="container">
      <p class="title">{{ getI18nPath('introduction') }}</p>
    </div>
    <div class="action-container">
      <span class="btn" :class="{ disabled: !selectedUser }" @click="handleTransfer">
        {{ getI18nPath('transferBtn') }}
      </span>
    </div>
    
    <div class="user-container">
      <div class="search-container">
      <el-input
        v-model="searchKeyword"
        :placeholder="getI18nPath('search')"
        clearable
        prefix-icon="Search"
      />
    </div>
      <div class="user-list" v-custom-scroll>
        <RecycleScroller 
          class="scroller" 
          :items="filteredUserList" 
          :item-size="70" 
          key-field="userId" 
          :buffer="200"
          :prerender="10" 
          v-slot="{ item }"
        >
          <div 
            class="user-item" 
            :class="{ selected: selectedUser?.userId === item.userId }"
            :key="item.userId"
            @click="handleSelectUser(item)"
          >
            <div class="radio-icon">
              <el-radio :model-value="selectedUser?.userId" :value="item.userId" />
            </div>
            <div class="user-info">
              <CommonAvatarImage class="user-avatar" :url="item.userHeadUrl" :name="`user-${item.userId}`" />
              <div class="user-detail">
                <div>
                  <authBadge 
                    :nickname="item.markName || item.nickName || item.userNick"
                    :user-id="item.userId"
                    type="user"
                    :border-radius="4"
                    custom-padding="1px 2px"
                    :icon-size="12"
                    class="chat-item-auth-badge"
                  />
                </div>
                
                <span class="user-role" v-if="item.isDeputyGroupMaster">{{ getI18nPath('deputyMaster') }}</span>
              </div>
            </div>
          </div>
        </RecycleScroller>
      </div>
    </div>
    
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { onMounted, ref, computed } from "vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import { ElMessageBox } from "element-plus";
import { createMessage } from "@/common/plugins/globalMessage";
import { RecycleScroller } from "vue-virtual-scroller";
import authBadge from "@/components/authBadge.vue";

const { ipcRenderer } = window.electron;
const { getI18nPath, code2Translate } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  groupId: {
    type: String,
    required: true
  }
});

const searchKeyword = ref('');
const groupUserList = ref([]);
const selectedUser = ref(null);

const filteredUserList = computed(() => {
  const keyword = searchKeyword.value.toLowerCase().trim();
  if (!keyword) {
    return groupUserList.value;
  }
  return groupUserList.value.filter(user => {
    const markName = (user.markName || user.userMarkName || '').toLowerCase();
    const userNick = (user.userNick || '').toLowerCase();
    const userName = (user.userName || '').toLowerCase();
    return markName.includes(keyword) || userNick.includes(keyword) || userName.includes(keyword);
  });
});

const getGroupUserList = async () => {
  const userInfo = await getUserInfo();
  const res = await ipcRenderer.invoke("getGroupAllUsersByGroupId", props.groupId);
  // 过滤掉当前群主（自己），只显示其他群成员
  groupUserList.value = res.filter(e => !e.isGroupMaster && e.userId !== userInfo.id);
};

const handleSelectUser = (user) => {
  if (selectedUser.value?.userId === user.userId) {
    selectedUser.value = null;
  } else {
    selectedUser.value = user;
  }
};

const handleTransfer = async () => {
  if (!selectedUser.value) return;
  
  const userName = selectedUser.value.markName || selectedUser.value.userMarkName || selectedUser.value.userNick;
  const msg = getI18nPath("transferConfirmTips",{userName});
  
  ElMessageBox.confirm(msg, {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    center: true,
    customClass: "group-name-confirm-dialogFriendList",
    lockScroll: false,
    modal: true,
    distinguishCancelAndClose: true,
    dangerouslyUseHTMLString: false,
    showClose: false,
  }).then(async () => {
    // const userInfo = await getUserInfo();
    if(selectedUser.value.userWordsState === 1){
      await useAsyncData('updateUserWordsState', {
        groupId: props.groupId,
        userIdList: filteredUserList.value.filter(item=> item.userWordsState ===1 && item.userId != selectedUser.value.userId).map(item=> item.userId)
      })
    }
    const res = await useAsyncData('transferGroup', {
      groupId: props.groupId,
      targetUserId: selectedUser.value.userId
    });
    
    if (res?.resultCode == 200) {
      createMessage(getI18nPath('transferSuccess'));
      // ipcRenderer.send("messageToMain", {
      //   type: "refreshGroupDetail",
      // });
      
      setTimeout(() => {
        window.close();
      }, 2000);
    } else {
      createMessage(code2Translate(res?.resultCode));
    }
  });
};

onMounted(() => {
  getGroupUserList();
});
</script>

<style scoped lang="less">
.transfer-ownership {
  min-height: 400px;
  font-size: 14px;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 60px);

  .container {
    padding: 5px 20px;
    .title {
      font-size: 14px;
      margin-bottom: 10px;
      line-height: 20px;
      &.warning {
        color: #FF4D4F;
      }
    }
  }

  .search-container {
    padding: 15px 10px 15px;
  }

  .user-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    margin: 0 20px;
    background: #F7F7F7;
    border-radius: 10px;
    overflow: hidden;

    .user-list {
      flex: 1;
      height: calc(100vh - 350px);
      overflow-y: auto;
      padding: 0 10px;

      // 滚动条样式
      &::-webkit-scrollbar {
        width: 6px;
      }

      &::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 3px;
      }

      &::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 3px;

        &:hover {
          background: #a8a8a8;
        }
      }

      .user-item {
        display: flex;
        align-items: center;
        padding: 10px;
        cursor: pointer;
        border-radius: 6px;
        transition: all 0.2s;

        &.selected {
          .user-name {
            color: #FFF!important;
          }
          .user-role {
            color: #FFF!important;
          }
        }

        .radio-icon {
          margin-right: 12px;
          flex-shrink: 0;

          :deep(.el-radio) {
            margin-right: 0;

            .el-radio__input {
              .el-radio__inner {
                width: 20px;
                height: 20px;
                border: 1px solid #b0b0b0;

                &::after {
                  width: 8px;
                  height: 8px;
                }
              }
            }

            .el-radio__label {
              display: none;
            }
          }
        }

        .user-info {
          flex: 1;
          display: flex;
          align-items: center;

          .user-avatar {
            width: 36px;
            height: 36px;
            border-radius: 12px;
            flex-shrink: 0;
            margin-right: 12px;
          }

          .user-detail {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;

            .user-name {
              font-size: 14px;
              color: #333;
              font-weight: 500;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              line-height: normal;
            }

            .user-role {
              font-size: 12px;
              color: #999;
              margin-top: 2px;
            }
          }
        }
      }
    }
  }

  .action-container {
    padding: 15px 20px;
    display: flex;
    justify-content: flex-end;

    .btn {
      font-size: 14px;
      color: #fff;
      background: #1890FF;
      border-radius: 6px;
      padding: 10px 20px;
      cursor: pointer;

      &:hover {
        background: #40a9ff;
      }

      &.disabled {
        background: #d9d9d9;
        cursor: not-allowed;
        &:hover {
          background: #d9d9d9;
        }
      }
    }
  }
}

:deep{
  .vue-recycle-scroller{
    height: 100%;
    overflow-y: auto;
  }
}
</style>
