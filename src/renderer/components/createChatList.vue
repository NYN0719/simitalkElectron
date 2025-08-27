<script setup>
import { ref, computed, nextTick } from "vue";
import { getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
import { ElMessageBox, ElMessage } from "element-plus";
import CommonAvatarImage from "./commonAvatarImage.vue"
import {MESSAGE_TYPE} from "../constants/index";
import { messageIdGenerator } from "@/common/utils/encrypt";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const { ipcRenderer } = window.electron;
const searkey = ref(""); // 搜索
const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);
import { getFriendListAndGroupList, getGroupList } from "@/common/utils/init";
import { updateSessionobj } from "@/common/utils/ipcRendererEvents.js";
import {setOrUpdateGroupUserAll} from "@/common/utils/ipcRender/ipcRenderGroupUser";


// 获取好友列表
const initFriendList = async () => {
  const fiendListObj = await window.api.getFriendListOriginal()
  const userInfo = await getUserInfo();
  // 判断当前用户是否是群主
  const isGroupMaster = props.nowSession.groupUserId === userInfo.id;
  // 判断当前用户是否是管理员
  const isDeputyGroupMaster = props.filteredList.find(e => e.userId === userInfo.id)?.isDeputyGroupMaster;

  if (fiendListObj && fiendListObj.length > 0) {
    // 群聊添加成员
    if (props.thirdType == 1 && props.addFrientType == 0) {
      const mutualFriendIds = new Set(
        props.mutualFriend.map((mutualFriendItem) => mutualFriendItem.userId)
      );
      fiendListObj.forEach((ele) => {
        ele.data = ele.data.map((item) => {
          // 如果我是群主，只禁用已在群里的人
          if (isGroupMaster) {
            return {
              ...item,
              checkBox: mutualFriendIds.has(item.userId),
              disAble: mutualFriendIds.has(item.userId),
            };
          }
          // 如果我是管理员，禁用所有管理员和已在群里的人
          if (isDeputyGroupMaster) {
            return {
              ...item,
              checkBox: mutualFriendIds.has(item.userId),
              disAble: mutualFriendIds.has(item.userId) || item.isDeputyGroupMaster,
            };
          }
          // 普通成员，只禁用已在群里的人
          return {
            ...item,
            checkBox: mutualFriendIds.has(item.userId),
            disAble: mutualFriendIds.has(item.userId),
          };
        });
      });
    } else if (props.addFrientType == 1) { // 踢人逻辑
      // 群主踢人：所有人都可踢（不禁用）
      // 管理员踢人：管理员、群主和自己直接过滤掉
      const userInfo = await getUserInfo();
      const isGroupMaster = props.nowSession.groupUserId === userInfo.id;
      const isDeputyGroupMaster = props.filteredList.find(e => e.userId === userInfo.id)?.isDeputyGroupMaster;
      let filtereduserID = props.filteredList.filter(
        (e) => e.userId !== userInfo.id
      ); // 过滤掉本人
      if (isDeputyGroupMaster) {
        // 管理员不能踢管理员和群主
        filtereduserID = filtereduserID.filter(item => !item.isDeputyGroupMaster && !item.isGroupMaster);
      }
      friendList.value = filtereduserID.map((item) => ({
        data: [item],
      }));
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
      friendList.value = fiendListObj;
    }
    // 如果是添加或者创建
    if (props.addFrientType == 0) {
      friendList.value = fiendListObj;
    }
  }
};
initFriendList();
const props = defineProps({
  addFriendShow: {
    type: Boolean,
    default: false,
  },
  mutualFriend: {
    type: Array,
  },
  thirdType: {
    type: Number,
  },
  nowSession: {
    type: Object,
  },
  addFrientType: {
    type: Number,
  },
  filteredList: {
    type: Array,
  },
});
const emit = defineEmits(["update:modelValue", "getList"]);
const cancle = async () => {
  emit("update:addFriendShow", false);
};
// 点击复选框
function checkChange(val, i) {
  if (val.checkBox) {
    selectList.value.push(val);
  } else {
    selectList.value.forEach((ele, index) => {
      if (val.userId && val.userId == ele.userId) {
        selectList.value.splice(index, 1);
      }
    });
  }
}
// 点击删除左侧取消选中并且右边删除
function deleSelectFriend(data, i) {
  // 提取 friendList 的数据
  const friends = friendList.value;
  // 遍历每个 friendList 项
  friends.forEach((ele) => {
    // 查找匹配的用户
    const matchedFriend = ele.data.find(
      (res) => data.checkBox && data.userId === res.userId
    );
    // 如果找到了匹配的用户
    if (matchedFriend) {
      matchedFriend.checkBox = false; // 取消选中
    }
  });
  // 更新 selectList，移除对应的项
  selectList.value = selectList.value.filter((_, index) => index !== i);
}
// 过滤好友列表
const filteredList = computed(() => {
  // 确保 searkey 已定义并且是字符串
  const searchKeyLower = (searkey.value || "").toLowerCase(); // 将搜索关键字转换为小写
  const filterData = (data) => {
    return data
      .map((ele) => {
        // 从 selectList 中获取当前选中状态
        const isSelected = selectList.value.some(
          (selected) => selected.userId === ele.userId
        );
        // 返回新对象确保不修改原始数据
        return {
          ...ele,
          checkBox: ele.checkBox || isSelected // 优先使用初始化状态
        };
      })
      .filter((item) => {
        if (searchKeyLower === "") return true;
        const markName = (item.markName || "").toLowerCase();
        const userMarkName = (item.userMarkName || "").toLowerCase();
        const userNick = (item.userNick || "").toLowerCase();
        return (
          markName.includes(searchKeyLower) ||
          userMarkName.includes(searchKeyLower) ||
          userNick.includes(searchKeyLower)
        );
      });
  };
  return friendList.value
    .map((item) => {
      const filteredData = filterData(item.data); // 过滤每个 item.data 中的元素
      return {
        ...item,
        data: filteredData, // 更新 data 为过滤后的结果
      };
    })
    .filter((item) => item.data.length > 0); // 只保留有匹配数据的项
});
const selectListCopy = ref([]); // 拷贝一份选中列表
// 添加群成员
const submit = async () => {
  let isCreateGroup = false;
  loading.value = true;
  const userInfo = await getUserInfo();
  const data = {
    userId: userInfo.id,
    groupId: props.nowSession.thirdID,
    userList: selectList.value.map((item) => item.userId),
    kickedUserIdList: selectList.value.map((item) => item.userId),
  };
  //   判断是删除还是添加
  if (props.addFrientType == 1) {
    // 管理员踢人
    delete data.userList;
    try {
      const respones = await useAsyncData("kickOutGroupUser", data);
      if (respones.resultCode == 200) {
        ElMessage({
          message: getI18nPath('deleteUserSuces'),
          type: "success",
        });
        updateSessionobj(props.nowSession);
        const time = Date.now();
        ipcRenderer.send("kickOutGroupUser",{
          "sendUserId": userInfo.id,
          "messageType": MESSAGE_TYPE.INFORMEXITGROUP,
          "messageBody": {
            "outGroupMessage": {
              "userIDs": selectList.value.map((item) => item.userId).toString(),
              "type": 0,
              "userNicks": selectList.value.map((item) => item.userNick).toString()
            },
            "msgTime": time,
            "clientMessageId": messageIdGenerator()
          },
          "groupId": props.nowSession.thirdID,
          "chartType": 1,
          "msgTime": time,
          "objectType": 1,
          "timestamp": time
        })
      }
      loading.value = false;
    } catch {
      loading.value = false;
    }
  } else {
    // 如果是添加的话 判断当前是群聊还是私聊 如果是群聊直接添加 如果是私聊的话创建群聊
    if (props.thirdType == 1) {
      delete data.kickedUserIdList;
      try {
        const respones = await useAsyncData("addUser", data);
        if (respones.resultCode == 200) {
          ElMessage({
            message: getI18nPath('addUserSuces'),
            type: "success",
          });
        }
        const groupData = await useAsyncData("getGroupInfo", {
          userId:userInfo.id,
          groupId:props.nowSession.thirdID,
        })
        setOrUpdateGroupUserAll({
            groupInfo: groupData.content.groupInfo,
            thirdID: props.nowSession.thirdID,
        })
        loading.value = false;
        const time = Date.now();
        ipcRenderer.send("inviteUserIntoGroup",{
          "sendUserId": userInfo.id,
          "messageType": MESSAGE_TYPE.ADDGROUP,
          "messageBody": {
            "msgTime": time,
            "joinGroupMessage": {
              "beInviteUser": selectList.value.map((item) => {
                return {
                  userId: item.userId,
                  userGroupNick: item.userNick,
                }
              }),
              "inviteUser": {
                "userId": userInfo.id,
                "userGroupNick": userInfo.userNick
              }
            },
            "clientMessageId": messageIdGenerator()
          },
          "groupId": props.nowSession.thirdID,
          "chartType": 1,
          "msgTime": time,
          "objectType": 1
        })
      } catch(e) {
        console.log(e);
        loading.value = false;
      }
    } else {
      selectListCopy.value = JSON.parse(JSON.stringify(selectList.value)); // 深拷贝 push当前私聊人时禁止选中的数组里赠一加一条当前私聊人
      // selectListCopy.value.unshift(props.nowSession); //当前私聊的人
       await useAsyncData("userUserInfo", {
          userId: props.nowSession.thirdID,
        }).then(res=>{
          selectListCopy.value.unshift(res.content.data)
        })
      const obj = {
        groupUserId: userInfo.id, // 群主id
        groupManage: 1, //1:公开群，0：私密群，2：匿名群，默认1
        groupName:
          userInfo.userNick +
          "、" +
          selectListCopy.value
            .map((item) =>item.userNick || props.nowSession.sessionName)
            .join("、"),
        userIdList: selectListCopy.value.map(
          (item) => item.thirdID || item.userId
        ),
      };
      try {
        const respones = await useAsyncData("create", obj);
        if (respones.resultCode == 200) {
          ElMessage({
            message: getI18nPath('creatChatSuces'),
            type: "success",
          });
          isCreateGroup = true;
          await sendMsg(respones.content.groupInfo);
          loading.value = false;
          emit('changeNewSession',respones.content.groupInfo)
        }
      } catch (error) {
        console.log(error)
        ElMessage({
          message: getI18nPath('creatChatFail'),
          type: "error",
        });
      }
    }
  }
  if(!isCreateGroup){
    await getFriendListAndGroupList();
    const nowGroup = await window.api.getGroupByGroupId(props.nowSession.thirdID)
    chatStore.setNowGroup(nowGroup);
    emit("getList");
  }
  cancle();

};

const sendMsg = async (obj) => {
  const thirdID = obj.id;
  const sessionItem = {
    thirdID: thirdID,
    thirdType: 1,
    sessionPic: obj.groupHeadUrl,
    sessionName: obj.groupName,
    sessionContent: "",
    sessionTime: new Date().getTime(),
    unreadNum: 0,
    show: 0,
  };
  chatStore.setNavInd(1);

  await ipcRenderer.invoke("syncInsertOrReplaceSessionToTable", sessionItem); 
  await getGroupList();
  const nowGroup = await window.api.getGroupByGroupId(thirdID)
  chatStore.setNowGroup(nowGroup);
};
</script>
<template>
  <div class="friendBox createFriend">
    <el-dialog
      :model-value="addFriendShow"
      style="border-radius: 15px; width: 600px"
      center
      :show-close="false"
      :close-on-click-modal="false"
      @close="cancle"
    >
      <div class="content" v-loading="loading">
        <div class="contentFrientList">
          <el-input v-model="searkey" :placeholder="getI18nPath('search')">
          </el-input>
          <div class="frientListArr">
            <div
              class="contentList"
              v-for="(item, index) in filteredList"
              :key="index"
            >
              <div
                v-for="(data, i) in item.data"
                :key="i"
                class="contentListItem"
              >
                <div class="checkBox">
                  <el-checkbox
                    v-model="data.checkBox"
                    size="default"
                    @change="checkChange(data, i)"
                    :disabled="data.disAble"
                  >
                    <div class="header-box">
                      <CommonAvatarImage
                        class="header"
                        :url="data.userHeadUrl"
                        :name="`user-${data.userId}`"
                        style="width: 100%; height: 100%"
                      />
                    </div>
                    <span style="padding: 1px 0;color: #000;">{{
                      data.markName || data.userMarkName || data.userNick
                    }}</span>
                  </el-checkbox>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="selectFriient" style="min-height: 300px; max-height: 300px">
          <div class="selectTitle">{{ getI18nPath('choseFriend') }}</div>
          <div class="frientListArr">
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem mt-10"
              style="margin-top: 20px"
            >
              <div class="header-box">
                <CommonAvatarImage
                  class="header"
                  :url="data.userHeadUrl"
                  :name="`user-${data.userId}`"
                  style="width: 100%; height: 100%;border-radius: 12px;"
                />
              </div>
              <span style="padding: 1px 0; color: #000;">{{
              data.markName || data.userMarkName || data.userNick
              }}</span>
              <div class="deleicon" @click="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button  @click="cancle" :disabled="loading">{{ getI18nPath('cancel') }}</el-button>
        <el-button
          type="primary"
          @click="submit"
          :disabled="selectList.length == 0 || loading"
          >{{ getI18nPath('confirm') }}</el-button
        >
      </span>
    </el-dialog>
  </div>
</template>
<style scoped>
.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  min-height: 350px;
  padding: 15px 0;
}

.contentFrientList {
  width: 50%;
  padding-right: 24px;
  border-right: solid 1px #d6d6d6;
}

.contentFrientMsg {
  padding: 0 54px;
  border-left: #d6d6d6 1px solid;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  /* padding: 0 20px 20px 0; */
}

.contentList {
  /* margin: 35px 0;
  display: flex;
  align-items: center; */

  img {
    width: 30px;
    height: 30px;
    border-radius: 12px;
  }
}

.contentCheckbox {
  width: 32px;
  height: 32px;
}

.header-box {
  width: 36px;
  height: 36px;
}

.contentListItem {
  display: flex;
  margin-top: 35px;
  align-items: center;
  max-width: 100%; /* 确保不超出父容器 */
  overflow: hidden; /* 隐藏超出部分 */
  span {
    white-space: nowrap; /* 不换行 */
    overflow: hidden; /* 隐藏超出部分 */
    text-overflow: ellipsis; /* 超出部分显示为省略号 */
    display: inline-block; /* 使得 text-overflow 生效 */
    max-width: 170px; /* 设置最大宽度，根据需要调整 */
    flex: 1;
    margin-left: 10px;
  }
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
}

.frientListArr {
  height: 400px;
  overflow-y: scroll;
}

.selectFriient {
  width: 50%;
  flex: 1;
  padding: 0 30px;

  .selectTitle {
    /* margin-bottom: 46px; */
    padding-bottom: 20px;
    color: #000;
  }
  .header{
    border-radius: 12px;
  }

  .deleicon {
    margin-left: auto;
  }
}
:deep(.el-checkbox__label) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50%;
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}
:deep(.el-checkbox__inner) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important; /* 设置为圆形 */
  border: 1px solid #b0b0b0;
}
</style>
<style>
.createFriend .el-dialog {
  background-color: #f7f7f7;
  
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}

.header-box .el-image {
  border-radius: 20px;
  object-fit: cover;
}
.createFriend .el-loading-mask {
  background-color: #f7f7f7 !important;
  border-radius: 12px 12px 0  0;
}
.createFriend .el-dialog__header{
  padding: 0;
}
</style>
