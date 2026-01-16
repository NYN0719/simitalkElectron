<script setup>
import { ref, computed, watch } from "vue";
import { getUserInfo } from "@/store";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";
import authBadge from "@/components/authBadge.vue";
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { RecycleScroller } from "vue-virtual-scroller";
import { ElMessage } from "element-plus";
import { Search } from "@element-plus/icons-vue";

const searkey = ref(""); // 搜索
const selectList = ref([]);
const loading = ref(false);

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  list: {
    type: Array,
    default: () => [],
  },
  groupId: {
    type: String,
    default: "",
  },
  duptyGroupList: {
    type: Array,
    default: () => [],
  },
});
const emit = defineEmits(["update:modelValue", "update:visible"]);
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

// 点击整行切换复选框状态
function toggleCheckbox(data) {
  if(data.isDeputyGroupMaster == 1) return;
  data.checkBox = !data.checkBox;
  checkChange(data);
}
// 点击删除左侧取消选中并且右边删除
function deleSelectFriend(data, i) {
  const leftList = props.list;
  // 遍历每个 friendList 项
  leftList.forEach((ele) => {
    if (data.checkBox && data.userId === ele.userId) {
      ele.checkBox = false; // 取消选中
    }
  });
  // 更新 selectList，移除对应的项
  selectList.value = selectList.value.filter((_, index) => index !== i);
}
// 过滤好友列表
const filteredList = computed(() => {
  // 确保 searkey 已定义并且是字符串
  const searchKeyLower = (searkey.value || "").toLowerCase(); // 将搜索关键字转换为小写
  return props.list.filter((item) => {
    if (searchKeyLower === "") return true;
    const markName = (item.markName || "").toLowerCase();
    const userMarkName = (item.userMarkName || "").toLowerCase();
    const userNick = (item.userNick || "").toLowerCase();
    const userName = (item.userName || "").toLowerCase();
    return (
      markName.includes(searchKeyLower) ||
      userMarkName.includes(searchKeyLower) ||
      userNick.includes(searchKeyLower) ||
      userName.includes(searchKeyLower)
    );
  });
});
const submit = async () => {
  // 最多20个群管理
  const limit = 20;
  if (selectList.value.length + props.duptyGroupList.length > limit) {
    ElMessage({
      message: getI18nPath("maxNum", { limit }),
      type: "warning",
    });
    return;
  }

  loading.value = true;
  const userInfo = await getUserInfo();
  try {
    const data = {
      userId: userInfo.id,
      groupId: props.groupId,
      deputyUserList: selectList.value.map((item) => item.userId),
    };
    await useAsyncData("addGroupDeputyMaster", data);
    await syncReplaceGroupUsers(props.groupId);
    emit("refresh", selectList.value);
    cancle();
  } catch (error) {
    console.log("添加群副主失败", error);
  } finally {
    loading.value = false;
  }
};
watch(
  () => props.visible,
  async (val) => {
    if (val) {
      selectList.value = [];
      searkey.value = "";
      props.list.forEach((item) => {
        // 如果用户已经是群副主，则设置为选中状态
        if (item.isDeputyGroupMaster == 1) {
          item.checkBox = true;
        } else {
          item.checkBox = false;
        }
      });
    }
  }
);
</script>
<template>
  <div class="group-user-manage">
    <el-dialog
      :model-value="visible"
      style="border-radius: 8px; width: 600px"
      align-center
      :show-close="false"
      :close-on-click-modal="false"
      @close="cancle"
    >
      <div class="content" v-loading="loading">
        <div class="contentFrientList">
          <el-input
            v-model="searkey"
            :placeholder="getI18nPath('search')"
            clearable
          >
            <template #prefix>
              <el-icon class="search-icon">
                <Search />
              </el-icon>
            </template>
          </el-input>
          <div class="frientListArr" v-custom-scroll>
            <RecycleScroller
              class="scroller"
              :items="filteredList"
              :item-size="60"
              key-field="userId"
              :buffer="200"
              :prerender="10"
              v-slot="{ item: data, index }"
            >
              <div class="contentList" :key="index">
                <div
                  :key="data.userId"
                  class="contentListItem"
                  @click="toggleCheckbox(data)"
                >
                  <div class="checkBox">
                    <el-checkbox
                      v-model="data.checkBox"
                      size="default"
                      @change="checkChange(data, i)"
                      @click.stop
                      :disabled="data.isDeputyGroupMaster == 1"
                    >
                      <div class="header-box">
                        <CommonAvatarImage
                          class="header"
                          :url="data.userHeadUrl"
                          :name="`user-${data.userId}`"
                          style="width: 100%; height: 100%"
                        />
                        
                      </div>
                      <authBadge
                        :nickname="
                          data.markName || data.userMarkName || data.userNick
                        "
                        :userId="data.userId"
                        type="user"
                        style="padding-bottom: 2px"
                        class="markNameClass flex-grow-name"
                      />
                    </el-checkbox>
                  </div>
                </div>
              </div>
            </RecycleScroller>
          </div>
        </div>
        <div class="selectFriient">
          <div class="selectTitle">{{ getI18nPath("choseFriend") }}</div>
          <div class="frientListArr">
            <div
              v-for="(data, i) in selectList"
              :key="i"
              class="contentListItem"
            >
              <div class="header-box">
                <CommonAvatarImage
                  class="header"
                  :url="data.userHeadUrl"
                  :name="`user-${data.userId}`"
                  style="width: 100%; height: 100%"
                />
              </div>
              <authBadge
                :nickname="data.markName || data.userMarkName || data.userNick"
                :userId="data.userId"
                type="user"
                style="padding-bottom: 2px; flex: 1"
              />
              <div class="deleicon" @click.stop="deleSelectFriend(data, i)">
                <el-icon>
                  <CircleClose />
                </el-icon>
              </div>
            </div>
          </div>
          <span slot="footer" class="dialog-footer">
            <el-button @click="cancle" :disabled="loading" class="cancel-btn">{{
              getI18nPath("cancel")
            }}</el-button>
            <el-button
              type="primary"
              @click="submit"
              :disabled="selectList.length == 0 || loading"
              >{{ getI18nPath("confirm") }}</el-button
            >
          </span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>
<style scoped lang="less">
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}  
.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  height: 500px;
}

.contentFrientList {
  width: 45%;
  flex-grow: 0;
  flex-shrink: 0;
  padding-right: 24px;
  display: flex;
  flex-direction: column;
  padding: 25px 15px 30px 15px;
  background-color: #f5f5f5;
  border-radius: 8px 0 0 8px;
}

.contentFrientMsg {
  padding: 0 54px;
  border-left: #ffffff 1px solid;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.el-button {
  width: 95%;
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
  margin-right: 2px;
  flex-shrink: 0;
  .header{
    width: 100%;
    height: 100%;
  }
}

.contentListItem {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow: hidden;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background-color 0.2s ease;
  cursor: pointer;

  &:hover {
    background-color: #eaeaea;
  }

  > span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: inline-block;
    max-width: 165px;
    flex: 1;
    margin-left: 10px;
    color: #000;
  }
}

.checkBox {
  margin-right: 10px;
  display: flex;
  padding: 2px 0;
  width: 100%;
  // overflow: hidden;
}

.frientListArr {
  flex: 1;
  overflow-x: hidden;
  overflow-y: hidden;
}

.selectFriient {
  flex: 1;
  width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  padding: 30px 20px 20px 20px;
  border-radius: 0px 8px 8px 0;
  border-left: 1px solid #e0e0e0;

  .selectTitle {
    padding-bottom: 25px;
    color: #000;
  }

  .frientListArr {
    height: 150px;
    overflow-x: hidden;
    overflow-y: auto;
  }

  .header {
    border-radius: 12px;
    flex:1;
  }

  .deleicon {
    margin-left: auto;
    cursor: pointer;
    color: #909399;
    padding: 4px;
    border-radius: 50%;
    transition: background-color 0.1s;

    &:hover {
      background-color: rgba(0, 0, 0, 0.1);
      color: #f56c6c;
    }
  }
}

:deep(.el-checkbox__label) {
  display: flex !important;
  align-items: center !important;
  width: 100% !important;
}

:deep(.el-checkbox__inner) {
  width: 18px !important;
  height: 18px !important;
  border-radius: 50% !important;
  border: 1px solid #666;
}

/* 禁用状态的复选框样式 */
:deep(.el-checkbox.is-disabled .el-checkbox__inner) {
  background-color: #409eff !important;
  border-color: #409eff !important;
  color: #fff !important;
  opacity: 0.6 !important;
}
:deep(.el-checkbox.is-disabled .el-checkbox__inner::after) {
  border-color: #fff !important; /* 勾选标记为白色 */
  color: #fff !important;
}

/* 禁用状态的标签文字样式 */
:deep(.el-checkbox.is-disabled .el-checkbox__label) {
  color: #999 !important;
  cursor: not-allowed !important;
}

.scroller {
  height: 100%;

  // 优化虚拟滚动的性能
  :deep(.vue-recycle-scroller__item-wrapper) {
    overflow: visible;
  }

  :deep(.vue-recycle-scroller__item-view) {
    overflow: visible;
  }
}
.markNameClass {
  flex: 0 0 auto;
  min-width: 0 !important;
  overflow: visible !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  margin-left: var(--gap);
  padding-right: var(--safe);
  box-sizing: border-box;
  //  width: calc(100% - var(--chk) - var(--avatar) - var(--gap) - var(--safe));
}

// 让认证用户徽章在 flex 容器中正确伸缩
.flex-grow-name {
  flex: 0 0 auto !important;
  min-width: 0 !important;
  max-width: none !important;
}

// 强制确保认证徽章内部的昵称显示省略号
:deep(.user-auth .nickname) {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  max-width: 80% !important;
}

// 针对左侧面板中 el-checkbox 内部的 authBadge 特殊处理
:deep(.el-checkbox) {
  width: 100% !important;
  overflow: visible !important;
}

:deep(.el-checkbox .el-checkbox__label) {
  width: 100% !important;
  overflow: visible !important;
  display: flex !important;
  align-items: center !important;
}

:deep(.el-checkbox .user-auth) {
  
  display: inline-flex !important;
  flex: 0 0 auto !important;
  min-width: 0 !important;
  overflow: visible !important;
  // padding-right: var(--safe) !important;
  box-sizing: border-box !important;
  // width: calc(100% - var(--avatar) - var(--gap) - var(--safe)) !important; /* label 内不含复选框本体 */
}

:deep(.el-checkbox .user-auth .nickname) {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  max-width: 100% !important;
}

.auth-container{
  max-width: 60% !important;
  // width: 发· !important;
  flex:0 0 auto!important;
}
</style>
<style lang="less">
.group-user-manage {
  /* 宽度计算变量 */
  --chk: 18px;     /* 复选框大小 */
  --avatar: 36px;  /* 头像宽度 */
  --gap: 10px;     /* 头像与昵称间距 */
  --safe: 16px;    /* 昵称右侧安全预留（防止边框被裁剪） */
  .el-dialog {
    background-color: #f7f7f7;
    padding: 0;
  }

  .contentFrientList .el-input {
    background-color: #ffffff;
    margin-bottom: 12px;
  }

  .header-box .el-image {
    border-radius: 12px;
    object-fit: cover;
  }

  .el-loading-mask {
    background-color: #f7f7f7 !important;
    border-radius: 8px 8px 0 0;
  }

  .el-dialog__header {
    padding: 0 !important;
    margin: 0 !important;
  }

  --el-dialog-bg-color: #f7f7f7 !important;

  :deep(.el-dialog) {
    background: #f7f7f7 !important;
    padding: 0;
  }

  :deep(.el-dialog__header) {
    padding: 0 !important;
    margin: 0 !important;
  }

  :deep(.el-input__wrapper) {
    border-radius: 8px !important;
  }

  /* 强制设置 dialog header 的 padding */
  .el-dialog .el-dialog__header {
    padding: 0 !important;
    margin: 0 !important;
  }

  /* 搜索图标样式 */
  .search-icon {
    color: #909399;
    font-size: 16px;
  }
}
</style>
