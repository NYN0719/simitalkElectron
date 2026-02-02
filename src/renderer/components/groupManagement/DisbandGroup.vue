<template>
  <div class="disband-group">
    <div class="container">
      <span class="title-text"> {{ getI18nPath('disbandGroup') }}</span>
      <span class="btn" @click="handleDisbandGroup"> {{ getI18nPath('disbandGroup') }}</span>
    </div>
  </div>
</template>

<script setup>
import useI18nPath from "@/hook/useI18n";
import { useAsyncData } from "@/api";
import { getUserInfo } from "@/store";
import { ElMessageBox } from "element-plus";
import { createMessage } from "@/common/plugins/globalMessage";
const { ipcRenderer } = window.electron;
import { getGroupList } from "@/common/utils/init";
import { messageIdGenerator } from "@/common/utils/encrypt";

const { getI18nPath, code2Translate } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  groupId: {
    type: String,
    required: true
  }
});

const handleDisbandGroup = async () => {
  const msg = getI18nPath("disbandGroupTips");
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
    const userInfo = await getUserInfo();
    const res = await useAsyncData('dissGroup', {
      userId: userInfo.id,
      groupId: props.groupId,
    })
    if (res?.resultCode == 200) {
      const messageId = messageIdGenerator();
      const clientMessageId = messageIdGenerator();
      const messageDatetime = `${Math.floor(Date.now() / 1000)}`;
      await ipcRenderer.invoke("sendMessage", {
        messageType: 100,
        groupId: props.groupId,
        sendUserId: userInfo.id,
        messageId,
        clientMessageId,
        messageDatetime,
        msgTime: Date.now(),
      });
      createMessage(getI18nPath('disbandGroupSuccess'))
      ipcRenderer.send("messageToMain", {
        type: "refreshGroupDetail",
      });
      await getGroupList();
      setTimeout(() => {
        window.close();
      }, 500);
    } else {
      createMessage(code2Translate(res?.resultCode))
    }
  })
}
</script>

<style scoped lang="less">
.disband-group {
  min-height: 400px;
  padding: 20px;
  font-size: 14px;

  .container {
    height: 65px;
    display: flex;
    align-items: center;
    border-radius: 10px;
    background: #fff;
    border: 1px solid #C8C8C8;
    justify-content: space-between;
    padding: 0 20px;

    .title-text {
      color: #333;
    }

    .btn {
      font-size: 14px;
      color: #333;
      background: #EAEAEA;
      border-radius: 6px;
      padding: 10px 13px;
      cursor: pointer;

      &:hover {
        background: #d6d6d6;
      }
    }
  }
}
</style>