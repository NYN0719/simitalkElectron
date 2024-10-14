<template>
  <div class="friendBox">
    <el-dialog
      :model-value="forwardSessionShow"
      width="50%"
      style="border-radius: 15px"
      center
      :show-close="false"
      @close="cancle"
    >
      <div class="content">
        <div class="contentFrientList">
          <el-input v-model="searkey" placeholder="搜索">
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
                    @change="checkChange(data, i)"
                    :disabled="data.disAble"
                  >
                    <div class="header-box">
                      <el-image
                        class="header"
                        :src="data.userHeadUrl || data.groupHeadUrl"
                      />
                    </div>
                    <span>{{ data.markName || data.groupName }}</span>
                  </el-checkbox>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="selectFriient">
          <div class="selectTitle">发送给</div>
          <div
            class="frientListArr"
            style="min-height: 300px; max-height: 300px"
          >
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem"
              style="margin-top: 20px"
            >
              <div class="header-box">
                <el-image
                  class="header"
                  :src="data.userHeadUrl || data.groupHeadUrl"
                />
              </div>
              <span>{{ data.markName || data.groupName }}</span>
              <div class="deleicon" @click="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
          <div v-if="selectList.length > 0">
            <div v-if="forwardSessionContent.msgType == 0">
              <el-tooltip
                class="item"
                v-model="tooltipvisible"
                effect="tooltip_customized1"
                trigger="click"
                placement="right-start"
                v-if="
                  forwardSessionContent.msgContent.length > 20
                "
              >
                <div class="sessionMsg" @click="tooltipvisible = true">
                  <div class="sessionMsgContent">
                    {{ forwardSessionContent.msgContent }}
                  </div>
                  <div>
                    <el-icon><ArrowRight /></el-icon>
                  </div>
                </div>
                <template #content>
                  <div class="notice">
                    {{ forwardSessionContent.msgContent }}
                  </div>
                </template>
              </el-tooltip>
              <div class="sessionMsg" v-else>
                {{ forwardSessionContent.msgContent }}
              </div>
            </div>
            <div v-if="forwardSessionContent.msgType == 1" class="contentClass">
             <el-image :src="forwardSessionContent.picOriginalURL" style="width: 100px;height: 100px;"></el-image>
            </div>
            <div class="messageInput">
              <el-input
                v-model="leaveMessage"
                placeholder="给朋友留言"
                style="border-radius: 32px"
              >
              </el-input>
            </div>
          </div>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="cancle" :loading="loading">取 消</el-button>
        <el-button
          type="primary"
          @click="submit"
          :loading="loading"
          :disabled="selectList.length == 0"
          >确 定</el-button
        >
      </span>
    </el-dialog>
  </div>
</template>
<script setup>
import { ref, defineProps, defineEmits, computed } from "vue";
import { getState, getUserInfo } from "@/store";
import { useAsyncData } from "@/api";
import { useChatStore } from "@/store/pinia";
import { ElMessageBox, ElMessage } from "element-plus";
const searkey = ref(""); // 搜索
const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);
const leaveMessage = ref(""); // 给朋友留言
const chatStore = useChatStore();
const tooltipvisible = ref(false);
// 获取当前会话列表
const sessionList = computed(() => {
  return ref(chatStore.sessionList).value;
});
const allFriendList = ref([]);
// 获取好友列表
const initFriendList = async () => {
  const global = await getState();
  // 获取所有好友
  const userFiendListArr = await useAsyncData("userFiendList", {
    userId: global.userInfo.id,
  });
  // 获取所有的群
  const groupListObj = await getState("groupList");
  friendList.value = [...userFiendListArr.content.data, ...groupListObj];
};
initFriendList();
const props = defineProps({
  forwardSessionShow: {
    type: Boolean,
    default: false,
  },
  forwardSessionContent: {
    type: Object,
  },
});
const emit = defineEmits(["update:modelValue"]);
const cancle = async () => {
  emit("update:forwardSessionShow", false);
  chatStore.setForwardText({});
};
// 点击复选框
function checkChange(val, i) {
  if (val.checkBox) {
    selectList.value.push(val);
  } else {
    selectList.value.forEach((ele, index) => {
      if (
        (val.userId && val.userId == ele.userId) ||
        (val.groupUserId && val.groupUserId == ele.groupUserId)
      ) {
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
    const matchedFriend = ele.data.find((res) => {
      if (!data.checkBox) {
        return false;
      }
      if (data.userId) {
        return data.userId == res.userId;
      } else if (data.id) {
        return data.id == res.id;
      } else {
        return false;
      }
    });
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
  const searchKeyLower = searkey.value.toLowerCase(); // 将搜索关键字转换为小写
  return friendList.value
    .map((item) => {
      // 过滤每个 item.data 中的元素
      const filteredData = item.data.filter((ele) =>
        (ele.markName || ele.groupName).toLowerCase().includes(searchKeyLower)
      );
      // 只返回有匹配数据的项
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
          message: "踢出成功",
          type: "success",
        });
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
            message: "添加成功",
            type: "success",
          });
        }
        loading.value = false;
      } catch {
        loading.value = false;
      }
    } else {
      selectListCopy.value = JSON.parse(JSON.stringify(selectList.value)); // 深拷贝 push当前私聊人时禁止选中的数组里赠一加一条当前私聊人
      selectListCopy.value.unshift(props.nowSession); //当前私聊的人
      const obj = {
        groupUserId: userInfo.id, // 群主id
        groupManage: 1, //1:公开群，0：私密群，2：匿名群，默认1
        groupName: selectListCopy.value
          .map((item) => item.sessionName || item.markName)
          .join("、"),
        userIdList: selectListCopy.value.map(
          (item) => item.thirdID || item.userId
        ),
      };
      try {
        const respones = await useAsyncData("create", obj);
        if (respones.resultDesc == 200) {
          ElMessage({
            message: "创建成功",
            type: "success",
          });
        }
        loading.value = false;
      } catch {
        loading.value = false;
      }
    }
  }
};
</script>

<style scoped>
.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  min-height: 350px;
}

.contentFrientList {
  width: 45%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
}

.contentFrientMsg {
  padding: 0 54px;
  border-left: #d6d6d6 1px solid;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}

.contentList {
  /* margin: 35px 0; */
  /* display: flex; */
  /* align-items: center; */

  img {
    width: 30px;
    height: 30px;
    border-radius: 20px;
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
  /* flex-direction: column; */

  span {
    margin-left: 10px;
    white-space: pre-wrap;
    line-height: 1.5;
  }
}

.checkBox {
  margin-right: 10px;
  display: flex;
}

.frientListArr {
  max-height: 400px;
  overflow-x: hidden;
  overflow-y: scroll;
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  padding: 0 24px;
  border-left: solid 1px #d6d6d6;

  .selectTitle {
    /* margin-bottom: 46px; */
    padding-bottom: 20px;
  }

  .deleicon {
    margin-left: auto;
  }
}
::v-deep .el-checkbox__label {
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}
.sessionMsg {
  border-top: 1px #d6d6d6 solid;
  padding: 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  .sessionMsgContent {
    white-space: nowrap; /* 确保文本在一行内显示 */
    overflow: hidden; /* 隐藏超出div范围的文本 */
    text-overflow: ellipsis; /* 超出的文本部分显示为点点点 */
  }
}
.notice {
  margin-bottom: 10px;
  max-height: 300px;
  overflow-y: scroll;
}
.contentClass{
  margin-top: 10px;
  padding: 10px 0; 
  border-top: solid 1px #d6d6d6;
}
</style>
<style>
.friendBox .el-dialog {
  background-color: #f7f7f7;
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}

.header-box .el-image {
  border-radius: 20px;
}

.friendBox {
  ::v-deep .el-dialog {
    background: #c8c8c8 !important;
  }

  ::v-deep .el-input__wrapper {
    border-radius: 15px !important;
  }

  ::v-deep .el-dialog__header {
    padding-bottom: 0 !important;
  }

  ::v-deep .el-checkbox__inner {
    width: 15px !important;
    height: 15px !important;
    margin-right: 10px;
  }
}
.el-popper.is-tooltip_customized1 {
  max-width: 20%;
  background: #f3f3f3;
  border-radius: 12px;
  box-shadow: 0 0 6px 1px #b0b0b0;
  margin-left: 10px;
  max-height: 400px;
  /* overflow-y: scroll; */
}

.el-popper.is-tooltip_customized1 .el-popper__arrow::before {
  border: 1px solid #c4c1c1;
  background: #f3f3f3;
}
</style>
