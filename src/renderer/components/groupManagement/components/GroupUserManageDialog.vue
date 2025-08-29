<script setup>
import { ref, computed, watch } from "vue";
import { getUserInfo } from "@/store";
import CommonAvatarImage from "@/components/commonAvatarImage.vue"
import { useAsyncData } from "@/api";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { syncReplaceGroupUsers } from "@/common/utils/ipcRender/ipcRenderGroupUser";
import { RecycleScroller } from "vue-virtual-scroller";
import { ElMessage } from "element-plus";
import { Search } from '@element-plus/icons-vue'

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
    default: '',
  },
  duptyGroupList: {
    type: Array,
    default: () => [],
  }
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
    return (
      markName.includes(searchKeyLower) ||
      userMarkName.includes(searchKeyLower) ||
      userNick.includes(searchKeyLower)
    );
  })
});
const submit = async () => {
  // 最多20个群管理
  const limit = 20
  if(selectList.value.length+props.duptyGroupList.length>limit){
    ElMessage({
      message: getI18nPath('maxNum',{limit}),
      type: 'warning',
    })
    return
  }

  loading.value = true;
  const userInfo = await getUserInfo();
  try {
    const data = {
      userId: userInfo.id,
      groupId: props.groupId,
      deputyUserList: selectList.value.map((item) => item.userId),
    };
    await useAsyncData('addGroupDeputyMaster', data)
    await syncReplaceGroupUsers(props.groupId)
    emit("refresh",selectList.value);
    cancle();
  } catch (error) {
    console.log('添加群副主失败', error)
  } finally {
    loading.value = false;
  }
}
watch(() => props.visible, async (val) => {
  if (val) {
    selectList.value = []
    searkey.value = ''
    props.list.forEach((item) => {
      item.checkBox = false;
    })
  }
})
</script>
<template>
  <div class="group-user-manage">
    <el-dialog :model-value="visible" style="border-radius: 15px; width: 600px" align-center :show-close="false"
      :close-on-click-modal="false" @close="cancle">
      <div class="content" v-loading="loading">
        <div class="contentFrientList">
          <el-input v-model="searkey" :placeholder="getI18nPath('search')" :prefix-icon="Search" clearable>
          </el-input>
          <div class="frientListArr" >
            <RecycleScroller class="scroller" :items="filteredList" :item-size="60" key-field="userId" :buffer="200"
              :prerender="10" v-slot="{ item: data, index }">
              <div class="contentList" :key="index">
                <div :key="data.userId" class="contentListItem">
                  <div class="checkBox">
                    <el-checkbox v-model="data.checkBox" size="default" @change="checkChange(data, i)"
                      >
                      <div class="header-box">
                        <CommonAvatarImage class="header" :url="data.userHeadUrl" :name="`user-${data.userId}`"
                          style="width: 100%; height: 100%" />
                      </div>
                      <span style="padding: 1px 0;color: #000;">{{
                        data.markName || data.userMarkName || data.userNick
                      }}</span>
                    </el-checkbox>
                  </div>
                </div>
              </div>
            </RecycleScroller>
          </div>
        </div>
        <div class="selectFriient" style="min-height: 300px; max-height: 300px">
          <div class="selectTitle">{{ getI18nPath('choseFriend') }}</div>
          <div class="frientListArr">
            <div v-for="(data, i) in selectList" :key="i" class="contentListItem mt-10" style="margin-top: 20px">
              <div class="header-box">
                <CommonAvatarImage class="header" :url="data.userHeadUrl" :name="`user-${data.userId}`"
                  style="width: 100%; height: 100%;border-radius: 12px;" />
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
        <el-button @click="cancle" :disabled="loading">{{ getI18nPath('cancel') }}</el-button>
        <el-button type="primary" @click="submit" :disabled="selectList.length == 0 || loading">{{
          getI18nPath('confirm') }}</el-button>
      </span>
    </el-dialog>
  </div>
</template>
<style scoped lang="less">
.mt-10 {
  margin-bottom: 20px;
}

.content {
  display: flex;
  height: 400px;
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
  margin-top: 10px;
  align-items: center;
  max-width: 100%;
  /* 确保不超出父容器 */
  overflow: hidden;
  margin-top: 20px;

  /* 隐藏超出部分 */
  span {
    white-space: nowrap;
    /* 不换行 */
    overflow: hidden;
    /* 隐藏超出部分 */
    text-overflow: ellipsis;
    /* 超出部分显示为省略号 */
    display: inline-block;
    /* 使得 text-overflow 生效 */
    max-width: 170px;
    /* 设置最大宽度，根据需要调整 */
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
  height: 370px;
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

  .header {
    border-radius: 12px;
  }

  .deleicon {
    margin-left: auto;
    cursor: pointer;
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
  border-radius: 50% !important;
  /* 设置为圆形 */
  border: 1px solid #b0b0b0;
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
</style>
<style lang="less">
.group-user-manage {
  .el-dialog {
    background-color: #f7f7f7;
  }
  .contentFrientList .el-input {
    background-color: #eaeaea;
  }

  .header-box .el-image {
    border-radius: 20px;
    object-fit: cover;
  }

  .el-loading-mask {
    background-color: #f7f7f7 !important;
    border-radius: 12px 12px 0 0;
  }

.el-dialog__header {
    padding: 0;
  }
}
</style>
