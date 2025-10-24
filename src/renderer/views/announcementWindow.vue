<template>
  <div class="announcement-window" :class="{ editing: addAnnouncement }">
    <!-- 窗口标题栏 -->
    <div class="window-header" @click="flagShow">
      <div class="window-title" v-if="addAnnouncement">{{ announcementTitle }}</div>
    </div>
    <div class="title" @click="flagShow">
      <div class="window-title" v-if="!addAnnouncement">{{ announcementTitle }}</div>
      <div class="toolbar-left" v-if="addAnnouncement" @click.stop>
        <!-- <div class="toolbar-item" @click="insertSeparator" >
          <img src="@/assets/images/text-tool1.png" class="toolbar-item-img">
        </div> -->
        <div class="toolbar-item" @click="insertNumberedList">
          <img src="@/assets/images/text-tool2.png" class="toolbar-item-img">
        </div>
        <div class="toolbar-item" @click="insertBulletList">
          <img src="@/assets/images/text-tool3.png" class="toolbar-item-img">
        </div>
      </div>
      <div class="add-announcement" 
           :class="{ 
             'empty-content': addAnnouncement && !textarea.trim(),
             'disabled': addAnnouncement && !isDoneButtonEnabled
           }"
           v-if="props.isGroupMaster || props.isDeputyGroupMaster" 
           @click="isDoneButtonEnabled ? handleButtonClick() : null">
        {{ addAnnouncement ? getI18nPath('done') : getI18nPath('addAnnouncement') }}
      </div>
    </div>
    <!-- 窗口内容 -->
    <div class="window-content">
      <!-- 编辑公告区域 -->
      <div class="add-announcement-section" v-if="addAnnouncement">
        <div class="mb-10" @contextmenu.prevent="handleEditorContextMenu">
          <el-input
            ref="textArea"
            :readonly="false"
            v-model="textarea"
            resize="none"
            
            :minlength="2"
            :maxlength="4000"
            type="textarea"
            :placeholder="getI18nPath('inputAnnouncement')"
            @keydown="handleKeydown"
            @focus="handleTextareaFocus"
            @input="handleTextareaInput"
            class="announcement-textarea"
            autofocus
          />
          <!-- 编辑态右键复制菜单 -->
          <div 
            class="context-menu" 
            v-if="editingMenuFlag"
            :style="{ top: editingMenuPosition.y + 'px', left: editingMenuPosition.x + 'px' }"
            @click.stop
          >
            <div class="menu-item" @click="copySelectedTextEditor" v-if="hasSelectedText">
              <span>{{ getI18nPath('copyAnnouncement') }}</span>
            </div>
            <div class="menu-item" @click="cutSelectedTextEditor" v-if="hasSelectedText">
              <span>{{ getI18nPath('cutAnnouncement') }}</span>
            </div>
            <div class="menu-item" @click="pasteTextEditor">
              <span>{{ getI18nPath('pasteAnnouncement') }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 公告列表区域 -->
      <div class="announcement-list" v-else-if="announcementArr.length > 0" @click="handleListClick" @contextmenu.prevent="closeAllMenus">
        <div
          class="announcement-item"
          v-for="(item, index) in announcementArr"
          :key="index"
          @contextmenu.prevent="handleCardRightClick(item, $event)"
          @auxclick="handleCardAuxClick(item, $event)"
        >
          <div class="user-info">
            <CommonAvatarImage
              class="avatar"
              :url="item.userHeadUrl"
              :name="`user-${item.userId}`"
            />
            <div class="name-time">
              <div class="name">
                <authBadge
                  :nickname="item.userNick"
                  :userId="item.userId"
                  type="user"
                />
              </div>
              <div class="announcement-date" v-if="item.noticeCreateTime < 60">
                {{ item.noticeCreateTime }} {{ getI18nPath('minute') }}
              </div>
              <div
                class="announcement-date"
                v-else-if="item.noticeCreateTime <= 1440"
              >
                {{ parseInt(item.noticeCreateTime / 60) }} {{ getI18nPath('hours') }}
              </div>
              <div class="announcement-date" v-else>
                {{ item.noticeCreateTime }}
              </div>
            </div>
            <div class="edit-icon" @click.stop="menuItem(item, '1')" v-if="props.isGroupMaster || props.isDeputyGroupMaster">
              <img src="@/assets/images/edit.png" class="edit-icon-img">
            </div>
            <div class="delete-icon" @click.stop="menuItem(item, '2')" v-if="props.isGroupMaster || props.isDeputyGroupMaster">
              <img src="@/assets/images/deleted.png" class="delete-icon-img">
            </div>
          </div>
          <div class="announcement-content">
            <div 
              class="announcement-text" 
              @contextmenu.prevent="handleCardRightClick(item, $event)"
              @auxclick="handleCardAuxClick(item, $event)"
            >{{ item.groupNotice }}</div>
          </div>
          
          <!-- 右键菜单 -->
          <div 
            class="context-menu" 
            v-if="item.flag"
            :style="{ top: menuPosition.y + 'px', left: menuPosition.x + 'px' }"
            @click.stop
          >
            <div class="menu-item" @click="menuItem(item, '1')" v-if="(props.isGroupMaster || props.isDeputyGroupMaster) && !hasListSelectedText">
              <span>{{ getI18nPath('editAnnouncement') }}</span>
            </div>
            <div class="menu-item" @click="menuItem(item, '3')">
              <span>{{ getI18nPath('copyAnnouncement') }}</span>
            </div>
            <div class="menu-item delete" @click="menuItem(item, '2')" v-if="(props.isGroupMaster || props.isDeputyGroupMaster) && !hasListSelectedText">
              <span>{{ getI18nPath('deleteAnnouncement') }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div class="empty-state" v-else-if="announcementArr.length == 0">
        <el-empty :description="getI18nPath('noAnnouncement')" />
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from "vue";
import { useRoute } from "vue-router";
import { useAsyncData } from "@/api";
import moment from "moment";
import { ElMessageBox } from "element-plus";
import { createMessage } from "@/common/plugins/globalMessage";
import { More } from "@element-plus/icons-vue";
import useI18nPath from "@/hook/useI18n";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import userAuthUtil from "@/common/utils/userAuth";

const { getI18nPath } = useI18nPath('message.renderer.components.announcement');

// 接收主进程传递的数据
const props = ref({
  nowSession: {},
  userInfoMsg: {},
  isGroupMaster: false,
  noticeMsg: { type: 1, obj: {} },
  isDeputyGroupMaster: false
});

// 监听主进程发送的数据

const ipcRenderer = window.electron?.ipcRenderer;
if (ipcRenderer) {

  ipcRenderer.on('announcement-window-data', (event, data) => {


    props.value = data;
    addAnnouncement.value = false;
    textarea.value = '';

    // 数据到达后立即调用 getList

    getList();
  });

  // 握手：页面就绪后主动告知主进程
  onMounted(() => {
    try {
      ipcRenderer.send('announcement-window-ready');
    } catch (e) {}
    
    // 初始化用户认证数据
    if (!userAuthUtil.isReady()) {
      userAuthUtil.init().catch(error => {
        console.error('❌ 公告窗口 - 用户认证数据初始化失败:', error);
      });
    }

    // 添加全局点击监听器来关闭编辑态菜单
    document.addEventListener('click', handleGlobalClick);
  });

  // 清理全局点击监听器
  onUnmounted(() => {
    document.removeEventListener('click', handleGlobalClick);
  });
} else {}

const groupNoticeId = ref(null);
const addAnnouncement = ref(false);
// 进入编辑态后自动聚焦到文本域并显示光标
watch(addAnnouncement, async (v) => {
  if (v) {
    await nextTick();
    const ta = document.querySelector('.announcement-textarea textarea');
    if (ta) {
      try { window.focus(); } catch (_) {}
      ta.focus();
      // 将光标定位到文本末尾，便于继续输入
      const endPos = ta.value.length;
      try {
        ta.setSelectionRange(endPos, endPos);
      } catch (_) {}
    }
  }
});
const textarea = ref("");
const announcementTitle = ref("");
const announcementArr = ref([]);
const menuPosition = ref({ x: 0, y: 0 });

// 编辑态右键菜单
const editingMenuFlag = ref(false);
const editingMenuPosition = ref({ x: 0, y: 0 });
const hasSelectedText = ref(false);

// 公告列表区域选中文本状态
const hasListSelectedText = ref(false);

// 记录原始文本，用于判断是否有变化
const originalText = ref("");

// 计算完成按钮是否可点击
const isDoneButtonEnabled = computed(() => {
  if (!addAnnouncement.value) return true; // 非编辑状态，按钮可点击
  if (!textarea.value.trim()) return false; // 无文本，按钮不可点击
  return textarea.value.trim() !== originalText.value.trim(); // 有变化才可点击
});

const handleEditorContextMenu = (event) => {
  const ta = document.querySelector('.announcement-textarea textarea');
  if (!ta) {
    editingMenuFlag.value = false;
    return;
  }
  const start = ta.selectionStart ?? 0;
  const end = ta.selectionEnd ?? 0;
  const selectedText = ta.value.substring(start, end).trim();

  // 设置是否有选中文本的状态
  hasSelectedText.value = !!selectedText;

  // 关闭列表区所有菜单
  closeAllMenus();

  // 计算菜单位置（基于鼠标点击位置相对于窗口的位置）
  const clickX = event.clientX;
  const clickY = event.clientY;

  const menuWidth = 140;
  // 根据是否有选中文本调整菜单高度
  const menuHeight = hasSelectedText.value ? 48 : 16; // 有选中文本时3个选项，没有时1个选项

  // 获取窗口尺寸
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;

  // 计算菜单位置（相对于窗口）
  let x = clickX;
  let y = clickY;

  // 边界检测：防止菜单超出窗口右边
  if (x + menuWidth > windowWidth) {
    x = windowWidth - menuWidth - 10;
  }

  // 边界检测：防止菜单超出窗口底部
  if (y + menuHeight > windowHeight) {
    y = windowHeight - menuHeight - 10;
  }

  // 确保不会是负值
  x = Math.max(10, x);
  y = Math.max(10, y);

  editingMenuPosition.value = { x, y };
  editingMenuFlag.value = true;
};

const copySelectedTextEditor = async () => {
  try {
    const ta = document.querySelector('.announcement-textarea textarea');
    if (!ta) {
      editingMenuFlag.value = false;
      return;
    }
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    const selectedText = ta.value.substring(start, end);
    if (!selectedText || !selectedText.trim()) {
      editingMenuFlag.value = false;
      return;
    }

    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(selectedText);
    } else {
      const helper = document.createElement('textarea');
      helper.value = selectedText;
      helper.style.position = 'fixed';
      helper.style.left = '-999999px';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      document.body.removeChild(helper);
    }

    createMessage(getI18nPath('copySuccess'));
  } catch (e) {
    console.error('编辑态复制失败:', e);
    createMessage(getI18nPath('copyFailed'));
  } finally {
    editingMenuFlag.value = false;
  }
};

const cutSelectedTextEditor = async () => {
  try {
    const ta = document.querySelector('.announcement-textarea textarea');
    if (!ta) {
      editingMenuFlag.value = false;
      return;
    }
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;
    const selectedText = ta.value.substring(start, end);
    if (!selectedText || !selectedText.trim()) {
      editingMenuFlag.value = false;
      return;
    }

    // 复制到剪贴板
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(selectedText);
    } else {
      const helper = document.createElement('textarea');
      helper.value = selectedText;
      helper.style.position = 'fixed';
      helper.style.left = '-999999px';
      document.body.appendChild(helper);
      helper.select();
      document.execCommand('copy');
      document.body.removeChild(helper);
    }

    // 删除选中内容并同步 v-model
    const newValue = ta.value.substring(0, start) + ta.value.substring(end);
    ta.value = newValue;
    ta.setSelectionRange(start, start);
    ta.dispatchEvent(new Event('input', { bubbles: true }));

    createMessage(getI18nPath('copySuccess'));
  } catch (e) {
    console.error('编辑态剪切失败:', e);
    createMessage(getI18nPath('copyFailed'));
  } finally {
    editingMenuFlag.value = false;
  }
};

const pasteTextEditor = async () => {
  try {
    const ta = document.querySelector('.announcement-textarea textarea');
    if (!ta) {
      editingMenuFlag.value = false;
      return;
    }

    // 从剪贴板读取文本
    let clipboardText = '';
    if (navigator.clipboard && window.isSecureContext) {
      clipboardText = await navigator.clipboard.readText();
    } else {
      // 兼容方案：使用 document.execCommand
      const helper = document.createElement('textarea');
      helper.style.position = 'fixed';
      helper.style.left = '-999999px';
      document.body.appendChild(helper);
      helper.focus();
      const success = document.execCommand('paste');
      if (success) {
        clipboardText = helper.value;
      }
      document.body.removeChild(helper);
    }

    if (!clipboardText) {
      editingMenuFlag.value = false;
      return;
    }

    // 获取当前光标位置
    const start = ta.selectionStart ?? 0;
    const end = ta.selectionEnd ?? 0;

    // 插入粘贴的文本
    const newValue = ta.value.substring(0, start) + clipboardText + ta.value.substring(end);
    ta.value = newValue;
    
    // 设置光标位置到粘贴文本的末尾
    const newCursorPos = start + clipboardText.length;
    ta.setSelectionRange(newCursorPos, newCursorPos);
    
    // 触发 input 事件以更新 v-model
    ta.dispatchEvent(new Event('input', { bubbles: true }));

    createMessage(getI18nPath('pasteSuccess'));
  } catch (e) {
    console.error('编辑态粘贴失败:', e);
    createMessage(getI18nPath('pasteFailed'));
  } finally {
    editingMenuFlag.value = false;
  }
};

// 列表状态管理
const listState = ref({
  type: null, // 'bullet' | 'numbered' | null
  number: 1   // 当前编号
});

const updateTitle = () => {
  const ns = props.value?.nowSession || {};
  const name =
    ns.name ||
    ns.sessionName ||
    ns.chatName ||
    ns.groupName ||
    ns.nickName ||
    ns.groupNickName ||
    '';
  announcementTitle.value = `${name || ''}${getI18nPath('userAnnouncement')}`;
};

const getList = async () => {
  // 默认展示列表
  addAnnouncement.value = false;

  // 完全复用弹窗组件的数据逻辑
  {
    const res = {
      userId: props.value.userInfoMsg?.id,
      groupId: props.value.nowSession?.thirdID,
    };
    

    
    try {
      const arr = await useAsyncData("getGroupNotice", res);

      
      if (arr.content?.data) {
        announcementArr.value = arr.content.data;

        // 获取群成员列表用于匹配用户信息
        let groupUserList = [];
        try {
          groupUserList = await ipcRenderer.invoke(
            "getGroupAllUsersByGroupId",
            props.value.nowSession?.thirdID
          );
        } catch (e) {
          console.error('获取群成员列表失败:', e);
        }

        
        announcementArr.value.forEach((ele) => {
          ele.groupNotice = ele.groupNotice.replace(/\\n/g, "\n");
          ele.flag = false;
          if (ele.noticeCreateTime.length > 10) {
            ele.noticeCreateTime = moment(ele.noticeCreateTime).format(
              getI18nPath('dateInfo')
            );
          }

          // 根据 userId 匹配用户信息
          if (ele.userId && groupUserList.length > 0) {
            const user = groupUserList.find(u => u.userId === ele.userId);
            if (user) {
              ele.userHeadUrl = user.userHeadUrl || '';
              ele.userNick = user.userMarkName || user.userGroupNick || user.userNick || user.userName || '';
            } else {
              ele.userHeadUrl = '';
              ele.userNick = '';
            }
          } else {
            ele.userHeadUrl = '';
            ele.userNick = '';
          }
        });

      } else {

        announcementArr.value = [];
      }
    } catch (error) {
      announcementArr.value = [];
    }
  }
  updateTitle();

};

// 新增公告
const addItem = async () => {
  textarea.value = "";
  originalText.value = ""; // 新增时原始文本为空
  addAnnouncement.value = true;
};

// 处理按钮点击
const handleButtonClick = () => {
  if (addAnnouncement.value) {
    // 当前是编辑/新增状态，点击"完成"提交
    submit();
  } else {
    // 当前是列表状态，点击"新增"进入编辑
    addItem();
  }
};

// 提交公告
const submit = async () => {
  if (!textarea.value.trim()) {
    createMessage(getI18nPath('inputAnnouncement'));
    return;
  }

  try {
    // 将换行符转义为 \\n（后端期望的格式）
    const formattedContent = textarea.value.replace(/\n/g, "\\n");
    
    const obj = {
      userId: props.value.userInfoMsg?.id,
      groupId: props.value.nowSession?.thirdID,
      groupNotice: formattedContent,
      groupNoticeId: groupNoticeId.value || "",
    };
    
    const arr = await useAsyncData("updateGroupNotice", obj);
    if (arr.resultCode == 200) {
      const clientMessageId = messageIdGenerator();
      createMessage(getI18nPath('success'));
      
      // 群内同步消息：群公告 + 原始文本（保留换行）
      const newFormattedContent = textarea.value;
      try {
        const sendData = {
          messageType: 0,
          targetID: props.value.nowSession?.thirdID,
          chartType: 1,
          msgContent: getI18nPath('announcementLineBreak') + newFormattedContent,
          messageBody: { clientMessageId }
        };
        sendMessage(sendData);
      } catch (e) {
        console.error('发送群内公告同步消息失败:', e);
      }
      
      addAnnouncement.value = false;
      groupNoticeId.value = null;
      // 通知主窗口刷新群公告
      ipcRenderer.send('refresh-group-notice-from-announcement');
      // 重新获取列表
      updateTitle();
      getList();
    } else {
      createMessage(arr.resultMsg || getI18nPath('failed'));
    }
  } catch (error) {
    createMessage(getI18nPath('failed'));
  }
};

// 处理右键菜单
const handleCardRightClick = (item, event) => {
  // 阻止事件冒泡，避免触发父元素的 closeAllMenus
  event.stopPropagation();
  
  // 检测是否有选中文本
  const selection = window.getSelection();
  const selectedText = selection.toString().trim();
  
  // 如果有选中文本，需要判断右键点击位置是否在选中范围内
  if (selectedText) {
    // 检查右键点击位置是否在选中文本范围内
    const range = selection.getRangeAt(0);
    const rects = range.getClientRects();
    
    let isClickInSelection = false;
    for (let i = 0; i < rects.length; i++) {
      const rect = rects[i];
      if (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      ) {
        isClickInSelection = true;
        break;
      }
    }
    
    // 如果点击位置不在选中文本范围内，不显示菜单
    if (!isClickInSelection) {
      // 关闭所有菜单
      announcementArr.value.forEach((ele) => {
        ele.flag = false;
      });
      return;
    }
    
    hasListSelectedText.value = true;
  } else {
    hasListSelectedText.value = false;
  }
  
  // 所有平台：右键点击触发菜单
  // 关闭其他菜单
  announcementArr.value.forEach((ele) => {
    if (ele !== item) {
      ele.flag = false;
    }
  });
  
  // 显示当前菜单
  item.flag = true;
  
  // 计算菜单位置（基于鼠标点击位置相对于窗口的位置）
  const clickX = event.clientX;
  const clickY = event.clientY;
  
  // 菜单尺寸（估算）
  const menuWidth = 120;
  const menuHeight = hasListSelectedText.value ? 16 : 48; // 根据是否有选中文本调整高度
  
  // 获取窗口尺寸
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  
  // 计算菜单位置（相对于窗口）
  let x = clickX;
  let y = clickY;
  
  // 边界检测：防止菜单超出窗口右边
  if (x + menuWidth > windowWidth) {
    x = windowWidth - menuWidth - 10;
  }
  
  // 边界检测：防止菜单超出窗口底部
  if (y + menuHeight > windowHeight) {
    y = windowHeight - menuHeight - 10;
  }
  
  // 确保不会是负值
  x = Math.max(10, x);
  y = Math.max(10, y);
  
  menuPosition.value = {
    x: x,
    y: y
  };
};

// 处理辅助点击（Mac双指触控）
const handleCardAuxClick = (item, event) => {
  // Mac平台：双指触控触发菜单
  // handleCardRightClick 内部会调用 stopPropagation
  handleCardRightClick(item, event);
};

// 菜单操作
const menuItem = async (item, type) => {
  // 关闭菜单
  item.flag = false;
  
  if (type === '1') {
    // 编辑公告
    addAnnouncement.value = true;
    textarea.value = item.groupNotice;
    originalText.value = item.groupNotice; // 记录原始文本
    groupNoticeId.value = item.groupNoticeId;
  } else if (type === '2') {
    // 删除公告
    try {
      await ElMessageBox.confirm(
        getI18nPath('deleteConfirm'),
        getI18nPath('deleteAnnouncement'),
        {
          confirmButtonText: getI18nPath('confirm'),
          cancelButtonText: getI18nPath('cancel'),
          type: 'warning',
        }
      );
      
      const delResopone = await useAsyncData("delGroupNotice", {
        userId: props.value.userInfoMsg?.id,
        groupNoticeId: item.groupNoticeId,
      });
      
      if (delResopone.resultCode == 200) {
        createMessage(getI18nPath('deleteSuccess'));
        // 通知主窗口刷新群公告
        ipcRenderer.send('refresh-group-notice-from-announcement');
        getList();
      } else {
        createMessage(delResopone.resultMsg || getI18nPath('failed'));
      }
    } catch (error) {
      if (error !== 'cancel') {
        createMessage(getI18nPath('failed'));
      }
    }
  } else if (type === '3') {
    // 复制公告
    try {
      // 检查是否有选中的文本
      const selection = window.getSelection();
      const selectedText = selection.toString().trim();
      
      // 如果有选中文本，复制选中的文本；否则复制整个公告
      const textToCopy = selectedText || item.groupNotice;
      
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        // 兼容方案
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      
      // 清除选择
      selection.removeAllRanges();
      
      createMessage(getI18nPath('copySuccess'));
    } catch (error) {
      console.error('复制失败:', error);
      createMessage(getI18nPath('copyFailed'));
    }
  }
};

// 点击菜单
const clickFlg = (item) => {
  announcementArr.value.forEach((ele) => {
    ele.flag = false;
  });
  item.flag = !item.flag;
};

// 隐藏菜单
const flagShow = () => {
  announcementArr.value.forEach((ele) => {
    ele.flag = false;
  });
};

// 关闭所有菜单（右键菜单专用）
const closeAllMenus = () => {
  announcementArr.value.forEach((ele) => {
    ele.flag = false;
  });
  // 关闭编辑态菜单
  editingMenuFlag.value = false;
};

// 列表空白区点击时，清除文本选中
const clearTextSelection = () => {
  try {
    const selection = window.getSelection && window.getSelection();
    if (selection && selection.removeAllRanges) {
      selection.removeAllRanges();
    }
  } catch (_) {}
  hasListSelectedText.value = false;
};

const handleListClick = (event) => {
  // 仅当点击不在公告文本区域内，才清除选中
  const inText = event?.target?.closest && event.target.closest('.announcement-text');
  if (!inText) {
    clearTextSelection();
  }
  // 同时关闭所有菜单
  flagShow();
};

// 全局点击处理函数
const handleGlobalClick = (event) => {
  // 如果编辑态菜单是打开的，则关闭它
  if (editingMenuFlag.value) {
    editingMenuFlag.value = false;
  }
  
  // 关闭所有公告列表菜单
  announcementArr.value.forEach((ele) => {
    ele.flag = false;
  });

  // 在编辑输入框(.announcement-textarea)内不清除选中；仅在列表文本(.announcement-text)之外才清除
  const inListText = event?.target?.closest && event.target.closest('.announcement-text');
  const inEditor = event?.target?.closest && event.target.closest('.announcement-textarea');
  if (!inListText && !inEditor) {
    try {
      const selection = window.getSelection && window.getSelection();
      if (selection && selection.removeAllRanges) {
        selection.removeAllRanges();
      }
    } catch (_) {}
    hasListSelectedText.value = false;
  }
};

// 键盘事件
const handleKeydown = (event) => {
  if (event.ctrlKey && event.key === 'Enter') {
    submit();
  }
  
  // 处理Enter键的智能列表功能
  if (event.key === 'Enter') {
    handleEnterKey(event);
  }
};

// 处理Enter键的智能列表
const handleEnterKey = (event) => {
  const textarea = event.target;
  const cursorPos = textarea.selectionStart;
  const textBeforeCursor = textarea.value.substring(0, cursorPos);
  const lines = textBeforeCursor.split('\n');
  const currentLine = lines[lines.length - 1];
  
  // 检查当前行是否以列表符号开始（同时捕获内容部分）
  const bulletMatch = currentLine.match(/^(\s*)(•\s)(.*)$/);
  const numberedMatch = currentLine.match(/^(\s*)(\d+\.\s)(.*)$/);
  
  if (bulletMatch) {
    const indent = bulletMatch[1];
    const listMarker = bulletMatch[2];
    const content = bulletMatch[3];
    
    // 如果当前行只有列表符号，没有内容，则取消列表模式
    if (content.trim() === '') {
      event.preventDefault();
      // 删除当前行的列表符号
      const lineStart = cursorPos - currentLine.length;
      const newText = textarea.value.substring(0, lineStart) + '\n' + textarea.value.substring(cursorPos);
      textarea.value = newText;
      textarea.setSelectionRange(lineStart + 1, lineStart + 1);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      // 重置列表状态
      listState.value.type = null;
      listState.value.number = 1;
    } else {
      // 继续添加无序列表
      event.preventDefault();
      const newText = textarea.value.substring(0, cursorPos) + '\n' + indent + '• ' + textarea.value.substring(cursorPos);
      textarea.value = newText;
      textarea.setSelectionRange(cursorPos + indent.length + 3, cursorPos + indent.length + 3);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  } else if (numberedMatch) {
    const indent = numberedMatch[1];
    const currentNumber = parseInt(numberedMatch[2]);
    const content = numberedMatch[3];
    
    // 如果当前行只有列表符号，没有内容，则取消列表模式
    if (content.trim() === '') {
      event.preventDefault();
      // 删除当前行的列表符号
      const lineStart = cursorPos - currentLine.length;
      const newText = textarea.value.substring(0, lineStart) + '\n' + textarea.value.substring(cursorPos);
      textarea.value = newText;
      textarea.setSelectionRange(lineStart + 1, lineStart + 1);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      // 重置列表状态
      listState.value.type = null;
      listState.value.number = 1;
    } else {
      // 继续添加有序列表
      event.preventDefault();
      const nextNumber = currentNumber + 1;
      const newText = textarea.value.substring(0, cursorPos) + '\n' + indent + nextNumber + '. ' + textarea.value.substring(cursorPos);
      textarea.value = newText;
      textarea.setSelectionRange(cursorPos + indent.length + nextNumber.toString().length + 3, cursorPos + indent.length + nextNumber.toString().length + 3);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  } else if (listState.value.type === 'numbered') {
    // 如果当前处于有序列表状态，但当前行不是列表格式，则添加下一个编号
    event.preventDefault();
    const indent = currentLine.match(/^(\s*)/)[1] || '';
    const nextNumber = listState.value.number + 1;
    listState.value.number = nextNumber;
    const newText = textarea.value.substring(0, cursorPos) + '\n' + indent + nextNumber + '. ' + textarea.value.substring(cursorPos);
    textarea.value = newText;
    textarea.setSelectionRange(cursorPos + indent.length + nextNumber.toString().length + 3, cursorPos + indent.length + nextNumber.toString().length + 3);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  } else if (listState.value.type === 'bullet') {
    // 如果当前处于无序列表状态，但当前行不是列表格式，则添加 •
    event.preventDefault();
    const indent = currentLine.match(/^(\s*)/)[1] || '';
    const newText = textarea.value.substring(0, cursorPos) + '\n' + indent + '• ' + textarea.value.substring(cursorPos);
    textarea.value = newText;
    textarea.setSelectionRange(cursorPos + indent.length + 3, cursorPos + indent.length + 3);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
};

// 调试函数
const handleTextareaFocus = () => {
  // 输入框获得焦点时的处理
};

const handleTextareaInput = (value) => {
  // 输入框内容变化时的处理
};

// 工具栏功能函数
const insertSeparator = () => {
  const textarea = document.querySelector('.announcement-textarea textarea');
  if (textarea) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    
    // 插入分隔符 - 直接换行
    const separatorText = selectedText ? `\n${selectedText}` : '\n';
    const newText = textarea.value.substring(0, start) + separatorText + textarea.value.substring(end);
    
    // 更新 Vue 响应式数据
    textarea.value = newText;
    textarea.focus();
    textarea.setSelectionRange(start + separatorText.length, start + separatorText.length);
    
    // 触发 input 事件以更新 v-model
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
};

const insertBulletList = () => {
  const textarea = document.querySelector('.announcement-textarea textarea');
  if (textarea) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    
    // 重置列表状态为无序列表
    listState.value.type = 'bullet';
    listState.value.number = 1;
    
    const bulletText = selectedText ? `• ${selectedText}` : '• ';
    const newText = textarea.value.substring(0, start) + bulletText + textarea.value.substring(end);
    
    // 更新 Vue 响应式数据
    textarea.value = newText;
    textarea.focus();
    textarea.setSelectionRange(start + bulletText.length, start + bulletText.length);
    
    // 触发 input 事件以更新 v-model
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
};

const insertNumberedList = () => {
  const textarea = document.querySelector('.announcement-textarea textarea');
  if (textarea) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    
    // 重置列表状态为有序列表
    listState.value.type = 'numbered';
    listState.value.number = 1;
    
    const numberedText = selectedText ? `1. ${selectedText}` : '1. ';
    const newText = textarea.value.substring(0, start) + numberedText + textarea.value.substring(end);
    
    // 更新 Vue 响应式数据
    textarea.value = newText;
    textarea.focus();
    textarea.setSelectionRange(start + numberedText.length, start + numberedText.length);
    
    // 触发 input 事件以更新 v-model
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }
};

// 关闭窗口
const closeWindow = () => {
  window.close();
};
</script>

<style scoped>
.announcement-window {
  width: 100%;
  height: 100vh;
  background-color: #F7F7F7;
  display: flex;
  flex-direction: column;
  transition: background-color 0.3s ease;
  -webkit-app-region: no-drag;
}

/* 编辑状态时的背景色 */
.announcement-window.editing {
  background-color: #FFFFFF;
}

.window-header {
  height: 40px;
  background-color: #F7F7F7;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  transition: background-color 0.3s ease;
  position: relative;
}

.window-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  -webkit-app-region: drag;
  z-index: 0;
}

/* 编辑状态时窗口标题栏背景色 */
.announcement-window.editing .window-header {
  background-color: #FFFFFF;
}

.window-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  position: relative;
  z-index: 2;
  -webkit-app-region: no-drag;
  cursor: pointer;
}
.toolbar-left{
  display: flex;
  gap: 10px;
}

.toolbar-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 4px;
  cursor: pointer;
  background: transparent;
}

.toolbar-item:hover {
  background: #f0f0f0;
}

.toolbar-item:active {
  background: #e0e0e0;
  transform: scale(0.95);
}

.toolbar-item-img{
  width: 20px;
  height: 20px;
  pointer-events: none;
}

.close-btn {
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  font-size: 16px;
  cursor: pointer;
  color: #666;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: #e0e0e0;
  color: #333;
}
.title{
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0px 20px;
  margin-top: 10px;
  background-color: #F7F7F7;
  transition: background-color 0.3s ease;
}

/* 编辑状态时标题栏背景色 */
.announcement-window.editing .title {
  background-color: #FFFFFF;
}
.add-announcement{
  font-family: PingFang SC;
  font-weight: 500;
  font-size: 14px;
  color: #FFFFFF;
  padding: 8px 14px;
  background-color: #3D8AF5;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.add-announcement:hover{
  background-color: #2a7de3;
}

/* 当群公告为空时的样式 */
.add-announcement.empty-content {
  background-color: #7BBAFF;
}

/* 禁用状态样式 */
.add-announcement.disabled {
  background-color: #7BBAFF;
  cursor: not-allowed;
  opacity: 0.6;
}

.add-announcement.disabled:hover {
  background-color: #7BBAFF;
}

.window-content {
  flex: 1;
  padding: 20px;
  overflow: hidden;
  -webkit-app-region: no-drag;
 
}

/* 编辑状态时移除padding */
.announcement-window.editing .window-content {
  padding: 0px;
  border-top: 2px solid #F7F7F7;
  margin-top: 10px;
}

.add-announcement-section {
  margin-bottom: 20px;
  background-color: #ffffff;
  border-radius: 8px;
  -webkit-app-region: no-drag;
  /* height: 100%; */
  
  /* padding: 16px; */
}

.announcement-textarea {
  width: 100%;
  min-height: 200px;
  height: calc(100vh - 120px);
}

.announcement-textarea :deep(.el-textarea__inner) {
  min-height: 200px;
  height: 100%;
  font-size: 14px;
  line-height: 1.5;
  border: none !important;
  border-radius: 0px;
  padding: 12px 20px;
  background-color: #fff;
  color: #333;
  cursor: text;
  box-shadow: none !important;
  overflow-y: auto;
  word-wrap: break-word;
  white-space: pre-wrap;
  -webkit-app-region: no-drag;
  caret-color: #333;
  pointer-events: auto;
}

.announcement-textarea :deep(.el-textarea__inner):focus {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}

/* 确保所有状态下都没有边框 */
.announcement-textarea :deep(.el-textarea__inner):hover {
  border: none !important;
  box-shadow: none !important;
}

.announcement-textarea :deep(.el-textarea__inner):active {
  border: none !important;
  box-shadow: none !important;
}

.action-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 16px;
}

.announcement-list {
  max-height: 100%;
  overflow-y: auto;
  padding-right: 8px;
}

/* 自定义滚动条样式 */
.announcement-list::-webkit-scrollbar {
  width: 6px;
}

.announcement-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.announcement-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.announcement-list::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.announcement-item {
  padding: 16px;
  position: relative;
  background-color: #fff;
  border-radius: 6px;
  margin-bottom: 20px;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.announcement-item:hover {
  background-color: #ECECEC;
}

.announcement-item:active {
  background-color: #ECECEC;
}

.announcement-item:last-child {
  border-bottom: none;
}
.user-info{
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  object-fit: cover;
  flex-shrink: 0;
}

.name-time{
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  flex: 1;
}
.edit-icon{
  width: 20px;
  height: 20px;
  cursor: pointer;
}
.edit-icon-img{
  width: 100%;
  height: 100%;
}
.delete-icon{
  width: 20px;
  height: 20px;
  cursor: pointer;
}
.delete-icon-img{
  width: 100%;
  height: 100%;
}
.name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  max-width: 100%;
}

/* authBadge 组件样式适配 */
.name :deep(.auth-container) {
  max-width: 100%;
  display: inline-flex;
  align-items: center;
}

.name :deep(.auth-container) .nickname {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

/* 用户认证样式 */
.name :deep(.auth-container) .user-auth-icon {
  width: 14px;
  height: 14px;
  margin-right: 4px;
  flex-shrink: 0;
}

.announcement-date {
  font-size: 12px;
  color: #999;
}

.announcement-content {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.announcement-text {
  flex: 1;
  font-size: 14px;
  line-height: 1.5;
  color: #333;
  white-space: pre-wrap;
  word-break: break-word;
  user-select: text;
  cursor: text;
}

/* 公告编辑复制菜单 */
.context-menu {
  position: fixed;
  background: #FFFFFF;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  z-index: 1000;
 
  padding: 4px 0;
  animation: fadeIn 0.15s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.menu-item {
  padding: 10px 16px;
  font-size: 14px;
  color: #333;
  cursor: pointer;
  transition: background-color 0.2s ease;
  display: flex;
  align-items: center;
}

.menu-item:hover {
  background-color: #F5F5F5;
}

.menu-item.delete {
  color: #FF4D4F;
}

.menu-item.delete:hover {
  background-color: #FFF1F0;
}

.menu-item span {
  flex: 1;
}

.empty-state {
  text-align: center;
  padding: 40px 0;
}

.mb-10 {
  margin-bottom: 10px;
  height: calc(100vh - 120px);
  position: relative; /* 为编辑态菜单定位提供上下文 */
  -webkit-app-region: no-drag;
}




</style>
