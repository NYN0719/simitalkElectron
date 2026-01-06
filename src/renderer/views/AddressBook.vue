<template>
  <div class="address-book">
    <div class="main-content">
      <!-- 左侧导航栏 -->
      <div class="sidebar">
        <div class="title">
          <h3 v-show="!isMac">{{ getI18nPath("addressBook") }}</h3>
        </div>
        <div
          class="nav-item"
          :class="{ active: activeTab === 'all' }"
          @click="activeTab = 'all'"
        >
          {{ getI18nPath("all") }} ({{ allContacts.length }})
        </div>
        <div
          class="nav-item"
          :class="{ active: activeTab === 'blacklist' }"
          @click="activeTab = 'blacklist'"
        >
          {{ getI18nPath("blacklist") }} ({{ blacklistContacts.length }})
        </div>
        <div class="tags-section">
          <div
            class="nav-item tags-header"
            :class="{ active: activeTab === 'tags' }"
            @click="toggleTagsSection"
          >
            <span>{{ getI18nPath("tags") }}</span>
            <el-icon 
              class="expand-icon" 
              :class="{ expanded: isTagsExpanded }"
            >
              <ArrowDown />
            </el-icon>
          </div>
          
          <div class="tags-list" v-show="isTagsExpanded">
            <!-- 无标签 -->
            <div
              class="tag-item"
              :class="{ active: activeTab === 'tags' && selectedTag === null }"
              @click="selectTag(null)"
            >
              {{ getI18nPath("noTag") }} ({{ getUntaggedCount() }})
            </div>
            
            <!-- 标签列表 -->
            <div
              v-for="tag in tags"
              :key="tag.id"
              class="tag-item"
              :class="{ active: activeTab === 'tags' && selectedTag === tag.id }"
              @click="selectTag(tag.id)"
              @contextmenu="showTagContextMenu($event, tag)"
            >
              <div class="tag-content">
                <!-- 编辑状态 -->
                <el-input
                  v-if="tag.editMode"
                  :ref="(el) => setTagInputRef(el, tag)"
                  v-model.trim="tag.editName"
                  size="small"
                  @blur="cancelTagRename(tag)"
                  @keyup.enter="confirmTagRename(tag)"
                  @keyup.esc="cancelTagRename(tag)"
                  @click.stop
                  maxlength="20"
                  show-word-limit
                />
                <!-- 显示状态 -->
                <span v-else>{{ tag.labelName }} ({{ tag.userFriendIdList.length }})</span>
              </div>
              <!-- <el-icon class="delete-tag-icon" @click="deleteTag(tag.id)"><Close /></el-icon> -->
            </div>
            
            <!-- 新建标签 -->
            <div class="new-tag-section">
              <div
                v-if="!showNewTagInput"
                class="new-tag-button"
                @click="showNewTagInput = true"
              >
                <el-icon><Plus /></el-icon>
                {{ getI18nPath("newTag") }}
              </div>
              
              <div v-else class="new-tag-input">
                <el-input
                  v-model="newTagName"
                  :placeholder="getI18nPath('inputTagName')"
                  size="small"
                  @keyup.enter="createTag"
                  @blur="cancelNewTag"
                  ref="newTagInputRef"
                  maxlength="20"
                  show-word-limit
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧内容区域 -->
      <div class="content">
        <!-- 顶部标题栏 -->
        <div class="top-bar">
          <div class="title" v-show="isMac">
            {{ getI18nPath("addressBook") }}
          </div>
          <div class="search-box">
            <el-input
              v-model="searchKeyword"
              :placeholder="getI18nPath('search')"
              prefix-icon="Search"
              clearable
            />
          </div>
        </div>
        <!-- 联系人列表 -->
        <div class="contact-list" v-if="activeTab !== 'tags' || filteredContacts.length > 0">
          <div class="list-header">
            <div class="checkbox-column" v-show="activeTab !== 'tags'">
              <el-checkbox
                class="address-checkbox"
                v-model="selectAll"
                @change="handleSelectAll"
                :indeterminate="isIndeterminate"
              />
            </div>
            <div class="nickname-column">
              {{ getI18nPath("nickname") }}</div>
            <div class="remark-column">{{ getI18nPath("remark") }}</div>
            <div class="cid-column">{{ getI18nPath("cid") }}</div>
            <div class="tag-column">{{ getI18nPath("tags") }}</div>
          </div>
          <div
            class="contact-list-container"
            v-loading="loading"
            element-loading-background="rgba(255, 255, 255, 0.3)"
            :style="{
              height: filteredContacts.length * 62 + 'px',
              maxHeight:selectedCount > 0 ? 'calc(100vh - 240px)' : 'calc(100vh - 130px)',
            }"
          >
            <RecycleScroller
              ref="scrollerRef"
              :items="filteredContacts"
              :item-size="60"
              key-field="id"
              :buffer="200"
              :prerender="10"
              v-slot="{ item: contact }"
              style="height: 100%"
            >
              <div
                :key="contact.id"
                class="contact-item"
                :class="{ selected: contact.selected }"
                @click="handleContactClick(contact)"
              >
                <div class="checkbox-column" v-show="activeTab !== 'tags'">
                  <el-checkbox
                    class="address-checkbox"
                    v-model="contact.selected"
                    :disabled="contact.artificialType == 2"
                    @click.stop
                  />
                </div>
                <div class="nick-box">
                  <div class="avatar-column">
                  <el-avatar :size="32" :src="contact.avatar" shape="square">
                    {{ contact.nickname?.charAt(0) || "U" }}
                  </el-avatar>
                </div>
                <div class="nickname-column">
                  <authBadge 
                    :nickname="contact.nickname"
                    :user-id="contact.id"
                    type="user"
                    :border-radius="20"
                    custom-padding="4px 8px"
                    :search-keyword="searchKeyword"
                    :icon-size="16"
                />
                </div>
                </div>
                <div class="remark-column" @click.stop="focusRemark(contact)">
                  <el-input
                    :ref="(el) => setItemRef(el, contact)"
                    v-if="contact.editRemark"
                    :maxlength="18"
                    v-model.trim="contact.remark"
                    @blur="blurRemark(contact)"
                    @keyup.enter="saveRemark(contact)"
                    @click.stop
                  />
                  <span
                    v-else-if="contact.remark"
                    v-html="getHighlightedText(contact.remark || '')"
                  ></span>
                  <span v-else class="add-remark">{{ getI18nPath('addRemark') }}</span>
                </div>
                <div
                  class="cid-column"
                  v-html="getHighlightedText(contact.cid)"
                ></div>
                <div class="tag-column" >
                  <div v-if="contact.labels.length > 0" class="tag-names" :title="getLabelNames(contact.labels)">{{ getLabelNames(contact.labels) }}</div>
                  <div v-else class="tag-names">{{ getI18nPath("noTag") }}</div>
                  <editLabel v-if="!!filteredContacts.find(item => item.id === contact.id)" :friendUserId="contact.id" :selectedLabels="contact.labels || []" @labelChanged="handleLabelChanged" />
                </div>
              </div>
            </RecycleScroller>
          </div>
        </div>
        <!-- 标签无成员时的提示和添加按钮 -->
        <div v-if="activeTab === 'tags' && selectedTag && filteredContacts.length === 0" class="empty-tag-hint">
          <div class="empty-text">{{ getI18nPath("noMembersInTag") }}</div>
          <el-button type="primary" @click="addTagMember">{{ getI18nPath("addMember") }}</el-button>
        </div>

        <!-- 底部操作栏 -->
        <div class="footer-actions" v-show="selectedCount > 0">
          <div class="selection-info">
            <span
              >{{ getI18nPath("choosed") }} {{ selectedCount }}
              {{ getI18nPath("person") }}</span
            >
            <el-link
              @click="clearSelection"
              v-if="selectedCount > 0"
              style="color: #5e6b8f"
            >
              {{ getI18nPath("cancelChoose") }}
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
              <span>{{
                activeTab === "all"
                  ? getI18nPath("blacklist")
                  : getI18nPath("removeBlacklist")
              }}</span>
            </div>

            <div
              class="btn-item"
              @click="handleDeleteAction"
              v-if="activeTab === 'all'"
            >
              <img src="../assets/images/addressBook/delete.png" alt="" />
              <span>{{ getI18nPath("delete") }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 好友选择弹窗 -->
    <FriendSelectDialog
      v-if="showFriendSelectDialog"
      :friends="allContacts"
      :exclude-ids="getCurrentTagFriendIds"
      @confirm="handleFriendSelectConfirm"
      @cancel="showFriendSelectDialog = false"
      :onlyActivedFriend="true"
    />

    <!-- 标签右键菜单 -->
    <div
      v-if="showContextMenu"
      class="tag-context-menu"
      :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
      @click.stop
    >
      <div class="menu-item" @click="handleRenameTag">
        <span>{{ getI18nPath("rename") }}</span>
      </div>
      <div class="menu-item" @click="handleCopyTagName">
        <span>{{ getI18nPath("copy") }}</span>
      </div>
      <div class="menu-item delete-item" @click="handleDeleteTagFromMenu">
        <span>{{ getI18nPath("delete") }}</span>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from "vue";
import { ElCheckbox, ElIcon, ElInput } from "element-plus";
import { ArrowDown, Plus } from "@element-plus/icons-vue";
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import useI18nPath from "@/hook/useI18n";
import useBlack from "@/hook/useBlack";
import { showDeleteContactsConfirm, showDeleteTagConfirm } from "@/common/utils/confirmDialog";
const { batchAddBlack, batchRemoveBlack } = useBlack();
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;
import {
  getFriendList as syncFriendListToDB,
  getBlacklistList as syncBlacklistListToDB,
} from "@/common/utils/init";
import { createMessage } from "@/common/plugins/globalMessage";
import authBadge from "@/components/authBadge.vue";
import FriendSelectDialog from "@/components/friendSelectDialog.vue";
import editLabel from "@/components/editLabel.vue";

// 响应式数据
const activeTab = ref("all");
const searchKeyword = ref("");
const selectAll = ref(false);
const isIndeterminate = ref(false);
const remarkInputRef = ref({});
const scrollerRef = ref(null);
const loading = ref(false);
// 联系人数据
const allContacts = ref([]);
const blacklistContacts = ref([]);

// 标签管理相关数据
const tags = ref([]);
const isTagsExpanded = ref(false);
const showNewTagInput = ref(false);
const newTagName = ref("");
const selectedTag = ref(null);
const tagFilterKeyword = ref(""); // 标签筛选关键词

// 好友选择弹窗相关数据
const showFriendSelectDialog = ref(false);

// 右键菜单相关数据
const showContextMenu = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const currentContextTag = ref(null);

// 标签输入框引用
const tagInputRefs = ref({});

// 计算属性
const filteredContacts = computed(() => {
  let contacts = [];
  
  if (activeTab.value === "all") {
    contacts = allContacts.value;
  } else if (activeTab.value === "blacklist") {
    contacts = blacklistContacts.value;
  } else if (activeTab.value === "tags") {
    // 根据选中的标签过滤联系人
    if (selectedTag.value === null) {
      // 显示无标签的联系人
      contacts = allContacts.value.concat(blacklistContacts.value).filter(contact => !contact.labels || contact.labels.length === 0);
    } else {
      // 显示有指定标签的联系人
      const idList = tags.value.find(item=> item.id == selectedTag.value).userFriendIdList;
      contacts = allContacts.value.concat(blacklistContacts.value).filter(contact => idList.includes(contact.id));
    }
  }

  if (!searchKeyword.value?.trim()) {
    return contacts;
  }

  // 优化：预处理搜索关键词，避免重复转换
  const searchTerm = searchKeyword.value.toLowerCase().trim();

  return contacts.filter((contact) => {
    // 优化：添加空值检查并使用可选链操作符
    const nickname = contact.nickname?.toLowerCase() || "";
    const remark = contact.remark?.toLowerCase() || "";
    const cid = contact.cid?.toLowerCase() || "";

    return (
      nickname.includes(searchTerm) ||
      remark.includes(searchTerm) ||
      cid.includes(searchTerm)
    );
  });
});

const selectedCount = computed(() => {
  return filteredContacts.value.filter((contact) => contact.selected).length;
});


// 监听选中状态变化，自动滚动到选中项
watch(selectedCount, (newCount, oldCount) => {
  if (newCount > 0 && oldCount === 0) {
    // 从0个选中变为有选中时，滚动到选中项
    // scrollToSelectedContact();
  }
});

// 创建高亮HTML字符串
const getHighlightedText = (text) => {
  if (!text || !searchKeyword.value?.trim()) {
    return text || "";
  }

  const searchTerms = searchKeyword.value
    .trim()
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (searchTerms.length === 0) {
    return text;
  }

  let highlightedText = text.toString();

  // 对每个搜索词进行高亮
  searchTerms.forEach((term) => {
    const regex = new RegExp(
      `(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi"
    );
    highlightedText = highlightedText.replace(
      regex,
      '<span class="search-highlight">$1</span>'
    );
  });

  return highlightedText;
};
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
  if(!contact.remark) {
    blurRemark(contact);
    return;
  }
  const reData = {
    userId: userInfo.value.id,
    friendUserId: contact.id,
    friendMarkName: contact.remark ? contact.remark : contact.nickname,
  };
  contact.remark = contact.remark ? contact.remark : contact.nickname;
  const res = await useAsyncData("userUpdateFriendMarkName", reData);
  if (res.resultCode !== "200") {
    createMessage(getI18nPath("saveRemarkFailed"));
    return;
  } else {
    createMessage(getI18nPath("saveRemarkSuccess"));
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
    if (contact.artificialType !== 2) {
      contact.selected = checked;
    }
  });
  updateSelectAllState();
};

const updateSelectAllState = () => {
  const selectedContacts = filteredContacts.value.filter(
    (contact) => contact.selected && contact.artificialType != 2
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
    (contact) => contact.selected && contact.artificialType != 2
  );

  if (selectedContacts.length === 0) {
    return;
  }

  const userIds = selectedContacts.map((contact) => contact.id);
  if (type === "add") {
    const { friendList, blacklistList } = await batchAddBlack(userIds);
    getAllFriendList(friendList);
    getBlackList(blacklistList);
  } else {
    const { friendList, blacklistList } = await batchRemoveBlack(userIds);
    getAllFriendList(friendList);
    getBlackList(blacklistList);
  }
  clearSelection();
};

const handleDeleteAction = async () => {
  const selectedContacts = filteredContacts.value.filter(
    (contact) => contact.selected && contact.artificialType != 2
  );

  if (selectedContacts.length === 0) {
    return;
  }

  try {
    const result = await showDeleteContactsConfirm(selectedContacts.length);
    if (result.confirmed) {
      const friendUserIds = selectedContacts.map((contact) => contact.id);
      const reData = {
        userId: userInfo.value.id,
        friendUserIds: friendUserIds,
      };
      await useAsyncData("batchDeleteFriend", reData);

      if (result.checkboxValue) {
        ipcRenderer.send("messageToMain", {
          type: "batchClearFriendAndHistory",
          data: {
            friendUserIds: friendUserIds,
          },
        });
      }
      createMessage(getI18nPath("deleteSuccess"));
      clearSelection();
      syncFriendListToDB();
      initDatas();
      ipcRenderer.send("messageToMain", {
        type: "refreshAddressBook",
        data: {
          friendUserIds: friendUserIds,
        },
      });
    }
  } catch (error) {
    console.error("删除联系人失败:", error);
  }
};
const getBlackList = async (inputData) => {
  try {
    let blackListData = [];
    if (inputData) {
      blackListData = inputData;
    } else {
      const params = { userId: userInfo.value.id };
      const data = await useAsyncData("blackList", params);
      blackListData = data?.content?.data;
    }
    if (Array.isArray(blackListData) && blackListData.length > 0) {
      const contacts = blackListData
        .flatMap((e) => (Array.isArray(e?.data) ? e.data : []))
        .map((friend) => genFriendData(friend))
        .filter((contact) => contact !== null);

      blacklistContacts.value = contacts;
    } else {
      blacklistContacts.value = [];
    }
  } catch (error) {
    console.error("获取黑名单失败:", error);
    blacklistContacts.value = [];
  }
};

const handleContactClick = (contact) => {
  // 客服不允许删除和拉黑
  if (contact.artificialType == 2) {
    return;
  }
  if(activeTab.value === "tags"){
    return;
  }
  contact.selected = !contact.selected;
};
watch(
  () => activeTab.value,
  () => {
    if (activeTab.value === "blacklist") {
      initDatas();
    } else {
      initDatas();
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
    artificialType: friend.artificialType,
    selected: false,
    editRemark: false,
    labels: friend.labels || [], // 添加标签字段
  };
};

// 标签管理相关方法
const newTagInputRef = ref(null);

// 切换标签区域展开/折叠
const toggleTagsSection = () => {
  if (activeTab.value === 'tags') {
    isTagsExpanded.value = !isTagsExpanded.value;
  } else {
    activeTab.value = 'tags';
    isTagsExpanded.value = true;
    selectedTag.value = null; // 默认选择无标签
  }
};

// 选择标签
const selectTag = (tagId) => {
  activeTab.value = 'tags';
  selectedTag.value = tagId;
  clearSelection();
};

// 获取无标签联系人数量
const getUntaggedCount = () => {
  return allContacts.value.filter(contact => !contact.labels || contact.labels.length === 0).length;
};

// 创建新标签
const createTag = async () => {
  if (!newTagName.value.trim()) {
    cancelNewTag();
    return;
  }

  const tagName = newTagName.value.trim();
  
  // 检查标签名是否已存在
  if (tags.value.some(tag => tag.labelName === tagName)) {
    createMessage(getI18nPath("tagNameExists"));
    return;
  }

  try {
    // 这里应该调用API创建标签
    const newTag = {
      id: Date.now().toString(), // 临时ID，实际应该从服务器返回
      labelName: tagName,
      createdAt: new Date().toISOString()
    };

    const res = await useAsyncData("createLabel", { userId: userInfo.value.id, labelName: tagName });
    if(res.resultCode != 200){
      createMessage(getI18nPath("createTagFailed"));
      return;
    }
    
    //tags.value.push();
    initDatas();
    createMessage(getI18nPath("createTagSuccess"));
    
    // 重置输入状态
    newTagName.value = "";
    showNewTagInput.value = false;
  } catch (error) {
    console.error("创建标签失败:", error);
    createMessage(getI18nPath("createTagFailed"));
  }
};

const deleteTag = async(tagId) => {
  const res = await useAsyncData("removeLabel", { userId: userInfo.value.id, labelId: tagId });
  if(res.resultCode != 200){
    createMessage(getI18nPath("deleteTagFailed"));
    return;
  }
  if(selectedTag.value == tagId){
    selectedTag.value = null;
  }
  initDatas();
};

// 监听新建标签输入框显示状态，自动聚焦
watch(showNewTagInput, (newVal) => {
  if (newVal) {
    nextTick(() => {
      newTagInputRef.value?.focus();
    });
  }
});

// 取消新建标签
const cancelNewTag = () => {
  newTagName.value = "";
  showNewTagInput.value = false;
};

const handleLabelChanged = () => {
  initDatas();
};
// 初始化标签数据
const initTags = async () => {
  try {
    // 这里应该从API获取标签列表
    const response = await useAsyncData("getLabelList", { userId: userInfo.value.id });
    const labelInfo = response?.content?.labelInfo || [];
    
    // 为每个标签添加编辑相关的属性
    tags.value = labelInfo.map(tag => ({
      ...tag,
      editMode: false,
      editName: tag.labelName
    }));
    
    // 临时模拟数据
    // tags.value = [
    //   { id: "1", name: "标签1", createdAt: new Date().toISOString() },
    //   { id: "2", name: "标签2", createdAt: new Date().toISOString() }
    // ];
  } catch (error) {
    console.error("获取标签列表失败:", error);
    tags.value = [];
  }
};

const changeFriendTag = async (contact, tag) => {
  const res = await useAsyncData("changeFriendLabel", { 
    userId: userInfo.value.id, 
    friendUserId: contact.id, 
    labelIdList: [tag.id],
    // friendLabelName: [tag.labelName]
  });
  if(res.resultCode != 200){
    createMessage(getI18nPath("changeFriendTagFailed"));
    return;
  }
  createMessage(getI18nPath("changeFriendTagSuccess"));
  initDatas();
};

// 添加标签成员
const addTagMember = () => {
  showFriendSelectDialog.value = true;
};

// 获取当前标签已有的好友ID列表
const getCurrentTagFriendIds = computed(() => {
  if (!selectedTag.value) return [];
  const currentTag = tags.value.find(tag => tag.id === selectedTag.value);
  return currentTag ? currentTag.userFriendIdList || [] : [];
});

// 处理好友选择确认
const handleFriendSelectConfirm = async (selectedFriends) => {
  if (!selectedTag.value || selectedFriends.length === 0) {
    return;
  }

  showFriendSelectDialog.value = false;
  try {
    // 批量添加好友到标签
    const friendIds = selectedFriends.map(friend => friend.userId);
    
    const res = await useAsyncData("changeFriendInLabel", { 
      userId: userInfo.value.id, 
      labelId: selectedTag.value, 
      labelName: tags.value.find(tag => tag.id === selectedTag.value)?.labelName,
      friendIdList: friendIds
    });
    
    if (res.resultCode != 200) {
      console.error(`添加好友 ${selectedFriends.map(friend => friend.userNick).join(',')} 到标签失败:`, res);
    }
    
    // 刷新标签数据
    await initDatas();
    createMessage(getI18nPath("addMemberSuccess"));
    
  } catch (error) {
    console.error("添加标签成员失败:", error);
    createMessage(getI18nPath("addMemberFailed"));
  }
};

// 清空标签筛选
const clearTagFilter = () => {
  tagFilterKeyword.value = "";
};

// 右键菜单相关方法
const showTagContextMenu = (event, tag) => {
  event.preventDefault();
  event.stopPropagation();
  
  currentContextTag.value = tag;
  
  // 计算菜单位置，考虑窗口边界
  const menuHeight = 120; // 菜单高度（3个菜单项 × 40px）
  const menuWidth = 120; // 菜单宽度
  const windowHeight = window.innerHeight;
  const windowWidth = window.innerWidth;
  const clickX = event.clientX;
  const clickY = event.clientY;
  
  let menuX = clickX;
  let menuY = clickY;
  
  // 如果菜单会超出窗口下边缘，则向上调整位置
  if (clickY + menuHeight > windowHeight) {
    menuY = Math.max(10, windowHeight - menuHeight - 10); // 留10px边距
  }
  
  // 如果菜单会超出窗口右边缘，则向左调整位置
  if (clickX + menuWidth > windowWidth) {
    menuX = Math.max(10, windowWidth - menuWidth - 10); // 留10px边距
  }
  
  contextMenuPosition.value = {
    x: menuX,
    y: menuY
  };
  showContextMenu.value = true;
  
  // 点击其他地方关闭菜单
  const closeMenu = () => {
    showContextMenu.value = false;
    document.removeEventListener('click', closeMenu);
  };
  
  nextTick(() => {
    document.addEventListener('click', closeMenu);
  });
};

// 处理重命名标签
const handleRenameTag = () => {
  if (!currentContextTag.value) return;
  
  // 设置编辑模式
  currentContextTag.value.editMode = true;
  currentContextTag.value.editName = currentContextTag.value.labelName;
  showContextMenu.value = false;
  
  nextTick(() => {
    tagInputRefs.value[currentContextTag.value.id]?.focus();
  });
};

// 处理复制标签名称
const handleCopyTagName = async () => {
  if (!currentContextTag.value) return;
  
  try {
    await navigator.clipboard.writeText(currentContextTag.value.labelName);
    createMessage(getI18nPath("copySuccess"));
  } catch (error) {
    console.error("复制失败:", error);
    createMessage(getI18nPath("copyFailed"));
  }
  
  showContextMenu.value = false;
};

// 处理从菜单删除标签
const handleDeleteTagFromMenu = async () => {
  if (!currentContextTag.value) return;
  showContextMenu.value = false;
  try {
    const result = await showDeleteTagConfirm(currentContextTag.value.labelName);
    if (result.confirmed) {
      await deleteTag(currentContextTag.value.id);
    }
  } catch (error) {
    console.error("删除标签失败:", error);
  }
  
  
};

// 设置标签输入框引用
const setTagInputRef = (el, tag) => {
  tagInputRefs.value[tag.id] = el;
};

// 确认标签重命名
const confirmTagRename = async (tag) => {
  if (!tag.editName || !tag.editName.trim()) {
    cancelTagRename(tag);
    return;
  }

  const newName = tag.editName.trim();
  
  // 检查标签名是否已存在
  if (tags.value.some(t => t.labelName === newName && t.id !== tag.id)) {
    createMessage(getI18nPath("tagNameExists"));
    return;
  }

  try {
    const res = await useAsyncData("updateLabel", { 
      userId: userInfo.value.id, 
      labelId: tag.id,
      labelName: newName
    });
    
    if (res.resultCode != 200) {
      createMessage(getI18nPath("renameTagFailed"));
      cancelTagRename(tag);
      return;
    }
    
    createMessage(getI18nPath("renameTagSuccess"));
    tag.editMode = false;
    initDatas(); // 刷新标签列表
  } catch (error) {
    console.error("重命名标签失败:", error);
    createMessage(getI18nPath("renameTagFailed"));
    cancelTagRename(tag);
  }
};

// 取消标签重命名
const cancelTagRename = (tag) => {
  tag.editMode = false;
  tag.editName = tag.labelName; // 恢复原始名称
};

function initDatas(){
  getAllFriendList();
  getBlackList();
  initTags();
}

const getAllFriendList = async (inputData) => {
  loading.value = true;
  try {
    let friendData = [];
    if (inputData) {
      friendData = inputData;
    } else {
      const reData = {
        userId: userInfo.value.id,
      };
      const data = await useAsyncData("userFiendList", reData);
      friendData = data?.content?.data || [];
    }
    const friendListData = friendData.flatMap((e) =>
      Array.isArray(e?.data) ? e.data : []
    );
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
  } finally {
    loading.value = false;
  }
};
const initAndSyncDataDB = async () => {
  const [friendList, blacklistList] = await Promise.all([
    syncFriendListToDB(),
    syncBlacklistListToDB(),
  ]);
  getAllFriendList(friendList);
  getBlackList(blacklistList);
};

const getLabelNames = (labels) => {
  const labelNames = labels.map(label => label.labelName).join(", ");
  if(labelNames.endsWith(",")){
    return labelNames.slice(0, -1);
  }
  return labelNames;
};

const userInfo = ref(null);
// 生命周期
onMounted(async () => {
  userInfo.value = await getUserInfo();
  initAndSyncDataDB();
  initDatas(); // 初始化标签数据
  const systemInfo = await ipcRenderer.invoke("get-system-info");
  if (systemInfo.osName !== "macOS") {
    isMac.value = false;
  } else {
    isMac.value = true;
  }
});
</script>

<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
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
      overflow-y: auto;
      .title {
        height: 48px;
        line-height: 48px;
        font-size: 16px;
        padding-left: 20px;
        font-weight: 600;
        color: #000;
        app-region: drag;
        position: sticky;
        background: #ededed;
        top: 0;
      }
      .nav-item {
        padding: 16px 20px;
        cursor: pointer;
        color: #000;
        font-size: 14px;
        transition: all 0.2s;
        // border-bottom: 1px solid #e0e0e0;

        &:hover {
          background-color: #e8e8e8;
        }

        &.active {
          background-color: #e1e1e1;
          color: #000;
          font-weight: 500;
        }
      }

      // 标签相关样式
      .tags-section {
        .tags-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          
          .expand-icon {
            transition: transform 0.2s;
            font-size: 12px;
            color: #666;
            
            &.expanded {
              transform: rotate(180deg);
            }
          }
        }

        .tags-list {
          padding-left: 0;
          
          .tag-item {
            padding: 12px 20px 12px 40px;
            cursor: pointer;
            color: #666;
            font-size: 13px;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: space-between;
            
            &:hover {
              background-color: #e8e8e8;
              color: #000;

              .delete-tag-icon {
                display: inline-block;
              }
            }
            
            &.active {
              background-color: #e1e1e1;
              color: #000;
              font-weight: 500;
            }

            .tag-content {
              flex: 1;
              min-width: 0; // 允许flex项目缩小
              
              :deep(.el-input) {
                .el-input__wrapper {
                  background-color: #fff;
                  border: 1px solid #5e6b8f;
                  border-radius: 4px;
                  box-shadow: none;
                  
                  &.is-focus {
                    border-color: #5e6b8f;
                    box-shadow: 0 0 0 2px rgba(94, 107, 143, 0.2);
                  }
                }
                
                .el-input__inner {
                  font-size: 13px;
                  color: #000;
                }
                
                .el-input__count {
                  background: transparent !important;
                  background-color: transparent !important;
                }
                
                .el-input__count-inner {
                  background: transparent !important;
                  background-color: transparent !important;
                }
              }
            }

            .delete-tag-icon {
              cursor: pointer;
              font-size: 12px;
              color: #666;
              display: none;
              margin-left: 8px;
              flex-shrink: 0;
            }
          }
          
          .new-tag-section {
            padding: 8px 20px 8px 40px;
            
            .new-tag-button {
              display: flex;
              align-items: center;
              gap: 6px;
              padding: 8px 0;
              cursor: pointer;
              color: #5e6b8f;
              font-size: 13px;
              transition: all 0.2s;
              
              &:hover {
                color: #4a5a7a;
              }
              
              .el-icon {
                font-size: 12px;
              }
            }
            
            .new-tag-input {
              padding: 4px 0;
              
              :deep(.el-input) {
                .el-input__wrapper {
                  background-color: #f5f5f5;
                  border: 1px solid #ddd;
                  border-radius: 4px;
                  box-shadow: none;
                  
                  &.is-focus {
                    border-color: #5e6b8f;
                  }
                }
                
                .el-input__count {
                  background: transparent !important;
                  background-color: transparent !important;
                }
                
                .el-input__count-inner {
                  background: transparent !important;
                  background-color: transparent !important;
                }
              }
            }
          }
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
          color: #000;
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
          border: 1px solid #b0b0b0;
          &::after {
            // 取消原本动画
            transition: all 0s !important;
          }
        }
        :deep(.el-checkbox__input.is-indeterminate .el-checkbox__inner:before) {
          top: 8px !important;
        }
      }
      .contact-list-container {
        overflow-y: auto;
      }
      .contact-list {
        flex: 1;
        overflow-y: auto;
        padding-right: 4px;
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
          line-height: 20px;
          .checkbox-column {
            width: 50px;
            display: flex;
            justify-content: center;
          }

          .nickname-column {
            flex: 1;
            color: #000;
            padding: 0 10px;
            min-width: 175px; // 允许flex项目缩小
            overflow: hidden; // 确保超出部分被隐藏
            text-overflow: ellipsis;
            white-space: nowrap;
            
            :deep(.auth-container) {
              /* 方法1: 使用 clamp() 函数 - 响应式宽度 */
              width: clamp(60px, 80%, 200px); /* 最小60px，首选80%，最大200px */
              
              /* 方法2: 使用 min() 函数 - 选择较小值 */
              /* width: min(80px, 50%); */
              
              /* 方法3: 使用 max() 函数 - 选择较大值 */
              /* width: max(60px, 30%); */
              
              /* 方法4: 使用 calc() 函数 - 计算值 */
              /* width: calc(80px + 0%); */ /* 固定宽度 */
              /* width: calc(0px + 80%); */ /* 百分比宽度 */
              
              min-width: 0;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }

          .remark-column {
            flex: 1;
            color: #000;
            padding: 0 10px;
            .add-remark {
              color: #5e6b8f;
              cursor: pointer;
            }
          }

          .cid-column {
            flex: 1;
            color: #000;
            padding: 0 10px;
          }
          .tag-column {
            flex: 1;
            color: #000;
            padding: 0 10px;
          }
        }

        .contact-item {
          display: flex;
          align-items: center;
          padding: 12px 20px;
          transition: background-color 0.2s;
          position: relative;
          cursor: pointer;

          // 使用伪元素创建从昵称开始的连续边框
          &::after {
            content: "";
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
          .nick-box{
            flex: 1;
            display: flex;
            align-items: center;
            flex-wrap: nowrap;
            padding: 0 10px;
          }
          .checkbox-column {
            width: 50px;
            display: flex;
            justify-content: center;
          }

          .avatar-column {
            width: 40px;
            white-space: nowrap;
            .el-avatar {
              background-color: #ddd;
              color: #666;
              font-size: 14px;
            }
          }

          .nickname-column {
            font-weight: 500;
            color: #000;
            overflow: hidden; // 确保超出部分被隐藏
            min-width: 135px;
            
            :deep(.nickname) {
              display: inline-block;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              max-width: calc(30vw - 180px);
            }
          }

          .remark-column {
            flex: 1;
            padding: 0 10px;
            color: #000;
            min-width: 100px;
            min-height: 16px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .cid-column {
            flex: 1;
            color: #000;
            padding: 0 10px;
          }
          .tag-column {
            flex: 1;
            color: #000;
            padding: 0 10px;
            display: flex;
            align-items: center;
            justify-content: flex-start;
          }
          .tag-names {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: calc(30vw - 180px);
          }
        }
      }

      .footer-actions {
        height: 146px;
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

  // 空标签提示样式
  .empty-tag-hint {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    text-align: center;
    
    .empty-text {
      color: #999;
      font-size: 14px;
      margin-bottom: 20px;
    }
  }
}

// 搜索高亮样式
:deep(.search-highlight) {
  color: #397ff9 !important;
  font-weight: bold !important;
  transition: all 0.2s ease !important;
}

// 标签弹窗样式
:deep(.el-popover) {
  .tag-list-container {
    margin-top: 8px;
    max-height: 200px;
    overflow-y: auto;
    
    .tag-option {
      padding: 8px 12px;
      cursor: pointer;
      border-radius: 4px;
      transition: background-color 0.2s;
      color: #333;
      font-size: 14px;
      
      &:hover {
        background-color: #f5f5f5;
        color: #5e6b8f;
      }
      
      &:active {
        background-color: #e8e8e8;
      }
    }
    
    .no-tags {
      padding: 12px;
      text-align: center;
      color: #999;
      font-size: 13px;
    }
  }
}

// 右键菜单样式
.tag-context-menu {
  position: fixed;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 9999;
  padding: 4px 0;
  min-width: 120px;

  .menu-item {
    padding: 8px 16px;
    cursor: pointer;
    font-size: 14px;
    color: #606266;
    transition: all 0.2s;
    
    &:hover {
      background-color: #f5f7fa;
      color: #409eff;
    }
    
    &.delete-item {
      color: #f56c6c;
      
      &:hover {
        background-color: #fef0f0;
        color: #f56c6c;
      }
    }
  }
}

// 全局强制覆盖通讯录页面的字数统计背景
// .address-book {
//   :deep(.el-input__count) {
//     background: transparent !important;
//     background-color: transparent !important;
//   }
  
//   :deep(.el-input__count-inner) {
//     background: transparent !important;
//     background-color: transparent !important;
//   }
// }
</style>
