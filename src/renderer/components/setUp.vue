<script setup>
import { onMounted, ref, computed } from "vue";
import { getState, setState, getUserInfo } from "@/store";
import { ElMessage, ElMessageBox } from "element-plus";
import { logoutFunction } from "@/common/utils";
import { useChatStore } from "@/store/pinia";
import LanguageSelect from "./LanguageSelect.vue";
import TranslateLanguageSelect from "./TranslateLanguageSelect.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const chatStore = useChatStore();
const props = defineProps({
  setUpModelShow: {
    type: Boolean,
    default: false,
  },
});

const notificationSound = ref(false);

const emit = defineEmits(["update:modelValue", "update:setUpModelShow"]);
const cancleSetUp = async () => {
  emit("update:setUpModelShow", false);
};
// 退出登录
const logout = () => {
  ElMessageBox.confirm(getI18nPath("logoutTips"), getI18nPath("tips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    type: "warning",
    customClass: "logout-confirm-no-drag",
    modalClass: "logout-confirm-overlay-no-drag",
  })
    .then(() => {
      logoutFunction();
      chatStore.setLastSelectedThirdID(0);
      setState({}, "selectedfriend");
      setState(false, "sessionListFoldStatus");
      emit("update:setUpModelShow", false);
    })
    .catch((e) => {
      console.log(e);
    });
};
// 处理声音开关
const handleSoundChange = async (value) => {
  const global = await getState();
  let newGlobal = Object.assign({}, global);
  newGlobal.notificationSound = value ? 0 : 1;
  setState(newGlobal, "state");
};

// 获取声音设置
const getSoundSetting = async () => {
  const sound = await getState("state");
  // 0 代表开启声音，1 代表关闭声音
  notificationSound.value = sound.notificationSound == 0 ? true : false;
};

const FONT_SIZE_OPTIONS = [
  { label: getI18nPath("small"), value: "14px" },
  { label: getI18nPath("standard"), value: "16px" },
  { label: getI18nPath("large"), value: "18px" },
  { label: getI18nPath("extraLarge"), value: "20px" },
];
const fontSize = ref("16px");

const handleFontSizeChange = async (value) => {
  fontSize.value = value;
  document.documentElement.style.setProperty("--global-font-size", value);
  const global = await getState();
  let newGlobal = Object.assign({}, global);
  newGlobal.fontSize = value;
  setState(newGlobal, "state");
};

const getFontSizeSetting = async () => {
  const state = await getState('state');
  fontSize.value = state.fontSize || '16px';
  document.documentElement.style.setProperty('--global-font-size', fontSize.value);
};

// 获取当前字体大小的显示文本
const currentFontSizeLabel = computed(() => {
  const option = FONT_SIZE_OPTIONS.find(item => item.value === fontSize.value);
  return option ? option.label : getI18nPath("standard");
});

const userInfoObj = ref({});
onMounted(async () => {
  getSoundSetting();
  getFontSizeSetting();
  const userInfo = await getUserInfo();
  userInfoObj.value = userInfo;
});
function copyOrderNumber(val) {
  navigator.clipboard.writeText(val).then(() => {
    ElMessage({
      type: "success",
      message: getI18nPath("copySuccess"),
    });
  });
}
const handleTranslateLanguageChange = () => {
  chatStore.clearTableMsgTranslateStatus();
}
</script>

<template>
  <div>
    <el-dialog
      style="border-radius: 8px; width: 470px; "
      :model-value="setUpModelShow"
      :title="getI18nPath('set')"
      @close="cancleSetUp"
    >
      <div class="content">
        <div class="user-info">
          <img :src="userInfoObj.userHeadUrl" class="avatar" />
          <div class="info">
            <div class="nickname">{{ userInfoObj.userNick }}</div>
            <div class="user-id">
              CID: {{ userInfoObj.userName }}
              <el-icon
                @click="copyOrderNumber(userInfoObj.userName)"
                style="cursor: pointer"
                ><CopyDocument
              /></el-icon>
            </div>
          </div>
          <el-button type="primary" class="logout-btn" @click="logout">{{
            getI18nPath("logout")
          }}</el-button>
        </div>
        <div class="settings">
          <span class="label">{{ getI18nPath("tipsVoice") }}</span>
          <div class="setting-item">
            <span class="desc">{{ getI18nPath("newMsgVoice") }}</span>
            <el-switch
              v-model="notificationSound"
              @change="handleSoundChange"
              class="sound-switch"
            />
          </div>
        </div>
        <div class="settings">
          <span class="label">{{ getI18nPath("selectLang") }}</span>
          <div class="setting-item">
            <span class="desc">{{ getI18nPath("setAppViewLanguage") }}</span>
            <LanguageSelect />
          </div>
        </div>
        <!-- 翻译目标语言 -->
        <div class="settings">
          <span class="label">{{
            getI18nPath("translateTargetLanguage")
          }}</span>
          <div class="setting-item">
            <span class="desc">{{
              getI18nPath("setTranslateTargetLanguage")
            }}</span>
            <TranslateLanguageSelect @change="handleTranslateLanguageChange"/>
          </div>
        </div>
        <!-- <div class="settings">
          <span class="label">{{ getI18nPath("fontSize") }}</span>
          <div class="setting-item">
            <span class="desc">{{ getI18nPath("globalFontSize") }}</span>
            <el-dropdown @command="handleFontSizeChange">
              <span class="el-dropdown-link">
                {{ currentFontSizeLabel }}
                <el-icon class="el-icon--right">
                  <ArrowDown />
                </el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="item in FONT_SIZE_OPTIONS"
                    :key="item.value"
                    :command="item.value"
                    >{{ item.label }}</el-dropdown-item
                  >
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div> -->
      </div>
    </el-dialog>
  </div>
</template>

<style scoped lang="less">

.content,
.content * {
  app-region: no-drag !important;
  -webkit-app-region: no-drag !important;
}

.content {
  .user-info {
    display: flex;
    align-items: center;
    padding: 20px;
    background: #f7f7f7;
    border-radius: 8px;
    margin-bottom: 20px;

    .avatar {
      width: 60px;
      height: 60px;
      border-radius: 8px;
      margin-right: 15px;
    }

    .info {
      flex: 1;

      .nickname {
        font-size: var(--global-font-size);
        font-weight: 500;
        margin-bottom: 5px;
      }

      .user-id {
        font-size: calc(var(--global-font-size) * 0.875);
        color: #999;
      }
    }

    .logout-btn {
      margin-left: auto;
    }
  }

  .settings {
    .setting-item {
      display: flex;
      align-items: center;
      padding: 5px 0 15px;
      line-height: 26px;
      outline: none;
      .label {
        font-size: calc(var(--global-font-size) * 0.9375);
        margin-right: 15px;
      }

      .desc {
        font-size: calc(var(--global-font-size) * 0.8125);
        color: #999;
        flex: 1;
      }

      .sound-switch {
        margin-left: auto;
        outline: none;
      }
    }
  }
}

:deep(.el-dialog__body) {
  padding: 0 20px 20px;
}

:deep(.el-dialog),
:deep(.el-dialog__header),
:deep(.el-dialog__body),
:deep(.el-dialog__footer),
:deep(.el-overlay),
:deep(.logout-confirm-no-drag),
:deep(.logout-confirm-no-drag *) {
  app-region: no-drag;
  -webkit-app-region: no-drag;
}



:deep(.el-dropdown) {
  margin-left: auto;
}

</style>

<style lang="less">
.logout-confirm-overlay-no-drag,
.logout-confirm-overlay-no-drag *,
.logout-confirm-no-drag,
.logout-confirm-no-drag * {
  app-region: no-drag !important;
  -webkit-app-region: no-drag !important;
}
</style>
