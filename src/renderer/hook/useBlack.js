// 黑名单逻辑,加入黑名单,更新nowSession
import { ElMessageBox, ElMessage } from "element-plus";
import { getUserInfo, getState, setState } from "@/store";
import useNowSession from "@/hook/useNowSeesion";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath('message.renderer.hook.useBlack');
export default function useBlack() {
    async function addblack() {
        ElMessageBox.confirm(getI18nPath('addBlackTips'), getI18nPath('addBlack'), {
            confirmButtonText: getI18nPath('confirm'),
            cancelButtonText: getI18nPath('cancel'),
        }).then(async () => {
            const userInfo = await getUserInfo();
            const { nowSession, updateNowSession, addNowSessionColumn } = useNowSession();
            const reData = {
                userId: userInfo.id,
                friendUserId: nowSession.value.thirdID,
            };
            // balck 1 加入黑名单 2移除黑名单,入库相关操作
            //客户端从黑名单里移除web端不太清楚?问题
            await addNowSessionColumn({ name: 'black', type: 'INTEGER' });
            //更新当前字段
            updateNowSession({ black: 1 });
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
    //从黑名单移除
    function deleteback() {
    }

    return {
        addblack,
        deleteback
    }
}