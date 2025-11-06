<template>
  <el-dialog
    v-model="visible"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    @close="handleClose"
    class="protocol-dialog"
    center
    style="border-radius: 15px"
  >
    <div class="protocol-content" v-if="type == 'group'">
      <img :src="objectInfo?.groupHeadUrl" alt="" class="avatar-image" />
      <div class="protocol-content-title">
        {{ objectInfo?.groupName }}
      </div>

      <div class="protocol-content-subtitle">
        群成员（{{ objectInfo?.groupCurrenPersonNum }}）
      </div>
      <div
        class="protocol-content-introduction"
        v-if="objectInfo?.groupIntroduction"
      >
        {{ objectInfo?.groupIntroduction }}
      </div>
      <div
        class="protocol-content-groupUserReport"
        v-if="objectInfo?.groupUserReport"
      >
        群聊开启邀请确认，暂不支持扫码加入
      </div>
      <div class="protocol-content-button" @click="joinGroup">
        <el-button
          type="primary"
          @click="handleOpen"
          :disabled="objectInfo?.groupUserReport"
        >
          加入群聊
        </el-button>
      </div>
    </div>
    <div class="protocol-content" v-else>
      <img :src="objectInfo?.userHeadUrl" alt="" class="avatar-image" />
      <div class="protocol-content-title">
        {{ objectInfo?.userNick }}
      </div>
      <div class="protocol-content-subtitle" style="margin-bottom: 0px">
        {{ objectInfo?.userSignature }}
      </div>
      <div class="protocol-content-subtitle" style="margin-bottom: 20px">
        ID：{{ objectInfo?.userName }}
      </div>
      <div class="protocol-content-button" @click="addFriend">
        <el-button type="primary"> 添加好友 </el-button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import { User } from "@element-plus/icons-vue";
import { ElDialog, ElImage, ElIcon, ElButton } from "element-plus";
import useI18nPath from "@/hook/useI18n";
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import CryptoJS from "crypto-js";

const { ipcRenderer } = window.electron;
const chatStore = useChatStore();

const emit = defineEmits(["open", "close"]);

// 安全地获取 i18n 路径
const { getI18nPath } = useI18nPath(
  "message.renderer.components.protocolModal"
);

// 内部状态管理
const visible = ref(false); // 是否显示
const type = ref("group"); // 类型
const id = ref(null); // 解密后的ID
const objectInfo = ref({}); // 对象信息
const isRequesting = ref(false); // 防止重复请求

// AES 解密函数 - 使用固定的 KEY 和 IV (AES/CBC/PKCS5Padding)
const decryptWithFixedKey = (encryptedText) => {
  try {
    // 测试环境的固定 KEY 和 IV
    const KEY = "Gmy9fPHYFT5x4y9N62QwsTNwZCDW7JWE";
    const IV = "f6zzp2nxmtmshppf";

    // 将 KEY 和 IV 转换为 WordArray (UTF-8 编码)
    const keyWordArray = CryptoJS.enc.Utf8.parse(KEY);
    const ivWordArray = CryptoJS.enc.Utf8.parse(IV);

    // CryptoJS.AES.decrypt 会自动处理 base64 编码的密文
    // 执行解密操作 (AES/CBC/PKCS5Padding)
    const decrypted = CryptoJS.AES.decrypt(encryptedText, keyWordArray, {
      iv: ivWordArray,
      mode: CryptoJS.mode.CBC, // CBC 模式
      padding: CryptoJS.pad.Pkcs7, // PKCS7 填充 (等同于 PKCS5Padding)
    });

    // 转换为 UTF-8 字符串
    const decryptedText = CryptoJS.enc.Utf8.stringify(decrypted);

    // 清理结果：去除空白字符和不可见字符
    const cleaned = decryptedText
      ? decryptedText.trim().replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
      : "";

    return cleaned || encryptedText; // 如果解密失败，返回原始值
  } catch (error) {
    return encryptedText; // 解密失败，返回原始值
  }
};

// 解密并验证 ID
const decryptAndValidateId = (encryptedId) => {
  if (!encryptedId) return null;
  
  // 修复 URL 参数中可能被替换的空格（URL 会将 + 解码为空格）
  const fixedId = String(encryptedId).replace(/ /g, "+");
  
  // 解密
  const decryptedId = decryptWithFixedKey(fixedId);
  
  // 验证解密后的 ID 是否有效（应该是数字）
  if (
    !decryptedId ||
    decryptedId === fixedId ||
    !/^\d+$/.test(decryptedId)
  ) {
    return null;
  }
  
  return String(decryptedId).trim();
};

// 打开会话并加载聊天记录
const openSessionAndLoadChat = async (targetId, chartType, sessionInfo) => {
  // 确保切换到聊天页面
  if (chatStore.navInd !== 1) {
    chatStore.setNavInd(1);
  }
  // 查找会话列表中是否已有该会话
  const targetSession = chatStore.sessionList.find((session) => {
    return String(session.thirdID) === String(targetId);
  });
  
  if (targetSession) {
    // 如果会话列表中存在，使用会话信息
    await chatStore.changeNowSession({
      thirdID: targetSession.thirdID,
      chartType: targetSession.thirdType,
      sessionPic: targetSession.sessionPic,
      sessionName: targetSession.sessionName,
    });
  } else {
    // 如果会话列表中不存在，创建新会话
    await chatStore.changeNowSession({
      thirdID: targetId,
      chartType: chartType,
      sessionPic: sessionInfo?.pic,
      sessionName: sessionInfo?.name,
    });
  }
  
  // 等待 UI 更新
  await nextTick();
  
  // 确保聊天记录已加载
  const currentSessionId = String(chatStore.nowSession?.thirdID || "");
  if (
    currentSessionId === String(targetId) &&
    (!chatStore.chatList || chatStore.chatList.length === 0)
  ) {
    await chatStore.getChaList({
      thirdID: targetId,
      isFirst: true,
      latest: true,
    });
    await nextTick();
  }
};

// 处理群聊协议
const handleGroupChat = async (groupId, userInfo) => {
  type.value = "group";
  id.value = groupId;
  
  try {
    // 获取群信息
    const res = await useAsyncData("getH5ToGroupInfo", {
      userId: userInfo.id,
      groupId: groupId,
    });
    
    if (res?.resultCode !== 200) {
      visible.value = false;
      return;
    }
    
    objectInfo.value = res?.content;
    
    // 如果用户已在群中，直接打开会话
    if (res?.content?.userGroupState === 0) {
      await openSessionAndLoadChat(groupId, 1, {
        pic: objectInfo.value?.groupHeadUrl,
        name: objectInfo.value?.groupName,
      });
      visible.value = false;
    } else {
      // 不在群中，显示加入群聊弹框
      visible.value = true;
    }
  } catch (error) {
    console.error("获取群信息失败:", error);
    visible.value = false;
  }
};

// 处理用户聊天协议
const handleUserChat = async (userId) => {
  type.value = "user";
  id.value = userId;
  
  try {
    // 检查是否是好友
    const isFriend = await window.api.getFriendByUserId(userId);
    
    if (isFriend) {
      // 是好友，直接打开会话
      await openSessionAndLoadChat(userId, 0, {
        pic: objectInfo.value?.userHeadUrl,
        name: objectInfo.value?.userNick,
      });
      visible.value = false;
    } else {
      // 不是好友，显示添加好友弹框
      // 获取用户信息用于显示
      try {
        const userInfoRes = await useAsyncData("userUserInfo", {
          userId: userId,
        });
        
        if (userInfoRes?.resultCode === 200) {
          objectInfo.value = userInfoRes?.content?.data;
          visible.value = true;
        } else {
          visible.value = false;
        }
      } catch (apiError) {
        console.error("获取用户信息失败:", apiError);
        visible.value = false;
      }
    }
  } catch (error) {
    console.error("检查好友关系失败:", error);
    visible.value = false;
  }
};

// 处理协议显示遮罩层事件
const handleProtocolShowModal = async (event, data) => {
  // 防止重复请求
  if (isRequesting.value) {
    return;
  }

  // 检查是否包含 groupChatId 或 chatId
  const hasGroupChatId = data.groupChatId || data.groupId;
  const hasChatId = data.friendId || data.chatId || data.userId;

  // 如果都不包含，不处理
  if (!hasGroupChatId && !hasChatId) {
    return;
  }

  isRequesting.value = true;

  try {
    const userInfo = await getUserInfo();
    // 处理群聊协议
    if (hasGroupChatId) {
      const encryptedGroupId = data.groupChatId || data.groupId;
      const groupId = decryptAndValidateId(encryptedGroupId);
      
      if (!groupId) {
        return;
      }
      
      await handleGroupChat(groupId, userInfo);
    }
    // 处理用户聊天协议
    else if (hasChatId) {
      const encryptedUserId = data.friendId || data.chatId || data.userId;
      const userId = decryptAndValidateId(encryptedUserId);
      
      if (!userId) {
        return;
      }
      
      await handleUserChat(userId);
    }
  } catch (error) {
    console.error("处理协议调用失败:", error);
    visible.value = false;
  } finally {
    isRequesting.value = false;
  }
};

// 处理加入群聊按钮
const handleOpen = async () => {
  const userInfo = await getUserInfo();
  const res = await useAsyncData("joinToTheGroup", {
    beInvitedUserId: userInfo.id,
    groupId: id.value,
    joinGroupType: 2,
  });
  console.log(res.resultCode);
};

// 处理关闭
const handleClose = () => {
  visible.value = false;
  emit("close");
};

// 监听 IPC 事件
onMounted(() => {
  ipcRenderer.on("protocol-show-modal", handleProtocolShowModal);
});

// 清理 IPC 事件监听
onUnmounted(() => {
  ipcRenderer.removeListener("protocol-show-modal", handleProtocolShowModal);
});
</script>

<style scoped lang="less">
:deep(.protocol-dialog) {
  .el-dialog__body {
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
}

.protocol-content {
  display: flex;
  flex-direction: column;
  align-items: center;

  .avatar-image {
    width: 100px;
    height: 100px;
    border-radius: 15px;
    margin-bottom: 10px;
  }
  .protocol-content-title {
    font-size: 16px;
    font-weight: 700;
    color: #000;
    margin-bottom: 5px;
    font-family: "PingFang SC";
  }
  .protocol-content-subtitle {
    font-size: 14px;
    color: #000;
    margin-bottom: 10px;
    font-family: "PingFang SC";
  }
  .protocol-content-introduction {
    font-size: 14px;
    color: #000;
    margin-bottom: 20px;
    font-family: "PingFang SC";
    line-height: 1.5;
    padding: 0 40px;
    max-height: 100px;
    overflow-y: auto;
  }
  .protocol-content-groupUserReport {
    font-size: 14px;
    color: red;
    margin-bottom: 10px;
    font-family: "PingFang SC";
  }
  .protocol-content-button {
    width: 125px;
    height: 34px;
    border-radius: 4px;
    text-align: center;
    line-height: 34px;
    // background: #409EFF;
    color: #fff;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    :deep(.el-button) {
      width: 100%;
      height: 100%;
    }
  }
}
</style>

