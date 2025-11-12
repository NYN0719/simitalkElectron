<template>
  <el-dialog
    :model-value="props.visible"
    :title="getI18nPath('addFriendTittle')"
    style="width: 30%; border-radius: 10px"
    @close="cancle"
    append-to-body
  >
    <div>
      <el-input
        v-model="greetWord"
        :placeholder="getI18nPath('sendGreet')"
        maxlength="32"
      >
        <template #prepend>{{ getI18nPath("greet") }}</template>
      </el-input>
    </div>

    <div style="margin-top: 20px;">
      <el-input
        v-model="notesWord"
        :placeholder="getI18nPath('setFriendRemark')"
        maxlength="15"
      >
        <template #prepend>{{ getI18nPath("remark") }}</template>
      </el-input>
    </div>
    <template #footer>
      <div>
        <el-button @click="cancle">{{ getI18nPath("cancel") }}</el-button>
        <el-button type="primary" @click="addFriendSend">
          {{ getI18nPath("send") }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref } from "vue";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { createMessage } from "@/common/plugins/globalMessage";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import { ElMessage } from "element-plus";
import useI18nPath from "@/hook/useI18n";
import { useChatStore } from "@/store/pinia";
const { getI18nPath,code2Translate } = useI18nPath(__I18N_PATH__);
const greetWord = ref("");
const notesWord = ref("");
const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  userId: {
    type: Number,
    default: 0,
  },
});
const emit = defineEmits(["update:visible"]);
const chatStore = useChatStore();
const addFriendSend = async () => {
  const userInfo = await getUserInfo();
  const reData = {
    userId: userInfo.id,
    friendUserId: props.userId,
    reqContent: greetWord.value,
    friendMarkName: notesWord.value,
    requestSource: 1,
  };
  const userAddFriendObj = await useAsyncData("userAddFriend", reData);
  if (userAddFriendObj.resultCode === "200") {
    createMessage(getI18nPath("sended"));
    sendMessage({
      messageType: 21,
      targetID: props.userId,
      chartType: 0,
    });
    cancle();
    // 添加好友后再次判断是否是好友
    setTimeout(() => {
       chatStore.getIsFriendFn(props.userId);
    }, 300);
  } else {
    createMessage(code2Translate(userAddFriendObj.resultCode,userAddFriendObj.resultDesc,userAddFriendObj.content.data));
  }
};
const cancle = () => {
  emit("update:visible", false);
  greetWord.value = "";
  notesWord.value = "";
};
</script>

<style scoped></style>
