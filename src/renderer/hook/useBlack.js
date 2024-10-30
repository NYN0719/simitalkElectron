// 黑名单逻辑,加入黑名单,更新nowSession
import { ElMessageBox, ElMessage } from "element-plus";
import { getUserInfo, getState, setState } from "@/store";
import useNowSession from "@/hook/useNowSeesion";
import { useAsyncData } from "@/api";
export default function useBlack() {
    async function addblack() {
        ElMessageBox.confirm("加入黑名单，你将不再收到对方消息", "加入黑名单", {
            confirmButtonText: "确定",
            cancelButtonText: "取消",
        }).then(async () => {
            const userInfo = await getUserInfo();
            const { nowSession } = useNowSession();
            const reData = {
                userId: userInfo.id,
                friendUserId: nowSession.value.thirdID,
            };
            const data = await useAsyncData("addBlackList", reData);
            if (data.resultCode == 200) {
                // 删除当前会话
                ElMessage({
                    message: data.resultDesc,
                    type: "success",
                });
            } else {
                ElMessage({
                    message: data.resultDesc,
                    type: "warning",
                });
            }
        });
    }

    return {
        addblack
    }
}