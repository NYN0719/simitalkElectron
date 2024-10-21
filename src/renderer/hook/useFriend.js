import { ref } from "vue";
import { getState } from "@/store";

// 获取用户信息

export async function useFriend() {
    const friendList = ref([]); // 好友列表
    const fiendListObj = await getState("fiendList");
    if (fiendListObj && fiendListObj.length > 0) {
        // 如果是群聊的状态下 通讯录好友有在群里的禁用
        if (props.thirdType == 1 && props.addFrientType == 0) {
            const mutualFriendIds = new Set(
                props.mutualFriend.map((mutualFriendItem) => mutualFriendItem.userId)
            );
            fiendListObj.forEach((ele) => {
                ele.data = ele.data.map((item) => ({
                    ...item,
                    checkBox: mutualFriendIds.has(item.userId),
                    disAble: mutualFriendIds.has(item.userId),
                }));
            });
        } else {
            // 私聊创建群聊
            fiendListObj.forEach((ele) => {
                ele.data.forEach((res) => {
                    if (res.userId == props.nowSession.thirdID) {
                        res.checkBox = true;
                        res.disAble = true;
                    }
                });
            });
        }
        // 如果是添加或者创建
        if (props.addFrientType == 0) {
            friendList.value = fiendListObj;
        } else {
            // 群主踢人
            const userInfo = await getUserInfo();
            const filtereduserID = props.filteredList.filter(
                (e) => e.userId !== userInfo.id
            ); // 过滤掉本人
            // 重新整合数据
            friendList.value = filtereduserID.map((item) => ({
                data: [item],
            }));
        }
    }

}