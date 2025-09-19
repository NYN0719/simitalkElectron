// 黑名单逻辑,加入黑名单,更新nowSession
import { ElMessageBox, ElMessage } from "element-plus";
import { getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath("message.renderer.hook.useBlack");
export default function useBlack() {
  // 单个加入黑名单
  async function addBlack(friendUserId, cb) {
    ElMessageBox.confirm(getI18nPath("addBlackTips"), getI18nPath("addBlack"), {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
    }).then(async () => {
      // 在拉黑之前，先获取好友信息并保存到黑名单表
      const friendInfo = await window.api.getFriendByUserId(friendUserId);
      
      const userInfo = await getUserInfo();
      const reData = {
        userId: userInfo.id,
        friendUserId: friendUserId,
      };
      const data = await useAsyncData("addBlackList", reData);
      if (data.resultCode == 200) {
        // 拉黑成功后，将好友信息保存到黑名单表
        if (friendInfo) {
          await window.api.addToBlacklist(friendInfo);
        }
        
        ElMessage({
          message: data.resultDesc,
          type: "success",
        });
        typeof cb == "function" && cb();
      } else {
        ElMessage({
          message: data.resultDesc,
          type: "warning",
        });
      }
    });
  }
  async function removeBlack(friendUserId, cb) {
    ElMessageBox.confirm(getI18nPath("addBlackTips"), getI18nPath("addBlack"), {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
    }).then(async () => {});
  }

  async function batchAddBlack(friendUserIds, cb) {
    ElMessageBox.confirm(getI18nPath("addBlackTips"), getI18nPath("addBlack"), {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
    }).then(async () => {
      const userInfo = await getUserInfo();

      // 循环加入黑名单
      for (const friendUserId of friendUserIds) {
        // 在拉黑之前，先获取好友信息
        const friendInfo = await window.api.getFriendByUserId(friendUserId);
        
        const reData = {
          userId: userInfo.id,
          friendUserId: friendUserId,
        };
        const data = await useAsyncData("addBlackList", reData);
        
        // 拉黑成功后，将好友信息保存到黑名单表
        if (data.resultCode == 200 && friendInfo) {
          await window.api.addToBlacklist(friendInfo);
        }
      }

      ElMessage({
        message: "操作成功",
        type: "success",
      });
      typeof cb == "function" && cb();
    });
  }

  async function batchRemoveBlack(friendUserIds, cb) {
    ElMessageBox.confirm('您确定要将选择的人移除黑名单吗？', '提示', {
      confirmButtonText: getI18nPath("confirm"),
      cancelButtonText: getI18nPath("cancel"),
    }).then(async () => {
        const userInfo = await getUserInfo();
        for (const friendUserId of friendUserIds) {
          const reData = {
            userId: userInfo.id,
            friendUserId: friendUserId,
          };
          const data = await useAsyncData("removeBlackList", reData);
        }
    });
  }
  return {
    addBlack,
    batchAddBlack,
    batchRemoveBlack,
    removeBlack,
  };
}
