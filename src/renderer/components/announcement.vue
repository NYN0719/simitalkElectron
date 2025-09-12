<!-- 群公告 -->
<script setup>
import { ref, watch } from "vue";
import { useAsyncData } from "@/api";
import moment from "moment";
import { ElMessageBox, ElMessage } from "element-plus";
import { messageIdGenerator } from "@/common/utils/encrypt";
import { sendMessage } from "@/common/utils/ipcRendererEvents";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const props = defineProps({
  announcementShow: {
    type: Boolean,
    default: false,
  },
  // 目前群详情
  nowSession: {
    type: Object,
  },
  // 登录人信息
  userInfoMsg: {
    type: Object,
  },
  // 是否群主
  isGroupMaster: {
    type: Boolean,
    default: false,
  },
  // 是从群详情进来还是查看
  noticeMsg: {
    type: Object,
  },
  isDeputyGroupMaster:{
    type: Boolean,
    default: false,
  }
});
const groupNoticeId = ref(null);
const addAnnouncement = ref(false);
const emit = defineEmits([
  "update:modelValue",
  "getannuncementList",
  "update:announcementShow"
]);
const cancle = async () => {
  emit("update:announcementShow", false);
};
const textarea = ref("");
const announcementTitle = ref("");
const announcementArr = ref([]);
const getList = async () => {
  if (props.noticeMsg.type == 1) {
    const res = {
      userId: props.userInfoMsg.id,
      groupId: props.nowSession.thirdID,
    };
    const arr = await useAsyncData("getGroupNotice", res);
    announcementArr.value = arr.content.data;
    announcementArr.value.forEach((ele) => {
      ele.groupNotice = ele.groupNotice.replace(/\\n/g, "\n");
      ele.flag = false;
      if (ele.noticeCreateTime.length > 10) {
        ele.noticeCreateTime = moment(ele.noticeCreateTime).format(
         getI18nPath('dateInfo')
        );
      }
    });
  } else {
    addAnnouncement.value = true;
    textarea.value = props.noticeMsg.obj.groupNotice.replaceAll("\\\\n", "\n").replaceAll("\\n","\n");
  }
  announcementTitle.value = +getI18nPath('userAnnouncement');
};
getList();

// 新增公告
const addItem = async () => {
  textarea.value = "";
  addAnnouncement.value = true;
};
// 点击公告三个点
const clickFlg = async (item) => {
  announcementArr.value.forEach((ele) => {
    if (item.groupNoticeId == ele.groupNoticeId) {
      ele.flag = !ele.flag;
    } else {
      ele.flag = false;
    }
  });
};
// 提交
const submit = async () => {
  ElMessageBox.confirm(getI18nPath('announcementTips'), {
    confirmButtonText:getI18nPath('confirm'),
    cancelButtonText: getI18nPath('cancel'),
  })
    .then(async () => {
      const formattedContent = textarea.value.replace(/\n/g, "\\n");
      // const formattedContent = textarea.value
      const newFormattedContent = textarea.value;
      const obj = {
        userId: props.userInfoMsg.id,
        groupId: props.nowSession.thirdID,
        groupNotice: formattedContent,
        groupNoticeId: groupNoticeId.value || "",
      };
      const arr = await useAsyncData("updateGroupNotice", obj);
      if (arr.resultCode == 200) {
        const clientMessageId = messageIdGenerator();
        const sendData = {
          messageType: 0,
          targetID: props.nowSession.thirdID,
          chartType: 1,
          msgContent: getI18nPath('announcementLineBreak') + newFormattedContent,
          messageBody: {
            clientMessageId,
          },
        };
        sendMessage(sendData);
        getList();
        cancle();
        emit("getannuncementList");
        addAnnouncement.value = false;
      } else {
        ElMessage.error(arr.resultDesc);
      }
    })
    .catch(() => {
      addAnnouncement.value = false;
    });
};
// 编辑修改
const menuItem = async (item, val) => {
  if (val == 1) {
    addAnnouncement.value = true;
    item.flag = false; // 当前的编辑框为false
    textarea.value = item.groupNotice; // 群公告文字
    groupNoticeId.value = item.groupNoticeId; //群公告id
  } else {
    ElMessageBox.confirm(getI18nPath('deleteAnnounTips'), {
      confirmButtonText: getI18nPath('confirm'),
      cancelButtonText: getI18nPath('cancel'),
    })
      .then(async () => {
        const delResopone = await useAsyncData("delGroupNotice", {
          userId: props.userInfoMsg.id,
          groupNoticeId: item.groupNoticeId,
        });
        if (delResopone.resultCode == 200) {
          getList();
          // cancle();
          addAnnouncement.value = false;
          emit("getannuncementList");
          item.flag = false;
        }
      })
      .catch(() => {
        item.flag = false;
      });
  }
};
const handleKeydown = async (event) => {
  // textarea.value = val.replace(/\n/g, '\\n');
  if (event.key === "Enter" && event.shiftKey) {
    // 阻止默认行为，防止提交
    event.preventDefault();
    // 在输入框中插入换行符
    textarea.value += "\n"; // 直接在 v-model 中添加换行符
  }
};
const flagShow = () => {
  announcementArr.value.forEach((ele) => {
    ele.flag = false;
  });
};
</script>
<template>
  <div class="friendBox">
    <el-dialog
      :model-value="announcementShow"
      style="width: 600px; background: #fff; border-radius: 12px"
      center
      @close="cancle"
      :title="getI18nPath('groupAnnouncement')"
    >
      <div class="content">
        <div class="contentFrientList" v-if="addAnnouncement">
          <div class="mb-10">
            <el-input
              ref="textArea"
              :disabled="noticeMsg.type == 2"
              v-model="textarea"
              resize="none"
              show-word-limit
              :minlength="2"
              :maxlength="4000"
              type="textarea"
              :placeholder="getI18nPath('inputAnnouncement')"
              @keydown="handleKeydown"
            />
          </div>
        </div>
        <div
          class="contentList"
          v-else-if="announcementArr.length > 0"
          @click="flagShow"
        >
          <div
            class="contentListItem"
            v-for="(item, index) in announcementArr"
            :key="index"
          >
            <div class="contentListItem-date" v-if="item.noticeCreateTime < 60">
              {{ item.noticeCreateTime }} {{ getI18nPath('minute') }}
            </div>
            <div
              class="contentListItem-date"
              v-else-if="item.noticeCreateTime <= 1440"
            >
              {{ parseInt(item.noticeCreateTime / 60) }} {{ getI18nPath('hours') }}
            </div>
            <div class="contentListItem-date" v-else>
              {{ item.noticeCreateTime }}
            </div>
            <div class="contentListItem-title">
              <div style="overflow: auto; user-select: text; -webkit-user-select: text; -moz-user-select: text; -ms-user-select: text;">{{ item.groupNotice }}</div>
              <div
                class="icon"
                @click.stop="clickFlg(item)"
                v-if="isGroupMaster || isDeputyGroupMaster"
              >
                <el-icon style="transform: rotate(90deg);">
                  <More />
                </el-icon>
                <div class="contentMenu" v-if="item.flag">
                  <span @click="menuItem(item, '1')">{{ getI18nPath('editAnnouncement') }}</span>
                  <span @click="menuItem(item, '2')">{{ getI18nPath('deleteAnnouncement') }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          class="content display"
          v-else-if="!addAnnouncement && announcementArr.length == 0"
        >
          {{ getI18nPath('noAnnouncement') }}
        </div>
      </div>
      <span
        slot="footer"
        class="dialog-footer"
        v-if="(isGroupMaster || isDeputyGroupMaster)&& !addAnnouncement"
      >
        <el-button type="primary" @click="addItem">{{ getI18nPath('addAnnouncement') }}</el-button>
      </span>
      <span
        slot="footer"
        class="dialog-footer"
        v-else-if="(isGroupMaster || isDeputyGroupMaster) && addAnnouncement && noticeMsg.type == 1"
      >
        <el-button @click="addAnnouncement = false">{{ getI18nPath('cancel') }}</el-button>
        <el-button type="primary" :disabled="!textarea" @click="submit"
          >{{ getI18nPath('Submit') }}</el-button
        >
      </span>
      <span slot="footer" class="dialog-footer" v-if="noticeMsg.type == 2">
        <el-button type="primary" @click="cancle">{{ getI18nPath('know') }}</el-button>
      </span>
    </el-dialog>
  </div>
</template>
<style scoped>

.mb-10 {
  margin-bottom: 10px;
}

.content {
  display: flex;
  flex-direction: column;
  min-height: 300px;
  position: relative;
}

.reportMsgtitle {
  margin-bottom: 10px;
}

.reportItemClass {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 10px;

  .reportItemClassItem {
    padding: 10px;
    display: flex;

    span {
      background: #e0e1e2;
      padding: 10px;
      border-radius: 8px;
      color: black;
    }
  }

  .active {
    padding: 10px;
    display: flex;

    span {
      background: #3d8af5;
      padding: 10px;
      border-radius: 8px;
      color: #fff;
    }
  }
}

.reportImgTitle {
  color: #7f7f7f;
  margin-bottom: 10px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  margin-top: 10px;
  align-items: center;
}

.contentList {
  display: flex;
  flex-direction: column;
  max-height: 400px;
  min-height: 400px;
  overflow-y: scroll;

  .contentListItem {
    padding-top: 25px;
    position: relative;

    .contentListItem-date {
      text-align: center;
      font-weight: 400;
      font-size: calc(var(--global-font-size) * 0.875);
      color: #b2b2b2;
      margin-bottom: 15px;
    }

    .contentListItem-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      white-space: pre-wrap;
      padding: 15px;
      background: #f2f2f2;
      border-radius: 8px;
      line-height: 1.5;
      font-size: calc(var(--global-font-size) * 0.875);
      color: #1a1a1a;
      user-select: text;
      -webkit-user-select: text;
      -moz-user-select: text;
      -ms-user-select: text;

      .icon {
        position: relative;
        display: block;
        .contentMenu {
          width: 60px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          background: #e4e4e3;
          flex-direction: column;
          position: absolute;
          z-index: 99999;
          right: 0;

          span {
            padding: 10px 0;
            display: block;
            width: 100%;
            text-align: center;
          }

          span:hover {
            /* width: 60px; */
            background: #fff;
          }
        }
      }
    }
  }
}

.display {
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.el-textarea__inner) {
  min-height: 0 !important;
  height: 350px;
}
</style>
