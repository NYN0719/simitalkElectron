<template>
  <div class="group-auto-translate-switch" @click="handleTranslateSwitch">
    {{
      translateSwitch
        ? getI18nPath("turnOffAutoTranslate")
        : getI18nPath("turnOnAutoTranslate")
    }}
  </div>
</template>
<script setup>
import { computed } from "vue";
import { useChatStore } from "@/store/pinia";
import useI18nPath from "@/hook/useI18n";
import { useAsyncData } from "@/api/index";
import { getUserInfo } from "@/store";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const chatStore = useChatStore();
const translateSwitch = computed(() => {
  return chatStore.chatAutoTranslate;
});

const handleTranslateSwitch = async () => {
  if(chatStore.nowSession.thirdType===1){
  const userInfo = await getUserInfo();
  const autoTranslate = chatStore.chatAutoTranslate ? 0 : 1;
  const data = {
    userId: userInfo.id,
    groupId: chatStore.nowSession.thirdID,
    autoTranslate,
  };
  await useAsyncData("groupUpdateUserSetting", data);
  getGroupInfo();
  // 清理翻译缓存
  chatStore.clearTranslateMsgMap();
}else{
  // 个人 维护本地问题
  const autoTranslate = chatStore.chatAutoTranslate ? 0 : 1;

}
};
// 获取群组信息
const getGroupInfo = async () => {
  const userInfo = await getUserInfo();
  const data = { userId: userInfo.id, groupId: chatStore.nowSession.thirdID };
  const groupInfo = await useAsyncData("simpleGroupInfo", data);
  chatStore.setchatAutoTranslate(groupInfo.content.groupInfo.autoTranslate);
};
</script>
<style lang="less" scoped>
.group-auto-translate-switch {
  display: inline-block;
  padding: 4px 16px;
  border-radius: 10px;
  width: auto;
  background: #999;
  text-align: center;
  color: #fff;
  cursor: pointer;
  font-size: 12px;
  cursor: pointer;
}
</style>
