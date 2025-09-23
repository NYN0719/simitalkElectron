// 黑名单逻辑,加入黑名单,更新nowSession
import { ElMessageBox, ElMessage } from "element-plus";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
import {
  getFriendList as syncFriendListToDB,
  getBlacklistList as syncBlacklistListToDB,
} from "@/common/utils/init";
import { createMessage } from "@/common/plugins/globalMessage";

const { getI18nPath } = useI18nPath("message.renderer.hook.useBlack");
export default function useBlack() {
  async function batchAddBlack(friendUserIds) {
    await ElMessageBox.confirm(
      getI18nPath("addBlackTips"),
      getI18nPath("addBlack"),
      {
        confirmButtonText: getI18nPath("confirm"),
        cancelButtonText: getI18nPath("cancel"),
        customClass: "group-name-confirm-dialog",
      }
    );
    const userInfo = await getUserInfo();
    return new Promise(async (resolve, reject) => {
      try {
        const reData = {
          userId: userInfo.id,
          friendUserIds: friendUserIds,
        };
        await useAsyncData("batchAddBlackList", reData);
        const [friendList, blacklistList] = await Promise.all([
          syncFriendListToDB(),
          syncBlacklistListToDB(),
        ]);
        createMessage(getI18nPath("operationSuccess"));
        resolve({ friendList, blacklistList });
      } catch (error) {
        reject(error);
      }
    });
  }

  async function batchRemoveBlack(friendUserIds) {
    await ElMessageBox.confirm(
      getI18nPath("removeBlackTips"),
      getI18nPath("removeBlack"),
      {
        confirmButtonText: getI18nPath("confirm"),
        cancelButtonText: getI18nPath("cancel"),
        customClass: "group-name-confirm-dialog",
      }
    );
    return new Promise(async (resolve, reject) => {
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        friendUserIds: friendUserIds,
      };
      await useAsyncData("batchRemoveBlackList", reData);
      const [friendList, blacklistList] = await Promise.all([
        syncFriendListToDB(),
        syncBlacklistListToDB(),
      ]);
      createMessage(getI18nPath("operationSuccess"));
      resolve({ friendList, blacklistList });
    });
  }
  return {
    batchAddBlack,
    batchRemoveBlack,
  };
}
