<!-- 判断是否登录 两个token是否失效， -->
<script setup>
import {
  ref,
  getCurrentInstance,
  reactive,
  onMounted,
  onUnmounted,
  computed,
} from "vue";
const { ipcRenderer } = window.electron;
import { useRouter } from "vue-router";
import { setState, getState } from "@/store";
import init from "@/common/utils/init";
import refreshToken from "@/common/utils/refreshToken";
import sendCode from "@/components/sendCode.vue";
import { useAsyncData } from "@/api";
import { displacementEncrypt } from "@/common/utils/encrypt";
import { md5 } from "js-md5";
import { useChatStore } from "@/store/pinia";
import { useOnline } from "@/store/store";
const useOnlineStore = useOnline();
const online = useOnlineStore.getterIsOnline
const chatStore = useChatStore();
import { ElMessage } from "element-plus";
import UpdateNotification from "@/components/UpdateNotification.vue";
import ShutdownNotice from "@/components/ShutdownNotice.vue";
import { CHILD_VERSION } from "@/constants/config";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath,code2Translate } = useI18nPath(__I18N_PATH__);
import { useI18n } from 'vue-i18n';
import countryIntlConfig from "@/common/utils/countryIntlConfig";
const { locale } = useI18n();

// 计算属性：根据当前语言获取 vue3-country-intl 配置
const countryIntlConfigData = computed(() => {
  return countryIntlConfig.getConfig();
});

// 国旗问题
let documentClickEvt = function (event) {
  setTimeout(() => {
    if (
      event.target.className !== "btn-popover" &&
      event.target.className !== "search-input"
    ) {
      schemaPopoverData.defaultVisible2 = false;
    }
  }, 100);
};

onMounted(() => {
  setTimeout(() => {
    document.documentElement.addEventListener("click", documentClickEvt, false);
  }, 800);
  if (localStorage.getItem("phoneNumber")) {
    loginUsername.value = localStorage.getItem("phoneNumber");
    schemaPopoverData.default = localStorage.getItem("countryCode");
  }
  // 调用初始化函数
  initialize();
});

onUnmounted(function () {
  document.documentElement.removeEventListener(
    "click",
    documentClickEvt,
    false
  );
});

const router = useRouter();
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
const tabBar = ref(1);
const showLogin = ref(false);
const privacyCheck = ref(true);
const isRotate = ref(false);

// 登录用到的变量
const loginUsername = ref("");
const loginPassword = ref("");
const loading = ref(false);
// 手机未注册弹窗是否展示
const dialogVisible = ref(false);
// 账号被封禁弹窗
const accountFrozenVisible = ref(false);
const frozenMessageOverride = ref("");
let schemaPopoverData = reactive({
  default: "86",
  defaultVisible: false,
  defaultVisible2: false,
});

const openUserService = async () => {
  let groupValue = '';
  if(import.meta.env.VITE_APP_TYPE == 'global'){
    groupValue = locale.value == 'en-US' ? 'simiworld_user_service_agreement_english' : 'simiworld_user_service_agreement'
  }else{
    groupValue = locale.value == 'en-US' ? 'simitalk_user_service_agreement_english' : 'simitalk_user_service_agreement'
  }
  const config = await useAsyncData("getConfig",{
    group:groupValue
  });
  await window.api.openExternal(config.content.data);
};

const openPrivacyPolicy = async () => {
  let groupValue = '';
  if(import.meta.env.VITE_APP_TYPE == 'global'){
    groupValue = locale.value == 'en-US' ? 'simiworld_user_privacy_policy_english' : 'simiworld_user_privacy_policy'
  }else{
    groupValue = locale.value == 'en-US' ? 'simitalk_user_privacy_policy_english' : 'simitalk_user_privacy_policy'
  }
  const config = await useAsyncData("getConfig",{
    group:groupValue
  });
  await window.api.openExternal(config.content.data);
};

// 使用国家排序函数
const sort = computed(() => {
  return countryIntlConfig.getSortFunction(countryIntlConfig.getCurrentLanguage());
});

// 手机未注册弹窗展示内容
const popupData = ref({
  popupTitle: getI18nPath('noPhoneTips'),
  popupMessage: getI18nPath('registPhoneTips'),
  confirmText: getI18nPath('goRegister'),
  callback: () => {
    dialogVisible.value = false;
    gotoSignup();
  },
});

// 登录
const onLogin = async () => {
  try {
    if (!online.value) {
      $message.error(getI18nPath('checkNetwork'));
      return;
    }

    if (!privacyCheck.value) {
      $message.error(getI18nPath('checkAgreement'));
      return;
    }

    if (!loginUsername.value) {
      $message.error(getI18nPath('inputPhone'));
      return;
    }

    if (!loginPassword.value) {
      $message.error(getI18nPath('inputPwd'));
      return;
    }

    // 防止重复点击
    if (loading.value) {
      return;
    }
    loading.value = true;
    // $message.info("正在登录，请稍候...");

    const reData = {
      userName: displacementEncrypt(String(loginUsername.value)),
      password: md5(loginPassword.value),
      deviceType: 2,
      countryCode: schemaPopoverData.default,
    };
    let loginObj = await useAsyncData("userLoginByChainless", reData);

    if (loginObj.resultCode === "345") {
      dialogVisible.value = true;
      loading.value = false;
    } else if (loginObj.resultCode === "200") {
      // $message.info("正在初始化数据，请稍候...");
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.token = loginObj.content.token;
      newGlobal.notificationSound = newGlobal.notificationSound ?? 1;
      newGlobal.refreshToken = loginObj.content.refreshToken;
      newGlobal.userInfo = loginObj.content.data;
      setState(newGlobal, "state");
      setState({}, "selectedfriend");
      await init(loginObj.content.data.id);
      localStorage.setItem("phoneNumber", loginUsername.value);
      localStorage.setItem("countryCode", schemaPopoverData.default);
      loading.value = false;
    } else if (loginObj.resultNewCode === "ER531") {
      // 账号被临时封禁，展示自定义弹窗
      frozenMessageOverride.value = loginObj.resultDesc || "";
      accountFrozenVisible.value = true;
      loading.value = false;
    }else {
      const { resultCode, resultDesc } = loginObj
      $message.error(code2Translate(resultCode,resultDesc));
      loading.value = false;
    }
  } catch (error) {
    loading.value = false;
    console.error("登录过程中发生错误:", error);
    $message.error(getI18nPath('loginFail'));

    ipcRenderer.invoke("check-network");
  }
};

// 注册用到的变量
const signupUsername = ref("");
const signupPassword = ref("");
const signupCode = ref("");
//注册
const onSignup = async () => {
  try {
    if (!online.value) {
      $message.error(getI18nPath('checkNetwork'));
      return;
    }

    // 注册
    if (!privacyCheck.value) {
      // 是否勾选了隐私协议
      $message.error(getI18nPath('checkAgreement'));
      return;
    }

    if (!signupUsername.value) {
      // 判断手机号是否合法
      $message.error(getI18nPath('inputPhone'));
      return;
    }

    if (signupCode.value.length !== 6) {
      // 判断验证码是否是6位
      $message.error(getI18nPath('reInputCode'));
      return;
    }

    if (signupPassword.value.length < 6) {
      // 判断密码是否合法
      $message.error(getI18nPath('pwdLong'));
      return;
    }

    loading.value = true;

    const reData = {
      countryCode: schemaPopoverData.default,
      userAccount: displacementEncrypt(String(signupUsername.value)),
      userPassWord: md5(signupPassword.value),
      smsCode: signupCode.value,
      deviceType: 2,
    };

    let registerObj = await useAsyncData("userRegisterByChainless", reData);

    if (registerObj.resultCode === 200) {
      loading.value = false;
      $message({
        message: code2Translate(registerObj.resultCode,registerObj.resultDesc),
        type: "success",
      });

      // 注册成功，存储 token 及用户信息
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.token = registerObj.content.token;
      newGlobal.notificationSound = newGlobal.notificationSound ? 1 : 0;
      newGlobal.refreshToken = registerObj.content.refreshToken;
      newGlobal.userInfo = registerObj.content.data;
      setState(newGlobal, "state");
      await init(registerObj.content.data.id);
      router.push({ name: "home", replace: true });
    } else {
      loading.value = false;
      const { resultCode, resultDesc } = registerObj
      $message({
        message: code2Translate(resultCode,resultDesc),
        type: "warning",
      });
    }
  } catch (error) {
    loading.value = false; // 确保在发生错误时停止加载状态
    console.error("注册过程中发生错误:", error); // 打印错误信息
    $message.error(getI18nPath('registFail')); // 提示用户
  }
};
// 去登录
const gotoLogin = () => {
  showPassword.value = false;
  goRotate();
  setTimeout(() => {
    tabBar.value = 1;
  }, 200);
};
// 注册新账号
const gotoSignup = () => {
  showPassword.value = false;
  goRotate();
  setTimeout(() => {
    tabBar.value = 2;
  }, 200);
};
// 忘记密码
const gotoForgot = () => {
  goRotate();
  setTimeout(() => {
    tabBar.value = 3;
  }, 200);
};
const goRotate = () => {
  isRotate.value = true;
  schemaPopoverData.default = "86";
  setTimeout(() => {
    isRotate.value = false;
  }, 300);
};

const updateNotificationRef = ref(null);
const shutdownNoticeRef = ref(null);
const pendingAfterShutdownAction = ref(null);
// 修改 checkUpdates 方法，添加回调函数参数
// 在 checkUpdates 方法中添加一个变量来跟踪是否需要等待更新
const needUpdate = ref(false);

const showShutdownNoticeThen = (nextAction) => {
  pendingAfterShutdownAction.value = nextAction || null;
  if (shutdownNoticeRef.value?.showNotice) {
    shutdownNoticeRef.value.showNotice();
    return;
  }
  if (nextAction) {
    nextAction();
  }
};

const handleShutdownNoticeClosed = async () => {
  const action = pendingAfterShutdownAction.value;
  pendingAfterShutdownAction.value = null;
  if (action) {
    await action();
  }
};

// 修改 checkUpdates 方法
const checkUpdates = (callback) => {
  useAsyncData("upgradeVersion", {
    type: "pc",
    appVersion: version.value,
  })
    .then((res) => {
      if (res.resultCode == 200) {
        if (!res.content.upgrade) {
          // 版本一致，继续执行回调
          if (callback) callback(true);
          return;
        }
        // 版本不一致，设置更新信息并显示更新提示
        chatStore.setVersionInfo({
          show: true,
          ...res.content,
        });

        // 标记需要更新
        needUpdate.value = true;
        // 确保 UpdateNotification 组件显示
        if (updateNotificationRef.value) {
          updateNotificationRef.value.checkForUpdate();
        } else {
          console.warn("UpdateNotification 组件引用不存在");
          // 如果组件引用不存在，也允许继续
          if (callback) callback(true);
        }
      } else {
        ElMessage.error(res.resultMsg || getI18nPath('checkUpdateFail'));
        // 检查失败，继续执行回调
        if (callback) callback(true);
      }
    })
    .catch((err) => {
      console.error("检查更新出错:", err);
      // 发生错误，继续执行回调
      if (callback) callback(true);
    });
};

// 添加处理"稍后更新"事件的方法
// 修改 handleUpdateLater 方法
const handleUpdateLater = async () => {
  // 如果有等待的回调，执行它
  needUpdate.value = false;
  chatStore.setVersionInfo({ show: false }); // 确保更新提示框被关闭
  showShutdownNoticeThen(async () => {
    const global = await getState(); // 获取全局状态
    if (global && global.userInfo) {
      console.log("稍后更新，继续进入应用");
      await init(global.userInfo.id);
    } else {
      console.log("未登录状态，显示登录界面");
      showLogin.value = true;
    }
  });
};
// 修改 checkToken 方法
const checkToken = async () => {
  try {
    // 先获取全局状态
    const global = await getState();
    const isApiCheck = await getState("isApiCheck");
    const isSocketCheck = await getState("isSocketCheck");
    console.log("api检查状态", isApiCheck);
    console.log("socket检查状态", isSocketCheck);
    if (!isApiCheck && !isSocketCheck) {
      // 二次执行API和Socket检查
      console.log("二次执行API和Socket检查");
      await ipcRenderer.invoke("check-network");
    }
    // 在域名设置完成后，再执行refreshToken
    console.log("域名检查完成，开始刷新Token");
    const refreshTokenObj =
      global && global.token && global.userInfo
        ? await refreshToken()
        : { type: 0 };
    console.log("refreshToken type", refreshTokenObj.type);

    // 处理强制登出情况
    if (refreshTokenObj.forceLogout) {
      setState({}, "state");
      setState({}, "selectedfriend");
      showLogin.value = true;
      return;
    }

    // 处理token刷新结果
    if (refreshTokenObj.type === 1) {
      if (global?.userInfo?.id) {
        await init(global.userInfo.id);
      }
    } else {
      showLogin.value = true;
    }
  } catch (error) {
    console.error("检查环境或Token验证失败:", error);
    ipcRenderer.invoke("check-network");
    showLogin.value = true;
  }
};

// 添加初始化函数
const initialize = async () => {
  await getVersion();
  // 先检查更新，然后再进行其他操作
  checkUpdates(async (canProceed) => {
    if (canProceed) {
      showShutdownNoticeThen(async () => {
        await checkToken();
      });
    }
  });
};

const validateInput = () => {
  loginUsername.value = loginUsername.value.replace(/[^0-9]/g, "");
};
const resgisInput = () => {
  signupUsername.value = signupUsername.value.replace(/[^0-9]/g, "");
};
onMounted(() => {});
// 查看日志
const viewClick = () => {
  ipcRenderer.send("open-log-folder");
};
const version = ref("1.0.0");
const getVersion = async () => {
  version.value = await getState("appVersion");
};
const showPassword = ref(false);

// 添加一个切换密码显示状态的方法
const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value;
};
const goSimiTalkTop = (num) => {
  if(num == 1){
    window.open('https://www.simitalk.com?section=contact','_blank')
  }else{
     window.open('https://www.simitalk.top/appdownload','_blank')
  }
  
};
getVersion();
</script>
<template>
  <div class="start" :class="{ 'show-login': showLogin }">
    <div class="start-content">
      <img src="@/assets/images/logo.png" alt="" class="logo" />
      <p class="app-slogan">{{getI18nPath('slogan')}}</p>
    </div>
    <div class="login-area" :class="{ rotate: isRotate }">
      <div class="box" v-if="tabBar === 1">
        <vue3-country-intl
          schema="popover"
          popover-class="popover-class1111"
          v-model="schemaPopoverData.default"
          v-model:visible="schemaPopoverData.defaultVisible2"
          :use-chinese="countryIntlConfigData.useChinese"
          :sort="sort"
          :searchInputPlaceholder="countryIntlConfigData.searchPlaceholder"
        >
          <div>
            <button
              type="button"
              @click="
                schemaPopoverData.defaultVisible2 =
                  !schemaPopoverData.defaultVisible2
              "
              class="btn-popover"
            >
              +{{ schemaPopoverData.default }}
              <el-icon v-if="schemaPopoverData.defaultVisible2"
                ><ArrowUp
              /></el-icon>
              <el-icon v-else><ArrowDown /></el-icon>
            </button>
          </div>
        </vue3-country-intl>
        <p class="box-title">{{getI18nPath('loginNumber')}}</p>
        <input
          type="text"
          :placeholder="getI18nPath('account')"
          v-model="loginUsername"
          class="accountNumber"
          @input="validateInput"
          @keyup.enter="onLogin"
        />
        <div class="password-container">
          <input
            :type="showPassword ? 'text' : 'password'"
            :placeholder="getI18nPath('inputPwd')"
            v-model="loginPassword"
            @keyup.enter="onLogin"
            style="padding-right: 35px"
          />
          <div class="password-toggle" @click="togglePasswordVisibility">
            <el-icon v-if="showPassword"><View /></el-icon>
            <el-icon v-else><Hide /></el-icon>
          </div>
        </div>
        <el-button @click="onLogin" :loading="loading">{{getI18nPath('login')}}</el-button>
        <div class="options">
          <span @click="gotoForgot">
            <!-- 忘记密码 -->
          </span>
          <!-- |  -->
          <span @click="gotoSignup">{{getI18nPath('registNewAccount')}}</span>
        </div>
        <p class="privacy-check">
          <!-- 选中 -->
          <el-icon
            color="#3D8AF5"
            size="16px"
            @click="privacyCheck = false"
            v-if="privacyCheck"
            ><CircleCheckFilled
          /></el-icon>
          <el-icon
            color="#3D8AF5"
            size="16px"
            @click="privacyCheck = true"
            v-else
            ><CircleCheck
          /></el-icon>
          <span
            >{{getI18nPath('iRead')}}<span
              class="user-service"
              @click="openUserService"
              >{{getI18nPath('userService')}}</span
            >
            <span class="privacy-policy" @click="openPrivacyPolicy"
              >{{getI18nPath('privacy')}}</span
            >{{getI18nPath('iKnow')}}</span
          >
        </p>
      </div>
      <div class="box" v-else-if="tabBar === 2">
        <vue3-country-intl
          schema="popover"
          popover-class="popover-class1111"
          v-model="schemaPopoverData.default"
          v-model:visible="schemaPopoverData.defaultVisible2"
          :use-chinese="countryIntlConfigData.useChinese"
          :sort="sort"
          :searchInputPlaceholder="countryIntlConfigData.searchPlaceholder"
        >
          <button
            type="button"
            @click.stop="
              schemaPopoverData.defaultVisible2 =
                !schemaPopoverData.defaultVisible2
            "
            class="btn-popover"
          >
            +{{ schemaPopoverData.default }}
            <el-icon v-if="schemaPopoverData.defaultVisible2"
              ><ArrowUp
            /></el-icon>
            <el-icon v-else><ArrowDown /></el-icon>
          </button>
        </vue3-country-intl>
        <p class="box-title">{{ getI18nPath('registAccount') }}</p>
        <input
          type="text"
          @input="resgisInput"
          :placeholder="getI18nPath('inputPhone')"
          v-model="signupUsername"
          class="accountNumber"
        />
        <div class="input-box">
          <input
            type="text"
            max="6"
            :placeholder="getI18nPath('inputCode')"
            v-model="signupCode"
          />
          <send-code
            class="sendCode"
            :phone="signupUsername"
            :type="1"
            :countryCode="'86'"
          ></send-code>
        </div>
        <div class="password-container">
          <input
            :type="showPassword ? 'text' : 'password'"
            :placeholder="getI18nPath('inputPwd')"
            v-model="signupPassword"
            style="padding-right: 35px"
          />
          <div class="password-toggle" @click="togglePasswordVisibility">
            <el-icon v-if="showPassword"><View /></el-icon>
            <el-icon v-else><Hide /></el-icon>
          </div>
        </div>
        <!-- <input
          type="password"
          placeholder="请输入密码"
         
        /> -->
        <el-button @click="onSignup" :loading="loading">{{getI18nPath('regist')}}</el-button>
        <p class="tologin" @click="gotoLogin">{{getI18nPath('registed')}}</p>
        <p class="privacy-check">
          <el-icon
            color="#3D8AF5"
            size="16px"
            v-if="!privacyCheck"
            @click="privacyCheck = true"
            ><CircleCheck
          /></el-icon>
          <el-icon
            color="#3D8AF5"
            size="16px"
            v-else
            @click="privacyCheck = false"
            ><CircleCheckFilled
          /></el-icon>
          <span
            >{{getI18nPath('iRead')}}<span
              class="user-service"
              @click="openUserService"
              >{{getI18nPath('userService')}}</span
            >
            <span class="privacy-policy" @click="openPrivacyPolicy"
              >{{getI18nPath('privacy')}}</span
            >{{getI18nPath('iKnow')}}</span
          >
        </p>
      </div>
      <div class="box" v-else-if="tabBar === 3">
        <p class="box-title">{{getI18nPath('forgetPwd')}}</p>
      </div>
    </div>
    <el-dialog
      v-model="dialogVisible"
      :title="popupData.popupTitle"
      style="width: 30%"
      center
    >
      <span>{{ popupData.popupMessage }}</span>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">{{getI18nPath('cancel')}}</el-button>
          <el-button type="primary" @click="popupData.callback">
            {{ popupData.confirmText }}
          </el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog
      v-model="accountFrozenVisible"
      custom-class="frozen-dialog"
      show-close="false"
      :close-on-click-modal="false"
      center
    >
      <div class="frozen-content">
        <div class="frozen-icon" aria-hidden="true">
          <img src="@/assets/images/startJg.png" alt="" />
        </div>
        <div class="frozen-title">{{ getI18nPath('accountFrozenTitle') }}</div>
        <div class="frozen-desc">
            {{ getI18nPath('accountFrozenDescPrefix') }}
            <span class="highlight">{{ getI18nPath('accountFrozenDescHighlight') }}</span>
            {{ getI18nPath('accountFrozenDescSuffix') }}
            <span class="contactUs" @click="goSimiTalkTop('1')">{{ getI18nPath('accountFrozenContact') }}</span>
        </div>
      </div>
       <!-- <div class="frozenFooter" @click="goSimiTalkTop('2')">
         {{ getI18nPath('download') }}
        </div> -->
        <div class="footerGG" @click="goSimiTalkTop('2')">
          <img src="@/assets/images/guangao.png" alt="">
          <!-- <div class="footerGGTitle">SimiTalk</div>
          <div class="footerDec">{{getI18nPath('privateChatNoDataStorage')}}</div> -->
        </div>
    </el-dialog>

    <div class="footer">
      <div class="dataLoading" v-if="!showLogin">
        {{getI18nPath('loading')}}<span class="loading-dots"
          ><span>·</span><span>·</span><span>·</span></span
        >
      </div>
      <p class="version">{{getI18nPath('simi')}} {{ version }}{{ CHILD_VERSION }}</p>
      <p class="viewLog" @click="viewClick()">{{getI18nPath('seeLog')}}</p>
    </div>
    <UpdateNotification
      ref="updateNotificationRef"
      @update-later="handleUpdateLater"
    />
    <ShutdownNotice
      ref="shutdownNoticeRef"
      :auto-show-on-mount="false"
      :show-on-window-focus="false"
      @closed="handleShutdownNoticeClosed"
    />
  </div>
</template>
<style lang="less">
.iti-flag {
  display: none !important;
}
.accountNumber {
  padding-left: 64px !important;
}
.vue-country-intl-popover {
  width: 310px !important;
  margin-top: 10px !important;
  margin-left: 10px !important;
}

.vue-country-list-wrap {
  overflow-x: hidden !important;
}
.start {
  .user-service,
  .privacy-policy {
    color: #3d8af5;
    cursor: pointer;
    position: relative;
  }
  .vue-country-item.selected {
    background-color: #3d8af5;
  }
  .btn-popover {
    width: 70px !important;
    color: #585e6d !important;
    font-weight: 500 !important;
    font-size: var(--global-font-size) !important;
    cursor: pointer;
    background-color: transparent !important;
    border: none !important;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .vue-country-intl-schema-popover {
    top: 56px;
    left: 0px;
    height: 45px;
  }
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  bottom: 0;
  background-image: url(../../assets/images/bg.jpg);
  background-size: 408px 367px;
  background-position: -20px -20px;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;

  .start-content {
    text-align: center;
    transition: transform 0.5s ease-in-out;
    .logo {
      width: 207px;
      height: 207px;
      margin-bottom: 12px;
    }
    .app-slogan {
      font-size: calc(var(--global-font-size) * 1.3125);
      color: #fff;
    }
  }
  .login-area {
    width: 357px;
    background-color: #fff;
    border-radius: 13px;
    overflow: hidden;
    box-sizing: border-box;
    padding: 40px 35px;
    position: absolute;
    right: -100%;
    transition: right 0.5s ease-in-out;
    .box {
      display: flex;
      flex-direction: column;
      align-items: center;
      position: relative;
      .box-title {
        font-weight: 500;
        font-size: calc(var(--global-font-size) * 1.125);
        color: #1a1a1a;
        margin-bottom: 36px;
      }
      .input-box {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 288px;
        height: 46px;
        border-radius: 23px;
        border: 1px solid #3d8af5;
        margin-bottom: 25px;
        overflow: hidden;
        position: relative;
        input {
          width: 180px;
          line-height: 46px;
          border: none;
          box-sizing: border-box;
          padding: 0 25px;
          margin-bottom: 0;
          outline: none;
        }
        .sendCode {
          //  width: 30%;
          position: absolute;
          right: 0;
          button {
            width: 100px;
            margin-bottom: 0;
            background: none;
            outline: none;
            font-family: PingFang SC;
            font-weight: 400;
            font-size: calc(var(--global-font-size) * 0.875);
            color: #657787;
          }
        }
      }
      .tologin {
        font-size: calc(var(--global-font-size) * 0.75);
        color: #585e6d;
        cursor: pointer;
        margin-bottom: 15px;
      }
      input {
        width: 288px;
        line-height: 46px;
        border-radius: 23px;
        border: 1px solid #3d8af5;
        box-sizing: border-box;
        padding: 0 25px;
        margin-bottom: 25px;
        font-weight: 500;
        font-size: var(--global-font-size);
        outline: none;
        color: #3d8af5;
      }
      input:focus {
        border-color: #3d8af5; /* 修改为你想要的颜色 */
      }
      input::placeholder {
        color: #657787;
      }
      input:last-child {
        margin-bottom: 45px;
      }
      button {
        width: 288px;
        height: 46px;
        background: #3d8af5;
        border-radius: 23px;
        border: none;
        color: #fff;
        font-weight: 500;
        font-size: calc(var(--global-font-size) * 1.125);
        cursor: pointer;
        margin-bottom: 25px;
      }
      .options {
        margin-bottom: 50px;
        span {
          font-weight: 500;
          font-size: var(--global-font-size);
          color: #585e6d;
          cursor: pointer;
        }
      }
      .privacy-check {
        display: flex;
        font-size: calc(var(--global-font-size) * 0.8125);
        line-height: 20px;
        color: #585e6d;
        margin-top: 10px;
        span {
          margin-top: -2px;
          margin-left: 4px;
        }
      }
      .vue-country-intl-schema-popover {
        position: absolute;
      }
    }
  }
  @keyframes rotate {
    0% {
      transform: rotateY(0deg);
    }
    50% {
      transform: rotateY(90deg);
    }
    100% {
      transform: rotateY(0deg);
    }
  }
  .login-area.rotate {
    animation: rotate 300ms 1 ease-in-out;
  }
}
.start.show-login {
  .start-content {
    transform: translateX(-90%);
  }
  .login-area {
    right: 10%;
  }
}
.selected {
  background: #3d8af5 !important;
}
.selected-text {
  display: none !important;
}
.vue-country-item:hover {
  background-color: #3d8af5 !important;
}
/* 对于 Chrome, Safari 和 Edge */
input[type="number"]::-webkit-inner-spin-button,
input[type="number"]::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

/* 对于 Firefox */
input[type="number"] {
  -moz-appearance: textfield;
}
.footer {
  position: absolute;
  bottom: 30px;
  left: 50%;
  padding: 0 30px;
  transform: translate(-50%, 0);
  text-align: center;
  color: #fff;
  font-size: calc(var(--global-font-size) * 0.875);
  .version {
    margin-bottom: 10px;
  }
  .viewLog {
    cursor: pointer;
    font-size: calc(var(--global-font-size) * 0.75);
  }
  .dataLoading {
    margin-bottom: 80px;
    font-size: calc(var(--global-font-size) * 1.125);
    text-align: center;
    .loading-dots {
      display: inline-block;

      span {
        display: inline-block;
        animation: dotFade 1.4s infinite ease-in-out both;
        font-size: calc(var(--global-font-size) * 1.375);
        &:nth-child(1) {
          animation-delay: 0s;
        }

        &:nth-child(2) {
          animation-delay: 0.2s;
        }

        &:nth-child(3) {
          animation-delay: 0.4s;
        }
      }
    }
  }
}
@keyframes dotFade {
  0%,
  80%,
  100% {
    opacity: 0;
    transform: scale(0.8);
  }
  40% {
    opacity: 1;
    transform: scale(1);
  }
}
.password-container {
  position: relative;
  width: 288px;
  margin-bottom: 25px;

  input {
    width: 100%;
    padding-right: 40px; // 为眼睛图标留出空间
  }

  .password-toggle {
    position: absolute;
    right: 15px;
    top: 35%;
    transform: translateY(-50%);
    padding-left: 10px;
    cursor: pointer;
    color: #657787;

    &:hover {
      color: #3d8af5;
    }
  }
}

/* Account frozen dialog styles */
.frozen-dialog .el-dialog__header {
  display: none;
}
.frozen-dialog .el-dialog__body {
  padding: 24px 32px !important;
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 6px 24px rgba(61,138,245,0.15);
  text-align: center;

}
.frozen-content {
  padding: 6px 10px;
  display: flex;
  align-items: center;
  flex-direction: column;
}
.frozen-icon {
  margin: 8px auto 12px;
}
.frozen-title {
  font-size: 18px;
  font-weight: 700;
  color: #111827;
  margin-bottom: 8px;
}
.frozen-desc {
  color: #000;
  line-height: 1.6;
  white-space: pre-wrap;
  margin-bottom: 10px;
  text-align: center;
}
.frozen-desc .highlight { color: #ff4d4f; font-weight: 700;cursor: pointer; }
.frozen-btn {
  background: #3d8af5;
  border-radius: 24px;
  padding: 8px 36px;
  color: #fff;
}
.contactUs{
  color: #3d8af5;
  cursor: pointer;
}
.frozenFooter{
   margin: 0 auto;
  margin-top: 20px;
  text-align: center;
  color: #3d8af5;
  cursor: pointer;
  padding-bottom: 20px;
  font-size: 18px;
 
}
.footerGG{
  max-width: 90%;
  height: auto;
  margin: 0 auto;
  padding-bottom: 20px;
  // padding-bottom: 30px;
  position: relative;
  cursor: pointer;
  object-fit: cover;
  img{
    width: 100%; 
    height: 100%;
  }
}
.footerGGTitle{
  position: absolute;
  top: 10px;
  left: 20px;
  background: var(--blue, linear-gradient(239deg, #3DF574 -2.57%, #3DD6F5 44.58%, #3D8AF5 91.55%));
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  font-size: 20px;
}
.footerDec{
  position: absolute;
  top: 40px;
  left: 20px;
  color: #000;
  font-size: 12px;
}
</style>
