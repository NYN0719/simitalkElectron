// 黑名单逻辑,加入黑名单,更新nowSession
import { ElMessageBox, ElMessage } from "element-plus";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
import { getFriendList as syncFriendListToDB } from "@/common/utils/init";
import { createMessage } from "@/common/plugins/globalMessage";

const { getI18nPath } = useI18nPath("message.renderer.hook.useBlack");
export default function useBlack() {
  // 单个加入黑名单
  async function addBlack(friendUserId) {
    await ElMessageBox.confirm(
      getI18nPath("addBlackTips"),
      getI18nPath("addBlack"),
      {
        confirmButtonText: getI18nPath("confirm"),
        cancelButtonText: getI18nPath("cancel"),
      }
    );
    return new Promise(async (resolve, reject) => {
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        friendUserId: friendUserId,
      };
      const data = await useAsyncData("addBlackList", reData);
      if (data.resultCode == 200) {
        await syncFriendListToDB();
        ElMessage({
          message: data.resultDesc,
          type: "success",
        });
        resolve();
      } else {
        ElMessage({
          message: data.resultDesc,
          type: "warning",
        });
        reject();
      }
    });
  }
  async function removeBlack(friendUserId) {
    await ElMessageBox.confirm(
      getI18nPath("addBlackTips"),
      getI18nPath("addBlack"),
      {
        confirmButtonText: getI18nPath("confirm"),
        cancelButtonText: getI18nPath("cancel"),
      }
    );
    return new Promise(async (resolve, reject) => {
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        friendUserId: friendUserId,
      };
      await useAsyncData("removeBlackList", reData);
      resolve();
    });
  }

  async function batchAddBlack(friendUserIds) {
    await ElMessageBox.confirm(
      getI18nPath("addBlackTips"),
      getI18nPath("addBlack"),
      {
        confirmButtonText: getI18nPath("confirm"),
        cancelButtonText: getI18nPath("cancel"),
      }
    );
    const userInfo = await getUserInfo();
    return new Promise(async (resolve, reject) => {
      try {
        // 循环加入黑名单
        for (const friendUserId of friendUserIds) {
          const reData = {
            userId: userInfo.id,
            friendUserId: friendUserId,
          };
          await useAsyncData("addBlackList", reData);
        }
        await syncFriendListToDB();
        createMessage("操作成功");
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  async function batchRemoveBlack(friendUserIds) {
    await ElMessageBox.confirm("您确定要将选择的人移除黑名单吗？", "提示", {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
    });
    return new Promise(async (resolve, reject) => {
      const userInfo = await getUserInfo();
      for (const friendUserId of friendUserIds) {
        const reData = {
          userId: userInfo.id,
          friendUserId: friendUserId,
        };
        await useAsyncData("removeBlackList", reData);
      }
      await syncFriendListToDB();
      createMessage("操作成功");
      resolve();
    });
  }
  return {
    addBlack,
    batchAddBlack,
    batchRemoveBlack,
    removeBlack,
  };
}
