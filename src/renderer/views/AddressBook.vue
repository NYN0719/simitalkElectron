<template>
  <div class="address-book">
    <div class="main-content">
      <!-- 左侧导航栏 -->
      <div class="sidebar">
        <div class="title">
          <h3 v-show="!isMac">通讯录管理</h3>
        </div>
        <div
          class="nav-item"
          :class="{ active: activeTab === 'all' }"
          @click="activeTab = 'all'"
        >
          全部({{ allContacts.length }})
        </div>
        <div
          class="nav-item"
          :class="{ active: activeTab === 'blacklist' }"
          @click="activeTab = 'blacklist'"
        >
          黑名单({{ blacklistContacts.length }})
        </div>
      </div>

      <!-- 右侧内容区域 -->
      <div class="content">
        <!-- 顶部标题栏 -->
        <div class="top-bar">
          <div class="title" v-show="isMac">通讯录管理</div>
          <div class="search-box">
            <el-input
              v-model="searchKeyword"
              placeholder="支持搜索昵称、备注、CID"
              prefix-icon="Search"
              clearable
            />
          </div>
        </div>
        <!-- 联系人列表 -->
        <div class="contact-list">
          <div class="list-header">
            <div class="checkbox-column">
              <el-checkbox
                class="address-checkbox"
                v-model="selectAll"
                @change="handleSelectAll"
                :indeterminate="isIndeterminate"
              />
            </div>
            <div class="nickname-column">昵称</div>
            <div class="remark-column">备注</div>
            <div class="cid-column">CID</div>
          </div>

          <div
            v-for="contact in filteredContacts"
            :key="contact.id"
            class="contact-item"
            :class="{ selected: contact.selected }"
            @click="contact.selected = !contact.selected"
          >
            <div class="checkbox-column">
              <el-checkbox
                class="address-checkbox"
                v-model="contact.selected"
                @click.stop
              />
            </div>
            <div class="avatar-column">
              <el-avatar :size="32" :src="contact.avatar" shape="square">
                {{ contact.nickname?.charAt(0) || "U" }}
              </el-avatar>
            </div>
            <div class="nickname-column">{{ contact.nickname }}</div>
            <div class="remark-column" @click.stop="focusRemark(contact)">
              <el-input
                :ref="(el) => setItemRef(el, contact)"
                v-if="contact.editRemark"
                :maxlength="18"
                v-model="contact.remark"
                @blur="blurRemark(contact)"
                @keyup.enter="saveRemark(contact)"
                @click.stop
              />
              <span v-else>{{ contact.remark || "-" }}</span>
            </div>
            <div class="cid-column">{{ contact.cid }}</div>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="footer-actions" v-show="selectedCount > 0">
          <div class="selection-info">
            <span>已选择 {{ selectedCount }} 人</span>
            <el-link @click="clearSelection" v-if="selectedCount > 0" style="color: #5E6B8F;">
              取消选择
            </el-link>
          </div>

          <div class="action-buttons">
            <div
              class="btn-item"
              @click="
                handleBlacklistAction(activeTab === 'all' ? 'add' : 'remove')
              "
            >
              <img src="../assets/images/addressBook/black.png" alt="" />
              <span>{{ activeTab === "all" ? "黑名单" : "移出黑名单" }}</span>
            </div>

            <div
              class="btn-item"
              @click="handleDeleteAction"
              v-if="activeTab === 'all'"
            >
              <img src="../assets/images/addressBook/delete.png" alt="" />
              <span>删除</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick,h } from "vue";
import { ElMessage, ElMessageBox, ElCheckbox } from "element-plus";
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import useI18nPath from "@/hook/useI18n";
import useBlack from "@/hook/useBlack";
const { batchAddBlack, batchRemoveBlack } = useBlack();
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;
import { getFriendList as syncFriendListToDB } from "@/common/utils/init";
import { createMessage } from "@/common/plugins/globalMessage";

// 响应式数据
const activeTab = ref("all");
const searchKeyword = ref("");
const selectAll = ref(false);
const isIndeterminate = ref(false);
const remarkInputRef = ref({});

// 联系人数据
const allContacts = ref([]);

const blacklistContacts = ref([]);

// 计算属性
const filteredContacts = computed(() => {
  const contacts = activeTab.value === "all" ? allContacts.value : blacklistContacts.value;

  if (!searchKeyword.value?.trim()) {
    return contacts;
  }

  // 优化：预处理搜索关键词，避免重复转换
  const searchTerm = searchKeyword.value.toLowerCase().trim();
  
  return contacts.filter((contact) => {
    // 优化：添加空值检查并使用可选链操作符
    const nickname = contact.nickname?.toLowerCase() || '';
    const remark = contact.remark?.toLowerCase() || '';
    const cid = contact.cid?.toLowerCase() || '';
    
    return nickname.includes(searchTerm) || 
           remark.includes(searchTerm) || 
           cid.includes(searchTerm);
  });
});

const selectedCount = computed(() => {
  return filteredContacts.value.filter((contact) => contact.selected).length;
});
const setItemRef = (el, item) => {
  remarkInputRef.value[item.id] = el;
};
const focusRemark = (contact) => {
  const copyRemark = contact.remark;
  filteredContacts.value.forEach((contact) => {
    contact.editRemark = false;
  });
  contact.editRemark = true;
  contact.copyRemark = copyRemark;
  nextTick(() => {
    remarkInputRef.value[contact.id]?.focus();
  });
};
const blurRemark = (contact) => {
  contact.editRemark = false;
  contact.remark = contact.copyRemark;
};
const saveRemark = async (contact) => {
  const reData = {
    userId: userInfo.value.id,
    friendUserId: contact.id,
    friendMarkName: contact.remark ? contact.remark : contact.nickname
  };
  contact.remark = contact.remark ? contact.remark : contact.nickname;
  const res = await useAsyncData("userUpdateFriendMarkName", reData);
  if (res.resultCode !== "200") {
    createMessage("保存备注失败");
    return;
  }else{
    createMessage("备注修改成功");
    syncFriendListToDB();
    contact.editRemark = false;
    // 通知主渲染进程更新会话
    ipcRenderer.send("messageToMain", {
      type: "refreshSessionItem",
      data: {
        thirdID: contact.id,
        sessionName: contact.remark ? contact.remark : contact.nickname,
      },
    });
  }
};


const handleSelectAll = (checked) => {
  filteredContacts.value.forEach((contact) => {
    contact.selected = checked;
  });
  updateSelectAllState();
};

const updateSelectAllState = () => {
  const selectedContacts = filteredContacts.value.filter(
    (contact) => contact.selected
  );
  const totalContacts = filteredContacts.value.length;

  if (selectedContacts.length === 0) {
    selectAll.value = false;
    isIndeterminate.value = false;
  } else if (selectedContacts.length === totalContacts) {
    selectAll.value = true;
    isIndeterminate.value = false;
  } else {
    selectAll.value = false;
    isIndeterminate.value = true;
  }
};

const clearSelection = () => {
  filteredContacts.value.forEach((contact) => {
    contact.selected = false;
  });
  selectAll.value = false;
  isIndeterminate.value = false;
};

const handleBlacklistAction = async (type = "add") => {
  const selectedContacts = filteredContacts.value.filter(
    (contact) => contact.selected
  );

  if (selectedContacts.length === 0) {
    createMessage("请先选择要操作的联系人");
    return;
  }

  const userIds = selectedContacts.map((contact) => contact.id);
  if (type === "add") {
    await batchAddBlack(userIds);
  } else {
    await batchRemoveBlack(userIds);
  }
  setTimeout(() => {
    initGetList();
  }, 50);
  clearSelection();
};

const handleDeleteAction = async () => {
  const selectedContacts = filteredContacts.value.filter(
    (contact) => contact.selected
  );

  if (selectedContacts.length === 0) {
    createMessage("请先选择要操作的联系人");
    return;
  }
  const checkboxStateExit = ref(true); // 使用响应式变量
  await ElMessageBox.confirm('', `确定要删除选中的 ${selectedContacts.length} 个联系人吗？此操作不可恢复！`, {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      showClose: false,
      center: true,
      customClass: "group-name-confirm-dialogFriendList",
      lockScroll: false,
      modal: true,
      distinguishCancelAndClose: true,
      dangerouslyUseHTMLString: false,
      message: () => h('div', { 
        style: 'display:flex;flex-direction:column;align-items:flex-start;width:100%;max-width:400px;' 
      }, [
        h(ElCheckbox, { 
          modelValue: checkboxStateExit.value, 
          'onUpdate:modelValue': (val) => (checkboxStateExit.value = val),
          style: '--el-checkbox-border-radius: 50%;'
        }, () => h('span', { 
          style: 'line-height:1.5;word-wrap:break-word;white-space:normal;' 
        }, '清理聊天记录同时删除本地图片/视频/文件'))
      ])
    }
  ).then(async () => {
    const friendUserIds = selectedContacts.map((contact) => contact.id)
    const reData = {
        userId: userInfo.value.id,
        friendUserIds: friendUserIds,
      };
    await useAsyncData("batchDeleteFriend", reData);
     // 清空记录
     if (checkboxStateExit.value) {
      ipcRenderer.send("messageToMain", {
        type: "batchClearFriendAndHistory",
        data: {
          friendUserIds: friendUserIds,
        },
      });
    }
    createMessage("删除成功");
    clearSelection();
    await syncFriendListToDB()
    setTimeout(() => {
    getAllFriendList()
      ipcRenderer.send("messageToMain", {
          type: "refreshAddressBook",
        });
    }, 50);
   
  }).catch(() => {
    // 用户取消操作
  });
   
};
const getBlackList = async () => {
  try {
    const params = { userId: userInfo.value.id };
    const data = await useAsyncData("blackList", params);
    const blackListData = data?.content?.data;
    
    // 优化：添加数据验证和错误处理
    if (Array.isArray(blackListData) && blackListData.length > 0) {
      const contacts = blackListData
        .flatMap((e) => Array.isArray(e?.data) ? e.data : [])
        .map((friend) => genFriendData(friend))
        .filter(contact => contact !== null);
      
      blacklistContacts.value = contacts;
    } else {
      blacklistContacts.value = [];
    }
  } catch (error) {
    console.error('获取黑名单失败:', error);
    blacklistContacts.value = [];
  }
};

watch(
  () => activeTab.value,
  () => {
    if (activeTab.value === "blacklist") {
      getBlackList();
    } else {
      getAllFriendList();
    }
    clearSelection();
  }
);
const isMac = ref(false);
const genFriendData = (friend) => {
  return {
    id: friend.userId,
    nickname: friend.userNick,
    remark: friend.markName,
    cid: friend.userName,
    avatar: friend.userHeadUrl,
    selected: false,
    editRemark: false,
  };
};
const getAllFriendList = async () => {
  try {
    const reData = {
      userId: userInfo.value.id,
    }
    const data = await useAsyncData('userFiendList', reData)
    const friendData = data?.content?.data || []
    const friendListData = friendData.flatMap((e) => Array.isArray(e?.data) ? e.data : [])

    if (Array.isArray(friendListData) && friendListData.length > 0) {
      const result = [];
      for (let i = 0; i < friendListData.length; i++) {
        const item = friendListData[i];
        if (!item || item.notActive === 1) {
          continue;
        }
        const contact = genFriendData(item);
        if (contact !== null) {
          result.push(contact);
        }
      }
      allContacts.value = result;
    } else {
      // 处理空数据情况
      allContacts.value = [];
    }
  } catch (error) {
    console.error("加载联系人数据失败:", error);
    allContacts.value = [];
  }
};
const initGetList = async () => {
  getAllFriendList();
  getBlackList();
};
const userInfo = ref(null);
// 生命周期
onMounted(async () => {
  userInfo.value = await getUserInfo();
  initGetList();
  const systemInfo = await ipcRenderer.invoke("get-system-info");
  if (systemInfo.osName !== "macOS") {
    isMac.value = false;
  } else {
    isMac.value = true;
  }
});
</script>

<style scoped lang="less">
.address-book {
  height: 100vh;
  background-color: #f5f5f5;
  display: flex;
  flex-direction: column;

  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;

    .sidebar {
      width: 240px;
      background-color: #ededed;
      padding: 0;
      .title {
        height: 48px;
        line-height: 48px;
        font-size: 16px;
        padding-left: 20px;
        font-weight: 600;
        color: #333;
        app-region: drag;
      }
      .nav-item {
        padding: 16px 20px;
        cursor: pointer;
        color: #666;
        font-size: 14px;
        transition: all 0.2s;
        // border-bottom: 1px solid #e0e0e0;

        &:hover {
          background-color: #e8e8e8;
        }

        &.active {
          background-color: #e1e1e1;
          color: #333;
          font-weight: 500;
        }
      }
    }

    .content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: #fff;
      .top-bar {
        height: 48px;
        background-color: #fff;
        // border-bottom: 1px solid #e0e0e0;
        display: flex;
        align-items: center;
        padding: 0 20px;
        color: #000;
        justify-content: space-between;
        app-region: drag;
        .title {
          font-size: 18px;
          font-weight: 600;
          color: #333;
        }

        .search-box {
          width: 300px;
          app-region: no-drag;
          :deep(.el-input__wrapper) {
            background-color: #eaeaea;
            border: none;
            box-shadow: none;
          }
        }
      }
      .address-checkbox {
        margin: 6px 5px 0 5px;
        :deep(.el-checkbox__inner) {
          width: 20px;
          height: 20px;
          border-radius: 20px !important;
          // 取消原本动画
          transition: all 0s !important;
          &::after {
            // 取消原本动画
            transition: all 0s !important;
          }
        }
      }
      .contact-list {
        flex: 1;
        overflow-y: auto;

        .list-header {
          display: flex;
          align-items: center;
          padding: 3px 20px;
          // background-color: #fafafa;
          border-bottom: 1px solid #ededed;
          font-weight: 500;
          color: #666;
          font-size: 14px;
          position: sticky;
          top: 0;
          background-color: #fff;
          z-index: 10;

          .checkbox-column {
            width: 50px;
            display: flex;
            justify-content: center;
          }

          .nickname-column {
            width: 200px;
            margin-left: 10px;
            color: #000;
          }

          .remark-column {
            flex: 1;
            margin-left: 70px;
            color: #000;
          }

          .cid-column {
            width: 150px;
            color: #000;
          }
        }

        .contact-item {
          display: flex;
          align-items: center;
          padding: 12px 20px;
          transition: background-color 0.2s;
          position: relative;
          
          // 使用伪元素创建从昵称开始的连续边框
          &::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 90px; // 复选框(50px) + 头像(40px)
            right: 0;
            height: 1px;
            background-color: #f0f0f0;
          }

          &:hover {
            background-color: #f9f9f9;
          }

          &.selected {
            background-color: #f2f2f2 !important;
          }

          .checkbox-column {
            width: 50px;
            display: flex;
            justify-content: center;
          }

          .avatar-column {
            width: 40px;
            margin-left: 10px;

            .el-avatar {
              background-color: #ddd;
              color: #666;
              font-size: 14px;
            }
          }

          .nickname-column {
            width: 200px;
            margin-left: 10px;
            font-weight: 500;
            color: #000;
          }

          .remark-column {
            flex: 1;
            margin-left: 20px;
            color: #000;
          }

          .cid-column {
            width: 150px;
            color: #000;
            font-family: monospace;
            font-size: 13px;
          }
        }
      }

      .footer-actions {
        height: 150px;
        background-color: #ededed;
        border-top: 1px solid #e0e0e0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 20px;
        .selection-info {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #000;
          font-size: 14px;
          align-self: end;
          margin-bottom: 30px;
        }

        .action-buttons {
          display: flex;

          .btn-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 58px;
            margin: 10px 13px;
            cursor: pointer;
            font-size: 14px;
            color: #191919;
            img {
              width: 36px;
              height: 36px;
              padding: 10px;
              border-radius: 50%;
              background: #fff;
              margin-bottom: 10px;
            }
          }
        }
      }
    }
  }
}
</style>
