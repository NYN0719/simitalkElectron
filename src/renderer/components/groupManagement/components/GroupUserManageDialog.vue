<script setup>
import { ref, computed } from "vue";
import { getUserInfo } from "@/store";
import { useChatStore } from "@/store/pinia";
const chatStore = useChatStore();
import CommonAvatarImage from "@/components/commonAvatarImage.vue"
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const searkey = ref(""); // 搜索
const selectList = ref([]); // 选中的好友列表
const friendList = ref([]); // 好友列表
const loading = ref(false);
import { getFriendListAndGroupList } from "@/common/utils/init";
const props = defineProps({
  visible: {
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
  emit("update:visible", false);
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
 
  if(!isCreateGroup){
    await getFriendListAndGroupList();
    const nowGroup = await window.api.getGroupByGroupId(props.nowSession.thirdID)
    chatStore.setNowGroup(nowGroup);
    emit("getList");
    cancle();
  }
}
</script>
<template>
  <div class="group-user-manage">
    <el-dialog
      :model-value="visible"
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
                data.markName || data.userNick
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
}

.contentList {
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
  max-height: 400px;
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
.group-user-manage .el-dialog {
  background-color: #f7f7f7;
  
}

.contentFrientList .el-input {
  background-color: #eaeaea;
}

.header-box .el-image {
  border-radius: 20px;
  object-fit: cover;
}
.group-user-manage .el-loading-mask {
  background-color: #f7f7f7 !important;
  border-radius: 12px 12px 0  0;
}
.group-user-manage .el-dialog__header{
  padding: 0;
}
</style>
