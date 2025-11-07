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
        {{ getI18nPath('groupCurrenPersonNum') }}
        {{ objectInfo?.groupCurrenPersonNum }}）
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
        {{ getI18nPath('groupDesc') }}
      </div>
      <div class="protocol-content-button" @click="handleOpen">
        <el-button
          type="primary"
          @click="handleOpen"
          :disabled="objectInfo?.groupUserReport"
        >
          {{ getI18nPath('joinGroup') }}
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
      <div class="protocol-content-button">
        <el-button type="primary" @click="handleOpen"> {{ getI18nPath('addFriend') }} </el-button>
      </div>
    </div>
  </el-dialog>
  <AddFriendReqDialog v-model:visible="addFriendShow" :userId="id ? Number(id) : 0" />
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import { User } from "@element-plus/icons-vue";
import { ElDialog, ElImage, ElIcon, ElButton } from "element-plus";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
import CryptoJS from "crypto-js";
import AddFriendReqDialog from "@/components/addFriendReqDialog.vue";


const { ipcRenderer } = window.electron;
const chatStore = useChatStore();

const emit = defineEmits(["open", "close"]);

// 安全地获取 i18n 路径


// 内部状态管理
const visible = ref(false); // 是否显示
const type = ref("group"); // 类型
const id = ref(null); // 解密后的ID
const objectInfo = ref({}); // 对象信息
const isRequesting = ref(false); // 防止重复请求
const addFriendShow = ref(false); // 添加好友弹窗显示状态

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

// 处理协议显示遮罩层事件
const handleProtocolShowModal = async (event, data) => {
  // 防止重复请求
  // if (isRequesting.value) {
  //   return;
  // }

  // 检查是否包含 groupChatId 或 chatId
  const hasGroupChatId = data.groupChatId || data.groupId;
  const hasChatId = data.friendId || data.chatId || data.userId;

  // 如果都不包含，不处理
  if (!hasGroupChatId && !hasChatId) {
    return;
  }

  // isRequesting.value = true;

  try {
    const userInfo = await getUserInfo();
    // 处理群聊协议
    if (hasGroupChatId) {
      let encryptedGroupId = String(data.groupChatId || data.groupId);

      // 修复 URL 参数中可能被替换的空格（URL 会将 + 解码为空格）
      encryptedGroupId = encryptedGroupId.replace(/ /g, "+");

      // 解密 groupId
      const decryptedGroupId = decryptWithFixedKey(encryptedGroupId);

      // 验证解密后的 ID 是否有效（应该是数字）
      if (
        !decryptedGroupId ||
        decryptedGroupId === encryptedGroupId ||
        !/^\d+$/.test(decryptedGroupId)
      ) {
        return;
      }

      const groupId = String(decryptedGroupId).trim();

      // 设置类型和ID，供 handleOpen 使用
      type.value = "group";
      id.value = groupId;

      try {
        // 获取群信息
        const reData = {
          userId: userInfo.id,
          groupId: groupId, // 使用解密后的 ID
        };
        const res = await useAsyncData("getH5ToGroupInfo", reData);
        console.log(res);
        if (res?.resultCode == 200) {
          objectInfo.value = res?.content;
          if (res?.content?.userGroupState == 0) {
            // 确保切换到聊天页面
            chatStore.setNavInd(1);
            // 查找会话列表中是否已有该群组
            const targetSession = chatStore.sessionList.find((session) => {
              return String(session.thirdID) === String(groupId);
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
                thirdID: groupId,
                chartType: 1,
                sessionPic: objectInfo.value?.groupHeadUrl,
                sessionName: objectInfo.value?.groupName,
              });
            }
            await nextTick();
            const currentSessionId = chatStore.nowSession?.thirdID || "";
            const targetId = groupId;
            if (
              currentSessionId === targetId &&
              (!chatStore.chatList || chatStore.chatList.length === 0)
            ) {
              await chatStore.getChaList({
                thirdID: groupId,
                isFirst: true,
                latest: true,
              });
              await nextTick();
            }

            visible.value = false;
          } else {
            console.log("不在群显示弹框是否加入");
            // 不在群显示弹框是否加入
            visible.value = true;
          }
        } else {
          visible.value = false;
        }
      } catch (apiError) {
        visible.value = false;
      } finally {
        isRequesting.value = false;
      }
    }
    // 处理用户聊天协议
    else if (hasChatId) {
      // 支持 friendId、chatId、userId 三种参数名
      let encryptedUserId = String(data.friendId || data.chatId || data.userId);
      // 修复 URL 参数中可能被替换的空格（URL 会将 + 解码为空格）
      encryptedUserId = encryptedUserId.replace(/ /g, "+");

      // 解密 userId
      const decryptedUserId = decryptWithFixedKey(encryptedUserId);
      // 验证解密后的 ID 是否有效（应该是数字）
      if (
        !decryptedUserId ||
        decryptedUserId === encryptedUserId ||
        !/^\d+$/.test(decryptedUserId)
      ) {
        return;
      }
      const userId = String(decryptedUserId).trim();

      // 设置类型和ID，供 handleOpen 使用
      type.value = "user";
      id.value = userId;
      window.api.getFriendByUserId(userId).then(async (res) => {
        if (res) {
          // 设置好友信息
          objectInfo.value = res;
          // 确保切换到聊天页面
          chatStore.setNavInd(1);
          // 查找会话列表中是否已有该会话（私聊类型）
          const targetSession = chatStore.sessionList.find((session) => {
            return String(session.thirdID) === String(userId) && session.thirdType === 0;
          });
          if (targetSession) {
            // 如果会话列表中存在，选中这个会话并显示聊天记录
            await chatStore.changeNowSession({
              thirdID: targetSession.thirdID,
              chartType: targetSession.thirdType,
              sessionPic: targetSession.sessionPic,
              sessionName: targetSession.sessionName,
            });
            await nextTick();
            const currentSessionId = chatStore.nowSession?.thirdID || "";
            const targetId = userId;
            if (
              currentSessionId === targetId &&
              (!chatStore.chatList || chatStore.chatList.length === 0)
            ) {
              await chatStore.getChaList({
                thirdID: userId,
                isFirst: true,
                latest: true,
              });
              await nextTick();
            }
          } else {
            // 如果会话列表中不存在，创建一个新会话
            await chatStore.changeNowSession({
              thirdID: userId,
              chartType: 0,
              sessionPic: res?.userHeadUrl,
              sessionName: res?.userNick,
            });
            await nextTick();
            const currentSessionId = chatStore.nowSession?.thirdID || "";
            const targetId = userId;
            if (
              currentSessionId === targetId &&
              (!chatStore.chatList || chatStore.chatList.length === 0)
            ) {
              await chatStore.getChaList({
                thirdID: userId,
                isFirst: true,
                latest: true,
              });
              await nextTick();
            }
          }
          visible.value = false;
        } else {
          // 再次检查本地是否有这个好友
          const localFriend = await window.api.getFriendByUserId(userId);
          if (localFriend) {
            // 如果本地有这个好友，检查左侧是否有这个会话
            // 确保切换到聊天页面
            chatStore.setNavInd(1);
            // 查找会话列表中是否已有该会话
            const targetSession = chatStore.sessionList.find((session) => {
              return String(session.thirdID) === String(userId) && session.thirdType === 0;
            });
            if (targetSession) {
              // 如果会话列表中存在，选中这个会话并显示聊天记录
              await chatStore.changeNowSession({
                thirdID: targetSession.thirdID,
                chartType: targetSession.thirdType,
                sessionPic: targetSession.sessionPic,
                sessionName: targetSession.sessionName,
              });
              await nextTick();
              const currentSessionId = chatStore.nowSession?.thirdID || "";
              const targetId = userId;
              if (
                currentSessionId === targetId &&
                (!chatStore.chatList || chatStore.chatList.length === 0)
              ) {
                await chatStore.getChaList({
                  thirdID: userId,
                  isFirst: true,
                  latest: true,
                });
                await nextTick();
              }
            } else {
              // 如果左侧没有这个会话，创建一个新会话
              objectInfo.value = localFriend;
              await chatStore.changeNowSession({
                thirdID: userId,
                chartType: 0,
                sessionPic: localFriend?.userHeadUrl,
                sessionName: localFriend?.userNick,
              });
              await nextTick();
              const currentSessionId = chatStore.nowSession?.thirdID || "";
              const targetId = userId;
              if (
                currentSessionId === targetId &&
                (!chatStore.chatList || chatStore.chatList.length === 0)
              ) {
                await chatStore.getChaList({
                  thirdID: userId,
                  isFirst: true,
                  latest: true,
                });
                await nextTick();
              }
            }
            visible.value = false;
          } else {
            // 如果本地没有这个好友，显示添加好友弹窗
            // 需要从服务器获取用户信息
            try {
              const userInfoRes = await useAsyncData("userUserInfo", {
                userId: userId,
              });
              if (userInfoRes?.resultCode == 200) {
                objectInfo.value = userInfoRes?.content?.data;
                visible.value = true;
              } else {
                visible.value = false;
              }
            } catch (apiError) {
              visible.value = false;
            }
          }
        }
      });
    }
  } catch (error) {
    await nextTick();
    visible.value = false;
    isRequesting.value = false;
  }
};

// 处理打开按钮（加入群聊或添加好友）
const handleOpen = async () => {
  if (!type.value || !id.value) {
    return;
  }

  // 如果是群组，处理加入群聊
  if (type.value === 'group') {
    // 如果开启了邀请确认，不允许直接加入
    if (objectInfo.value?.groupUserReport) {
      return;
    }
    
    const userInfo = await getUserInfo();
    const res = await useAsyncData("joinToTheGroup", {
      beInvitedUserId: userInfo.id,
      groupId: id.value,
      joinGroupType: 2,
    });
    
    if (res?.resultCode == 200) {
      visible.value = false;
      // 加入成功后，切换到该群聊
      await chatStore.changeNowSession({
        thirdID: id.value,
        chartType: 1,
        sessionPic: objectInfo.value?.groupHeadUrl,
        sessionName: objectInfo.value?.groupName,
      });
    }
  } 
  // 如果是用户，处理添加好友或打开聊天
  else if (type.value === 'user') {
    
    visible.value = false;
    
    // 确保切换到聊天页面
    chatStore.setNavInd(1);
    
    const targetId = String(id.value);
    
    // 查找对应的会话
    const targetSession = chatStore.sessionList.find((session) => {
      return String(session.thirdID) === targetId && session.thirdType === 0;
    });
    
    if (targetSession) {
      // 如果找到会话，直接打开
      if (chatStore.changeNowSession) {
        await chatStore.changeNowSession({
          thirdID: targetSession.thirdID,
          chartType: targetSession.thirdType,
          sessionPic: targetSession.sessionPic,
          sessionName: targetSession.sessionName,
        });
      }
    } else {
      addFriendShow.value = true;
    }
  }
  
  emit("open", {
    type: type.value,
    id: id.value,
  });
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
