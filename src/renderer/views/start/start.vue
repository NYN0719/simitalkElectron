<!-- 判断是否登录 两个token是否失效， -->
<script setup>
import {
  ref,
  getCurrentInstance,
  reactive,
  onMounted,
  onUnmounted,
  computed,
  watch,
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
const online = useOnlineStore.getterIsOnline;
const chatStore = useChatStore();
import { ElMessage } from "element-plus";
import UpdateNotification from "@/components/UpdateNotification.vue";
import { VERSION_BETA } from "@/constants/config";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath, code2Translate } = useI18nPath(__I18N_PATH__);
import { useI18n } from "vue-i18n";
import countryIntlConfig from "@/common/utils/countryIntlConfig";
const { locale } = useI18n();
import { createMessage } from "@/common/plugins/globalMessage";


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

// 监听区号变化，确保选择后下拉框关闭
const handleCountryCodeChange = (newCode) => {
  console.log('Country code changed to:', newCode);
  // 无论选择什么，都关闭下拉框
  schemaPopoverData.defaultVisible2 = false;
};

// 处理国家选择，先清空再赋值
const handleCountrySelect = (newCode) => {
  console.log('Country selected:', newCode);
  // 先清空当前值
  schemaPopoverData.default = '';
  // 然后赋值新值
  setTimeout(() => {
    schemaPopoverData.default = newCode;
    // 关闭下拉框
    schemaPopoverData.defaultVisible2 = false;
  }, 10);
};

onMounted(() => {
  setTimeout(() => {
    document.documentElement.addEventListener("click", documentClickEvt, false);
  }, 800);

  // 恢复上次登录类型和账号信息
  const lastLoginType = localStorage.getItem("lastLoginType");
  const lastLoginAccount = localStorage.getItem("lastLoginAccount");

  if (lastLoginType !== null) {
    const parsedType = parseInt(lastLoginType);
    if (parsedType === loginType.value) {
      // 值没变，watch 不会触发，直接设置缓存
      if (parsedType === 1 && lastLoginAccount) {
        loginUsername.value = lastLoginAccount;
        loginEmailCache.value = lastLoginAccount;
      } else if (parsedType === 0 && localStorage.getItem("phoneNumber")) {
        loginUsername.value = localStorage.getItem("phoneNumber");
        schemaPopoverData.default = localStorage.getItem("countryCode");
        loginPhoneCache.value = loginUsername.value;
      }
    } else {
      skipLoginTypeWatch = true;
      loginType.value = parsedType;

      if (parsedType === 1) {
        // 邮箱登录
        if (lastLoginAccount) {
          loginUsername.value = lastLoginAccount;
          loginEmailCache.value = lastLoginAccount;
        }
      } else {
        // 手机号登录
        if (localStorage.getItem("phoneNumber")) {
          loginUsername.value = localStorage.getItem("phoneNumber");
          schemaPopoverData.default = localStorage.getItem("countryCode");
          loginPhoneCache.value = loginUsername.value;
        }
      }
    }
  } else {
    // 兼容旧逻辑：如果没有 lastLoginType，则使用原有的手机号恢复逻辑
    if (localStorage.getItem("phoneNumber")) {
      loginUsername.value = localStorage.getItem("phoneNumber");
      schemaPopoverData.default = localStorage.getItem("countryCode");
      loginPhoneCache.value = loginUsername.value;
    }
  }

  // 调用初始化函数
  initialize();
  ipcRenderer.on("data-update-percentage", (event, percentage) => {
    dateUpdatePercentage.value = Number(percentage);
  });
});

onUnmounted(function () {
  document.documentElement.removeEventListener(
    "click",
    documentClickEvt,
    false
  );
  ipcRenderer.removeAllListeners("data-update-percentage");
});

const router = useRouter();
const { proxy } = getCurrentInstance();
const $message = proxy?.$message;
const tabBar = ref(1);
const showLogin = ref(false);
const privacyCheck = ref(true);
const isRotate = ref(false);
// 登录类型：0-手机号，1-邮箱
const loginType = ref(1);
const registerType = ref(1);
const forgetPwdType = ref(1);

// 登录用到的变量
const loginUsername = ref("");
const loginPassword = ref("");
const loginPhoneCache = ref(""); // 缓存手机号输入
const loginEmailCache = ref(""); // 缓存邮箱输入
const loading = ref(false);
// 手机未注册弹窗是否展示
const dialogVisible = ref(false);
const banDialogVisible = ref(false);
let schemaPopoverData = reactive({
  default: "852",
  defaultVisible: false,
  defaultVisible2: false,
});

const openUserService = async () => {
  let groupValue = "";
  if (import.meta.env.VITE_APP_TYPE == "global") {
    groupValue =
      locale.value == "en_US"
        ? "simiworld_user_service_agreement_english"
        : "simiworld_user_service_agreement";
  } else {
    groupValue =
      locale.value == "en_US"
        ? "simitalk_user_service_agreement_english"
        : "simitalk_user_service_agreement";
  }
  const config = await useAsyncData("getConfig", {
    group: groupValue,
  });
  await window.api.openExternal(config.content.data);
};

const openPrivacyPolicy = async () => {
  let groupValue = "";
  if (import.meta.env.VITE_APP_TYPE == "global") {
    groupValue =
      locale.value == "en_US"
        ? "simiworld_user_privacy_policy_english"
        : "simiworld_user_privacy_policy";
  } else {
    groupValue =
      locale.value == "en_US"
        ? "simitalk_user_privacy_policy_english"
        : "simitalk_user_privacy_policy";
  }
  const config = await useAsyncData("getConfig", {
    group: groupValue,
  });
  await window.api.openExternal(config.content.data);
};

// 使用国家排序函数
const sort = computed(() => {
  return countryIntlConfig.getSortFunction(
    countryIntlConfig.getCurrentLanguage()
  );
});

// 手机未注册弹窗展示内容
const popupData = ref({
  popupTitle: getI18nPath("noPhoneTips"),
  popupMessage: getI18nPath("registPhoneTips"),
  confirmText: getI18nPath("goRegister"),
  callback: () => {
    dialogVisible.value = false;
    gotoSignup();
  },
});

// 登录
const onLogin = async () => {
  try {
    if (!online.value) {
      createMessage(getI18nPath("checkNetwork"))
      return;
    }

    if (!privacyCheck.value) {
      createMessage(getI18nPath("checkAgreement"));
      return;
    }

    if (!loginUsername.value) {
      createMessage(loginType.value === 1 ? '请输入邮箱' : getI18nPath("inputPhone"));
      return;
    }

    if (!loginPassword.value) {
      createMessage(getI18nPath("inputPwd"));
      return;
    }

    // 邮箱登录时，先检测账号是否注册
    if (loginType.value === 1) {
      await onCheckAccountExist(loginUsername.value, schemaPopoverData.default);

      // 如果已检查且未注册，阻止登录
      if (hasCheckedAccount.value && !isAccountRegistered.value) {
        return;
      }
    }

    // 防止重复点击
    if (loading.value) {
      return;
    }
    loading.value = true;

    let loginObj;

    if (loginType.value === 1) {
      // 邮箱登录
      const requestSessionId = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      const reData = {
        email: loginUsername.value,
        password: md5(loginPassword.value),
        requestSessionId: requestSessionId,
      };
      loginObj = await useAsyncData("loginByEmail", reData);
    } else {
      // 手机号登录
      const reData = {
        userName: displacementEncrypt(String(loginUsername.value)),
        password: md5(loginPassword.value),
        deviceType: 2,
        countryCode: schemaPopoverData.default,
      };
      loginObj = await useAsyncData("userLoginByChainless", reData);
    }

    if (loginObj.resultCode === "345") {
      dialogVisible.value = true;
      loading.value = false;
    } else if (loginObj.resultCode === "200") {
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.token = loginObj.content.token;
      newGlobal.notificationSound = newGlobal.notificationSound ?? 1;
      newGlobal.refreshToken = loginObj.content.refreshToken;
      newGlobal.userInfo = loginObj.content.data;
      setState(newGlobal, "state");
      setState({}, "selectedfriend");
      await init(loginObj.content.data.id, (visible) => {
        dataUpdataDialogVisible.value = visible;
      });
      localStorage.setItem("phoneNumber", loginUsername.value);
      localStorage.setItem("countryCode", schemaPopoverData.default);
      localStorage.setItem("lastLoginType", String(loginType.value));
      if (loginType.value === 1) {
        localStorage.setItem("lastLoginAccount", loginUsername.value);
      }

      // 登录成功后，如果社区窗口已打开，更新其模式
      try {
        await ipcRenderer.invoke('update-community-window-mode');
      } catch (error) {
        console.error('更新社区窗口模式失败:', error);
      }

      loading.value = false;
    } else if (loginObj.resultNewCode === "ER531") {
      // 账号被封禁，展示提示弹框（固定内容）
      banDialogVisible.value = true;
      loading.value = false;
    } else if (loginObj.resultNewCode === "347") {
      createMessage('密码错误');
      loading.value = false;
    } else if (loginObj.resultNewCode === "ER568") {
      createMessage('错误次数过多，请3分钟后重试！');
      loading.value = false;
    }else {
      const { resultCode, resultDesc } = loginObj;
      $message.error(code2Translate(resultCode, resultDesc));
      loading.value = false;
    }
  } catch (error) {
    loading.value = false;
    console.error("登录过程中发生错误:", error);
    $message.error(getI18nPath("loginFail"));

    ipcRenderer.invoke("check-network");
  }
};

// 注册用到的变量
const signupUsername = ref("");
const signupPassword = ref("");
const resetConfirmPassword = ref("");
const signupCode = ref("");
const signupSendCodeRef = ref(null);
const signupPhoneCache = ref(""); // 缓存注册手机号
const signupEmailCache = ref(""); // 缓存注册邮箱

// 监听登录类型切换，缓存并恢复输入框内容
let skipLoginTypeWatch = false;
watch(loginType, (newVal, oldVal) => {
  if (skipLoginTypeWatch) {
    skipLoginTypeWatch = false;
    return;
  }
  // 保存旧类型的输入内容
  if (oldVal === 0) {
    loginPhoneCache.value = loginUsername.value;
  } else if (oldVal === 1) {
    loginEmailCache.value = loginUsername.value;
  }
  // 恢复新类型的缓存内容
  if (newVal === 0) {
    loginUsername.value = loginPhoneCache.value;
  } else if (newVal === 1) {
    loginUsername.value = loginEmailCache.value;
  }
});

// 监听注册类型切换，缓存并恢复输入框内容
watch(registerType, (newVal, oldVal) => {
  if (oldVal === 0) {
    signupPhoneCache.value = signupUsername.value;
  } else if (oldVal === 1) {
    signupEmailCache.value = signupUsername.value;
  }
  if (newVal === 0) {
    signupUsername.value = signupPhoneCache.value;
  } else if (newVal === 1) {
    signupUsername.value = signupEmailCache.value;
  }
});

// 监听忘记密码类型切换，缓存并恢复输入框内容
let skipForgetPwdWatch = false;
const forgetPhoneCache = ref("");
const forgetEmailCache = ref("");
watch(forgetPwdType, (newVal, oldVal) => {
  if (skipForgetPwdWatch) {
    skipForgetPwdWatch = false;
    return;
  }
  if (oldVal === 0) {
    forgetPhoneCache.value = loginUsername.value;
  } else if (oldVal === 1) {
    forgetEmailCache.value = loginUsername.value;
  }
  if (newVal === 0) {
    loginUsername.value = forgetPhoneCache.value;
  } else if (newVal === 1) {
    loginUsername.value = forgetEmailCache.value;
  }
});

//注册
const onSignup = async () => {
  try {
    if (!online.value) {
      createMessage(getI18nPath("checkNetwork"))
      return;
    }

    // 注册
    if (!privacyCheck.value) {
      // 是否勾选了隐私协议
      createMessage(getI18nPath("checkAgreement"));
      return;
    }

    if (!signupUsername.value) {
      createMessage(registerType.value === 1 ? '请输入邮箱' : getI18nPath("inputPhone"));
      return;
    }

    if (signupCode.value.length !== 6) {
      // 判断验证码是否是6位
      createMessage(getI18nPath("reInputCode"));
      return;
    }

    if (signupPassword.value.length < 6) {
      // 判断密码是否合法
      createMessage(getI18nPath("pwdLong"));
      return;
    }

    loading.value = true;

    let registerObj;

    if (registerType.value === 1) {
      // 邮箱注册
      const reData = {
        email: signupUsername.value,
        userPassWord: md5(signupPassword.value),
        requestSessionId: signupSendCodeRef.value?.getRequestSessionId() || '',
        emailCode: signupCode.value,
      };
      registerObj = await useAsyncData("registerByEmail", reData);
    } else {
      // 手机号注册
      const reData = {
        countryCode: schemaPopoverData.default,
        userAccount: displacementEncrypt(String(signupUsername.value)),
        userPassWord: md5(signupPassword.value),
        smsCode: signupCode.value,
        deviceType: 2,
      };
      registerObj = await useAsyncData("userRegisterByChainless", reData);
    }

    if (registerObj.resultCode === 200 || registerObj.resultCode === '200') {
      loading.value = false;
      $message({
        message: code2Translate(registerObj.resultCode, registerObj.resultDesc),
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
      await init(registerObj.content.data.id, (visible) => {
        dataUpdataDialogVisible.value = visible;
      });
      router.push({ name: "home", replace: true });
    } else {
      loading.value = false;
      const { resultCode, resultDesc } = registerObj;
      $message({
        message: code2Translate(resultCode, resultDesc),
        type: "warning",
      });
    }
  } catch (error) {
    loading.value = false;
    console.error("注册过程中发生错误:", error);
    $message.error(getI18nPath("registFail"));
  }
};
// 去登录
const gotoLogin = () => {
  showPassword.value = false;
  // goRotate();
  
  setTimeout(() => {
    tabBar.value = 1;
  }, 200);
};
// 注册新账号
const gotoSignup = () => {
  showPassword.value = false;
  signupCode.value = "";
  // goRotate();
  setTimeout(() => {
    tabBar.value = 2;
  }, 200);
};
// 忘记密码
const gotoForgot = async () => {
   signupCode.value = "";
  // 如果输入框为空，提示输入
  if (!loginUsername.value) {
    createMessage(loginType.value === 1 ? '请输入邮箱' : getI18nPath("inputPhone"));
    return;
  }

  // 校验账号是否注册（手机号/邮箱）
  await onCheckAccountExist(loginUsername.value, schemaPopoverData.default);

  // 如果已检查且未注册，提示并阻止进入
  if (hasCheckedAccount.value && !isAccountRegistered.value) {
    return
  }

  // goRotate();
  // 同步登录页面的类型到忘记密码页面
  skipForgetPwdWatch = true;
  forgetPwdType.value = loginType.value;
  setTimeout(() => {
    tabBar.value = 3;
  }, 200);
};

const gotoResetPassword = () => { //跳转到重置密码窗口
  signupPassword.value = "";
  resetConfirmPassword.value = "";
  setTimeout(() => {
    tabBar.value = 4;
  }, 200);
};
const gotoCodeLogin = async () => { //跳转到验证码登陆窗口
  signupCode.value = "";
  // 如果手机号为空，提示输入手机号
  if (!loginUsername.value) {
    createMessage(getI18nPath("inputPhone"));
    return;
  }
  
  // 校验手机号是否注册
  await onCheckAccountExist(loginUsername.value, schemaPopoverData.default);
  
  // 如果已检查且未注册，提示并阻止进入
  if (hasCheckedAccount.value && !isAccountRegistered.value) {
    // $message.error(getI18nPath("noPhoneTips"))
    return
  }
  
  setTimeout(() => {
    tabBar.value = 5;
  }, 200);
};
// 新增：从验证码登录返回密码登录
const goToLogin = () => {
  gotoLogin();
};
const goRotate = () => {
  isRotate.value = true;
  schemaPopoverData.default = "852";
  setTimeout(() => {
    isRotate.value = false;
  }, 300);
};

const updateNotificationRef = ref(null);
// 修改 checkUpdates 方法，添加回调函数参数
// 在 checkUpdates 方法中添加一个变量来跟踪是否需要等待更新
const needUpdate = ref(false);

// 修改 checkUpdates 方法
const checkUpdates = (callback) => {
  useAsyncData("upgradeVersion", {
    type: "pc",
    appVersion: version.value,
    language:
      locale.value == "en_US" ? "en" : locale.value == "zh_CN" ? "zh" : locale.value == "ru" ? "ru" : "tw",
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
        // ElMessage.error(res.resultMsg || getI18nPath("checkUpdateFail"));
        createMessage("error",res.resultMsg || getI18nPath("checkUpdateFail"))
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
  const global = await getState(); // 获取全局状态
  if (global && global.userInfo) {
    console.log("稍后更新，继续进入应用");
    await init(global.userInfo.id, (visible) => {
      dataUpdataDialogVisible.value = visible;
    });
  } else {
    console.log("未登录状态，显示登录界面");
    showLogin.value = true;
  }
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
        await init(global.userInfo.id, (visible) => {
          dataUpdataDialogVisible.value = visible;
        });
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
      await checkToken();
    }
  });
};

const validateInput = () => {
  // 登录页面根据类型过滤
  if (loginType.value === 0) {
    // 手机号只允许数字
    loginUsername.value = loginUsername.value.replace(/[^0-9]/g, "");
  }
  // 邮箱不过滤
};
const resgisInput = () => {
  // 注册页面根据类型过滤
  if (registerType.value === 0) {
    // 手机号只允许数字
    signupUsername.value = signupUsername.value.replace(/[^0-9]/g, "");
  }
  // 邮箱不过滤，允许英文、数字、@、.等字符
};
onMounted(() => {});
// 查看日志
const viewClick = () => {
  ipcRenderer.send("open-log-folder");
};

// 打开社区窗口（游客模式）
const openCommunity = async () => {
  try {
    const result = await ipcRenderer.invoke('open-community-window');
    if (!result.success) {
      createMessage('error', result.error || getI18nPath('communityOpenError'));
    }
  } catch (error) {
    console.error('打开社区失败:', error);
    createMessage('error', getI18nPath('communityOpenError'));
  }
};

const version = ref("1.0.0");
const versionName = ref("");
const getVersion = async () => {
  version.value = await getState("appVersion");
  versionName.value = VERSION_BETA ? VERSION_BETA : version.value;
};
const showPassword = ref(false);

// 添加一个切换密码显示状态的方法
const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value;
};
// 重置密码页：分别控制两个输入框的明文/密文显示
const showResetPassword = ref(false);
const showResetConfirmPassword = ref(false);

const toggleResetPasswordVisibility = () => {
  showResetPassword.value = !showResetPassword.value;
};

const toggleResetConfirmPasswordVisibility = () => {
  showResetConfirmPassword.value = !showResetConfirmPassword.value;
};


// 获取版本号
getVersion();

// 添加国际化logo
import globalLogo from "@/assets/images/globalLogo.png";
import defaultLogo from "@/assets/images/logo.png";
const appType = import.meta.env.VITE_APP_TYPE;
const logo = appType === "global" ? globalLogo : defaultLogo;

const dataUpdataDialogVisible = ref(false);
const dateUpdatePercentage = ref(1);

// 忘记密码页验证码（从子组件读取）
const sendCodeRef = ref(null)
// 通过”下一步”校验成功后缓存验证码，供重置密码使用
const verifiedCode = ref("")
// 缓存邮箱验证的 requestSessionId
const verifiedSessionId = ref("")

// 账号是否已注册标记（用于控制忘记密码按钮）
const isAccountRegistered = ref(false)
// 是否已进行过账号注册校验
const hasCheckedAccount = ref(false)

// 短信验证码登录用的ref
const sendLoginCodeRef = ref(null)

// 短信验证码登录
const onCodeLogin = async () => {
  try {
    if (!online.value) {
      createMessage(getI18nPath("checkNetwork"));
      return;
    }
    if (!privacyCheck.value) {
      createMessage(getI18nPath("checkAgreement"));
      return;
    }
    if (!loginUsername.value) {
      createMessage(getI18nPath("inputPhone"));
      return;
    }

    const code = signupCode.value || ""
    if (!code || code.length !== 6) {
      createMessage(getI18nPath("reInputCode"));
      return;
    }

    if (loading.value) return;
    loading.value = true;

    const reData = {
      userName: displacementEncrypt(String(loginUsername.value)),
      smsCode: code,
      deviceType: 2,
      countryCode: schemaPopoverData.default,
    };

    let loginObj = await useAsyncData("userLoginByChainless", reData);

    if (loginObj.resultCode === "345") {
      dialogVisible.value = true;
      loading.value = false;
    } else if (loginObj.resultCode === "200") {
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.token = loginObj.content.token;
      newGlobal.notificationSound = newGlobal.notificationSound ?? 1;
      newGlobal.refreshToken = loginObj.content.refreshToken;
      newGlobal.userInfo = loginObj.content.data;
      setState(newGlobal, "state");
      setState({}, "selectedfriend");
      await init(loginObj.content.data.id, (visible) => {
        dataUpdataDialogVisible.value = visible;
      });
      localStorage.setItem("phoneNumber", loginUsername.value);
      localStorage.setItem("countryCode", schemaPopoverData.default);
      loading.value = false;
    } else {
      const { resultCode, resultDesc } = loginObj;
      $message.error(code2Translate(resultCode, resultDesc));
      loading.value = false;
    }
  } catch (error) {
    loading.value = false;
    console.error("验证码登录过程中发生错误:", error);
    $message.error(getI18nPath("loginFail"));
    ipcRenderer.invoke("check-network");
  }
};

const onForgotNext = async () => {
  try {
    if (!online.value) {
      createMessage(getI18nPath("checkNetwork"));
      return;
    }
    if (!loginUsername.value) {
      createMessage(getI18nPath("inputPhone"));
      return;
    }

    const code = signupCode.value || ""
    if (!code || code.length !== 6) {
      createMessage(getI18nPath("reInputCode"));
      return;
    }

    // 邮箱类型暂不调用验证码校验接口，直接进入重置密码
    if (forgetPwdType.value === 1) {
      verifiedCode.value = code
      verifiedSessionId.value = sendCodeRef.value?.getRequestSessionId() || ''
      gotoResetPassword()
      return
    }

    const reData = {
      countryCode: schemaPopoverData.default,
      userName: displacementEncrypt(String(loginUsername.value)),
      smsCode: code,
    };

    const res = await useAsyncData("checkVerificationCode", reData)
    if (res?.resultCode === 200 || res?.resultCode === "200") {
      verifiedCode.value = code
      gotoResetPassword()
    } else {
      const { resultCode, resultDesc } = res || {}
      // $message.error(code2Translate?.(resultCode, resultDesc) || getI18nPath('verifyFail'))
      createMessage(getI18nPath('verifyFail'))
    }
  } catch (e) {
    console.error("校验验证码失败:", e)
  }
}

const onResetDone = async () => {
  try {
    if (!online.value) {
      createMessage(getI18nPath("checkNetwork"));
      return;
    }
    if (!loginUsername.value) {
      createMessage(getI18nPath("inputPhone"));
      return;
    }
    if (!signupPassword.value || signupPassword.value.length < 6) {
      createMessage(getI18nPath("pwdLong"))
      return;
    }
    if (signupPassword.value !== resetConfirmPassword.value) {
      createMessage(getI18nPath('pwdNotMatch'))
      return;
    }

    const code = verifiedCode.value
    if (!code || code.length !== 6) {
      createMessage(getI18nPath("reInputCode"))
      return;
    }

    let res;
    if (forgetPwdType.value === 1) {
      // 通过邮箱重置密码
      const requestSessionId = verifiedSessionId.value;
      if (!requestSessionId) {
        createMessage('请先获取验证码');
        return;
      }
      const reData = {
        email: loginUsername.value,
        userPassWord: md5(signupPassword.value),
        code: code,
        requestSessionId: requestSessionId,
        type: 'changePassword'
      };
      res = await useAsyncData("resetPasswordByEmail", reData)
    } else {
      // 通过手机号重置密码
      const reData = {
        countryCode: schemaPopoverData.default,
        userAccount: displacementEncrypt(String(loginUsername.value)),
        userPassWord: md5(signupPassword.value),
        smsCode: code,
      };
      res = await useAsyncData("userResetPassword", reData)
    }

    if (res?.resultCode === 200 || res?.resultCode === "200") {
      // $message({ type: 'success', message: getI18nPath('resetSuccess') })
      createMessage(getI18nPath('resetSuccess'))
      // 可选：跳转到登录
      setTimeout(() => {
        tabBar.value = 1
      }, 500)
    } else {
      const { resultCode, resultDesc } = res || {}
      // $message.error(code2Translate?.(resultCode, resultDesc) || getI18nPath('resetFail'))
      createMessage(getI18nPath('resetFail'))
    }
  } catch (e) {
    console.error("重置密码失败:", e)
    $message.error(getI18nPath('resetFail'))
  }
}


// 失去焦点检测账号是否存在
const onCheckAccountExist = async (phone, countryCode) => {
  try {
    let params;
    if (loginType.value === 1) {
      // 邮箱：明文传递，附加 verifyType: 2
      if (!phone) {
        isAccountRegistered.value = false
        hasCheckedAccount.value = false
        return
      }
      params = { userName: phone, countryCode, verifyType: 2 }
    } else {
      // 手机号：加密传递
      const userName = displacementEncrypt(String(phone))
      if (!userName) {
        isAccountRegistered.value = false
        hasCheckedAccount.value = false
        return
      }
      params = { userName, countryCode }
    }
    const res = await useAsyncData('checkAccountExist', params)
    const rc = res?.resultCode
    
    if (rc === 346 || rc === "346") {
      // 账号已注册
      isAccountRegistered.value = true
      hasCheckedAccount.value = true
    } else if (rc === 345 || rc === "345") {
      // 账号未注册
      isAccountRegistered.value = false
      hasCheckedAccount.value = true
      // 根据登录类型显示不同的提示
      const message = loginType.value === 1 ? '邮箱未注册' : getI18nPath('noPhoneTips')
      createMessage(message)
    } else if (rc === "ER531") {
      // 账号被封禁
      isAccountRegistered.value = false
      hasCheckedAccount.value = true
      // ElMessage.error(getI18nPath('banedUser'))
      createMessage(getI18nPath('banedUser'))
    } else {
      // 其他情况
      isAccountRegistered.value = false
      hasCheckedAccount.value = true
    }
    
    console.log('checkAccountExist:', res)
  } catch (e) {
    isAccountRegistered.value = false
    hasCheckedAccount.value = false
    console.error('checkAccountExist error:', e)
  }
}
const tallMe  = () => {
    window.open('https://simitalk.top', '_blank')
}
</script>

<template>
  <div>
    <div class="start" :class="{ 'show-login': showLogin }">
      <div class="start-content">
        <img :src="logo" alt="" class="logo" />
        <p class="app-slogan">{{ getI18nPath("slogan") }}</p>
      </div>
      <div class="login-area" :class="{ rotate: isRotate }">
        <div class="box" v-if="tabBar === 1">
          <vue3-country-intl
            v-if="loginType === 0"
            schema="popover"
            popover-class="popover-class1111"
            v-model="schemaPopoverData.default"
            v-model:visible="schemaPopoverData.defaultVisible2"
            @update:modelValue="handleCountrySelect"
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
          <div class="login-title-container">
            <p class="box-title">{{ getI18nPath("loginNumber") }}</p>
            <span class="guest-mode-btn" @click="openCommunity">
              {{ getI18nPath("guestMode") }}
            </span>
          </div>
          <div class="login-type">
            <span :class="{ active: loginType === 1 }" @click="loginType = 1">邮箱登录</span>
            <span :class="{ active: loginType === 0 }" @click="loginType = 0">手机号登录</span>
          </div>
          <input
            type="text"
            :placeholder="loginType === 0 ? getI18nPath('account') : '请输入邮箱'"
            v-model="loginUsername"
            class="accountNumber"
            :style="loginType === 1 ? 'padding-left: 20px !important;' : ''"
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
          <div class="login-options">
            <!-- <div class="code-login" @click="gotoCodeLogin">
             {{ getI18nPath('codeLogin') }}
            </div> -->
            <div class="forget-password" @click="gotoForgot"
            >
              {{ getI18nPath('forgetPwd') }}
            </div>
          </div>
          <el-button @click="onLogin" :loading="loading">{{
            getI18nPath("login")
          }}</el-button>
          <div class="options">
            <span @click="gotoForgot">
              <!-- 忘记密码 -->
            </span>
            <!-- |  -->
            <span @click="gotoSignup">{{
              getI18nPath("registNewAccount")
            }}</span>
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
              >{{ getI18nPath("iRead")
              }}<span class="user-service" @click="openUserService">{{
                getI18nPath("userService")
              }}</span>
              <span class="privacy-policy" @click="openPrivacyPolicy">{{
                getI18nPath("privacy")
              }}</span
              >
              {{ getI18nPath("iKnow") }}</span
            >
          </p>
        </div>
        <div class="box" v-else-if="tabBar === 2">
          <vue3-country-intl
            v-if="registerType === 0"
            schema="popover"
            popover-class="popover-class1111"
            v-model="schemaPopoverData.default"
            v-model:visible="schemaPopoverData.defaultVisible2"
            @update:modelValue="handleCountrySelect"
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
          <p class="box-title">{{ getI18nPath("registAccount") }}</p>
          <div class="login-type">
            <span :class="{ active: registerType === 1 }" @click="registerType = 1">邮箱注册</span>
            <span :class="{ active: registerType === 0 }" @click="registerType = 0">手机号注册</span>
          </div>
          <input
            type="text"
            @input="resgisInput"
            :placeholder="registerType === 0 ? getI18nPath('inputPhone') : '请输入邮箱'"
            v-model="signupUsername"
            class="accountNumber"
            :style="registerType === 1 ? 'padding-left: 20px !important;' : ''"
            @keyup.enter="onSignup"
          />
          <div class="input-box">
            <input
              type="text"
              max="6"
              :placeholder="getI18nPath('inputCode')"
              v-model="signupCode"
              @keyup.enter="onSignup"
            />
            <send-code
              ref="signupSendCodeRef"
              class="sendCode"
              :phone="signupUsername"
              :type="1"
              :countryCode="schemaPopoverData.default"
              :isSignup="true"
              :accountType="registerType"
            ></send-code>
          </div>
          <div class="password-container">
            <input
              :type="showPassword ? 'text' : 'password'"
              :placeholder="getI18nPath('inputPwd')"
              v-model="signupPassword"
              style="padding-right: 35px"
              @keyup.enter="onSignup"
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
          <el-button @click="onSignup" :loading="loading">{{
            getI18nPath("regist")
          }}</el-button>
          <p class="tologin" @click="gotoLogin">
            {{ getI18nPath("registed") }}
          </p>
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
              >{{ getI18nPath("iRead")
              }}<span class="user-service" @click="openUserService">{{
                getI18nPath("userService")
              }}</span>
              <span class="privacy-policy" @click="openPrivacyPolicy">{{
                getI18nPath("privacy")
              }}</span
              >
              {{ getI18nPath("iKnow") }}</span
            >
          </p>
        </div>
        <div class="box" v-else-if="tabBar === 3"> <!--忘记密码窗口-->
          <p class="box-title">{{ getI18nPath("forgetPwd") }}</p>
          <div class="login-type">
            <span :class="{ active: forgetPwdType === 1 }" @click="forgetPwdType = 1">邮箱</span>
            <span :class="{ active: forgetPwdType === 0 }" @click="forgetPwdType = 0">手机号</span>
          </div>
          <vue3-country-intl
            v-if="forgetPwdType === 0"
            schema="popover"
            popover-class="popover-class1111"
            v-model="schemaPopoverData.default"
            v-model:visible="schemaPopoverData.defaultVisible2"
            @update:modelValue="handleCountrySelect"
            :use-chinese="countryIntlConfigData.useChinese"
            :sort="sort"
            :searchInputPlaceholder="countryIntlConfigData.searchPlaceholder"
          >
            <div>
              <button
                type="button"
                @click.stop.prevent="() => {}"
                class="btn-popover"
                :disabled="true"
                style="cursor: not-allowed;"
              >
                +{{ schemaPopoverData.default }}
                <el-icon v-if="schemaPopoverData.defaultVisible2"
                  ><ArrowUp
                /></el-icon>
                <el-icon v-else><ArrowDown /></el-icon>
              </button>
            </div>
          </vue3-country-intl>
          <input
            type="text"
            :placeholder="forgetPwdType === 0 ? getI18nPath('account') : '请输入邮箱'"
            v-model="loginUsername"
            class="accountNumber"
            :readonly="forgetPwdType === 0"
            @input="validateInput"
            @keyup.enter="onLogin"
            @click="forgetPwdType === 0 ? createMessage(getI18nPath('noFixPhone')) : null"
            :style="forgetPwdType === 0 ? 'cursor: pointer;' : 'padding-left: 20px !important;'"
          />
          <div class="input-box">
            <input
              type="text"
              max="6"
              :placeholder="getI18nPath('inputCode')"
              v-model="signupCode"
              @keyup.enter="onSignup"
            />
            <sendCode
              ref="sendCodeRef"
              :phone="loginUsername"
              :type="1"
              :countryCode="schemaPopoverData.default"
              :accountType="forgetPwdType"
              emailCodeType="changePassword"
            />
          </div>
          <div class="login-options">
            <!-- <div class="code-login" @click="gotoCodeLogin">
             {{ getI18nPath('codeLogin') }}
            </div> -->
            <div
              class="forget-password"
             
              @click="goToLogin"
            >
             {{getI18nPath('loginPwd')}}
            </div>
          </div>
          <div class="next-btn" @click="onForgotNext">
            <span>{{ getI18nPath('nextBtn') }}</span>
          </div>
          <div class="options">
            <span @click="gotoForgot">
              <!-- 忘记密码 -->
            </span>
            <!-- |  -->
            <span @click="gotoSignup">{{
              getI18nPath("registNewAccount")
            }}</span>
          </div> 
          <div class="code-tips">
            <img src="@/assets/images/code-tips.png" class="code-tips-icon">
            <span>    
              {{ getI18nPath('forgetPwdTips1') }}
              <br/>
              {{ getI18nPath('forgetPwdTips2') }}
              <br/>
              {{ getI18nPath('forgetPwdTips3') }}
              <br/>
              {{ getI18nPath('forgetPwdTips4') }}
            </span>
          </div>
          
        </div>
        <div class="box" v-else-if="tabBar === 4">  <!--重置密码窗口-->
          <div class="reset-psw">
            <p class="box-title">{{ getI18nPath('resetPwd') }}</p>
          </div>
          <div class="password-container">
            <input
              :type="showResetPassword ? 'text' : 'password'"
              :placeholder="getI18nPath('newPwdTips')"
              v-model="signupPassword"
              style="padding-right: 35px"
            />
            <div class="password-toggle" @click="toggleResetPasswordVisibility">
              <el-icon v-if="showResetPassword"><View /></el-icon>
              <el-icon v-else><Hide /></el-icon>
          </div>
          </div>
          <div class="password-container">
            <input
              :type="showResetConfirmPassword ? 'text' : 'password'"
              :placeholder="getI18nPath('confirmPwdTips')"
              v-model="resetConfirmPassword"
              style="padding-right: 35px"
            />
            <div class="password-toggle" @click="toggleResetConfirmPasswordVisibility">
              <el-icon v-if="showResetConfirmPassword"><View /></el-icon>
              <el-icon v-else><Hide /></el-icon>
            </div>
          </div>
          <div class="back" @click="gotoForgot">
            <span >{{getI18nPath('back')}}</span>
          </div> 
          <div class="reset-done" @click="onResetDone">
            <span>{{ getI18nPath('resetDone') }}</span>
          </div>
        </div>
        <!-- <div class="box" v-else-if="tabBar === 5">  
          <div class="code-login-title">
            <p class="box-title">{{ getI18nPath('codeLogin') }}</p>
          </div>
          <vue3-country-intl
            schema="popover"
            popover-class="popover-class1111"
            v-model="schemaPopoverData.default"
            v-model:visible="schemaPopoverData.defaultVisible2"
            @update:modelValue="handleCountrySelect"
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
          <input
            type="text"
            :placeholder="getI18nPath('account')"
            v-model="loginUsername"
            class="accountNumber"
            @input="validateInput"
            @keyup.enter="onLogin"
          />
          <div class="input-box">
            <input
              type="text"
              max="6"
              :placeholder="getI18nPath('inputCode')"
              v-model="signupCode"
              @keyup.enter="onSignup"
            />
            <sendCode 
              ref="sendLoginCodeRef"
              :phone="loginUsername" 
              :type="1" 
              :countryCode="schemaPopoverData.default"
            />
          </div>
          <div class="goToLogin" @click="goToLogin">{{getI18nPath('loginPwd')}}</div>
          <div class="code-login-btn" @click="onCodeLogin">
            <span>{{ getI18nPath('login') }}</span>
          </div>  
          <div class="options">
            <span @click="gotoForgot">
            
            </span>
            <!-- |  -->
            <!-- <span @click="gotoSignup">{{
              getI18nPath("registNewAccount")
            }}</span>
          </div>   
                    <div class="code-tips">
            <img src="@/assets/images/code-tips.png" class="code-tips-icon">
            <span>    
              {{ getI18nPath('forgetPwdTips1') }}
              <br/>
              {{ getI18nPath('forgetPwdTips2') }}
              <br/>
              {{ getI18nPath('forgetPwdTips3') }}
              <br/>
              {{ getI18nPath('forgetPwdTips4') }}
            </span>
          </div>
          <p class="privacy-check">
           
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
              >{{ getI18nPath("iRead")
              }}<span class="user-service" @click="openUserService">{{
                getI18nPath("userService")
              }}</span>
              <span class="privacy-policy" @click="openPrivacyPolicy">{{
                getI18nPath("privacy")
              }}</span
              >
                {{ getI18nPath("iKnow") }}</span
            >
          </p>     
        </div>  -->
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
            <el-button @click="dialogVisible = false">{{
              getI18nPath("cancel")
            }}</el-button>
            <el-button type="primary" @click="popupData.callback">
              {{ popupData.confirmText }}
            </el-button>
          </div>
        </template>
      </el-dialog>

      <div class="footer">
        <div class="dataLoading" v-if="!showLogin">
          {{ getI18nPath("loading")
          }}<span class="loading-dots"
            ><span>·</span><span>·</span><span>·</span></span
          >
        </div>
        <p class="version">{{ getI18nPath("simi") }} {{ versionName }}</p>
        <p class="viewLog" @click="viewClick()">{{ getI18nPath("seeLog") }}</p>
      </div>
    </div>
    <UpdateNotification
      ref="updateNotificationRef"
      @update-later="handleUpdateLater"
    />
    <!-- 数据迁移中 -->
    <el-dialog
      v-model="dataUpdataDialogVisible"
      title=""
      width="500"
      align-center
      :show-close="false"
      :close-on-click-modal="false"
      :close-on-press-escape="false"
      class="data-update-dialog"
    >
      <div class="data-updating">
        <div class="update-icon">
          <img src="@/assets/images/qgicon.png" alt="">
        </div>
        <div class="progress-container">
          <el-progress
            :stroke-width="8"
            :percentage="dateUpdatePercentage"
            :show-text="false"
            class="update-progress"
          />
          <div class="progress-text">{{ dateUpdatePercentage }}%</div>
        </div>
        <p class="update-title">{{ getI18nPath("dataUpdating") }}</p>
        <p class="update-subtitle">{{ getI18nPath("doNotClose") }}</p>
      </div>
    </el-dialog>

    <!-- 账号封禁提示弹窗 -->
    <el-dialog
      v-model="banDialogVisible"
      width="450px"
      :show-close="false"
      class="ban-dialog"
      center
      style="border-radius: 10px;"
    >
      <div class="fj-card">
        <div class="ban-icon">
         <img src="@/assets/images/waringIcon.png" alt="">
        </div>
        <h3 class="fj-title">{{ getI18nPath('banedTitle') }}</h3>
        <p class="fj-message">
          {{ getI18nPath('banedMsgPart1') }}
          <span class="fj-highlight">{{ getI18nPath('banedMsgPart2') }}</span>
          {{ getI18nPath('banedMsgPart3') }}
          <span @click="tallMe()">{{ getI18nPath('banedMsgPart4') }}</span>
        </p>
        <div class="fj-actions">
          <el-button type="primary" class="fj-confirm" @click="banDialogVisible = false">{{ getI18nPath('banedMsgPart5')}}</el-button>
        </div>
      </div>
    </el-dialog>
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
  // 拖拽
  &::after{
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100px;
    background-color: transparent;
    -webkit-app-region: drag;
    pointer-events: auto;
    z-index: 1;
  }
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
    height: 74px !important;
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
  
  .drag-region {
    -webkit-app-region: drag;
    app-region: drag;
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
    -webkit-app-region: no-drag;
    app-region: no-drag;
    .box {
      display: flex;
      flex-direction: column;
      align-items: center;
      position: relative;
      .login-title-container {
        position: relative;
        width: 100%;
        // margin-bottom: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .box-title {
        font-weight: 500;
        font-size: calc(var(--global-font-size) * 1.125);
        color: #1a1a1a;
        margin-bottom: 15px;
      }
      .guest-mode-btn {
        position: absolute;
        right: 0;
        top: 15%;
        transform: translateY(-50%);
        font-family: PingFang SC;
        font-weight: 400;
        font-size: calc(var(--global-font-size) * 0.875);
        color: #3D8AF5;
        cursor: pointer;
        user-select: none;
        transition: color 0.3s;
      }
      .guest-mode-btn:hover {
        color: #2d6fd1;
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
          width: 45%;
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
      /* Ban dialog styles */
      .ban-dialog .ban-content {
        display: flex;
        align-items: center;
        padding: 24px 12px;
      }
      .ban-dialog .ban-icon {
        width: 96px;
        display:flex;
        align-items:center;
        justify-content:center;
      }
      .ban-dialog .ban-body {
        flex: 1;
        padding-left: 12px;
      }
      .ban-dialog .ban-title {
        margin: 0 0 8px 0;
        font-size: 18px;
        font-weight: 600;
        color: #1a1a1a;
      }
      .ban-dialog .ban-message {
        color: #606266;
        line-height: 1.6;
        margin-bottom: 16px;
      }
      .ban-dialog .ban-actions {
        text-align: left;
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
  // margin-bottom: 25px;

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
/* 仅占位符右对齐，输入文字保持左对齐 */
.code-container input::placeholder {
  text-align: right;
}
.login-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-bottom: 20px;
  font-family: PingFang SC;
font-weight: 400;
font-size: 16px;
color: #3D8AF5;
}
.goToLogin{
  font-family: PingFang SC;
font-weight: 400;
font-size: 16px;
color: #3D8AF5;
margin-bottom: 20px;
text-align: left;
width: 100%;
}
.next-btn{
  background: #3D8AF5;
  border-radius: 23px;
  width: 288px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin-bottom: 25px;

  font-family: PingFang SC;
  font-weight: 500;
  font-size: calc(var(--global-font-size) * 1.125);
  color: #FFFFFF;
}
.community-btn{
  background: #FFFFFF;
  border: 1px solid #3D8AF5;
  border-radius: 23px;
  width: 288px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin-bottom: 25px;

  font-family: PingFang SC;
  font-weight: 500;
  font-size: calc(var(--global-font-size) * 1.125);
  color: #3D8AF5;
}
.community-btn:hover{
  background: #F0F7FF;
}
 .code-tips{
   margin-top: -40px;
   border-radius: 12px;
   border: 1px dashed #3D8AF5;
   padding: 13px;
   display: flex;
   justify-content: center;
 
   font-family: PingFang SC;
   font-weight: 500;
   font-size: 11px;
   color: #585E6D;
   line-height: 17px;
 }
 .code-login-btn{
  background: #3D8AF5;
  border-radius: 23px;
  width: 288px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;

  font-family: PingFang SC;
  font-weight: 500;
  font-size: calc(var(--global-font-size) * 1.125);
  color: #FFFFFF;
  margin-bottom: 25px;

 }
 .reset-done{
  background: #3D8AF5;
  border-radius: 23px;
  width: 288px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;

  font-family: PingFang SC;
  font-weight: 500;
  font-size: calc(var(--global-font-size) * 1.125);
  color: #FFFFFF; }
.code-tips-icon{
  width: 16px;
  height: 16px;
  margin-right: 5px;
}
.forget-password  {
  cursor: pointer;
}
.code-login{
  cursor: pointer;
}

.data-update-dialog {
  border-radius: 12px;
  .el-dialog__body {
    padding: 30px;
  }
}

.data-updating {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 20px 0;

  .update-icon {
    display: flex;
    justify-content: center;
    margin-bottom: 20px;

    .data-animation {
      width: 150px;
      height: 150px;
      border: none;
    }
  }

  .update-title {
    font-size: 18px;
    font-weight: 500;
    color: #333;
    margin-bottom: 10px;
    margin-top: 20px;
  }

  .update-subtitle {
    font-size: 14px;
    color: #666;
    margin-bottom: 30px;
  }

  .progress-container {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;

    .update-progress {
      width: 100%;

      :deep(.el-progress-bar__outer) {
        background-color: #e9e9e9;
        border-radius: 8px;
      }

      :deep(.el-progress-bar__inner) {
        background-color: #3d8af5;
        border-radius: 8px;
      }
    }

    .progress-text {
      margin-top: 20px;
      font-size: 14px;
      color: #657787;
      font-weight: 500;
      text-align: center;
      font-weight: 500;
    }
  }
}
/* 仅作用于验证码登陆里的区号下拉 */
.popover-class1111 {
  // position: absolute !important;
  
  // top: 200px !important;         /* 调整到输入框正下方，按需微调数值 */
  transform: none !important;   /* 取消默认位移 */
  width: 288px !important;  
  // right: 220px!important;    /* 如需与输入框等宽可保留，按需修改 */
  z-index: 9999;                /* 覆盖层级问题 */
}

.back{
  font-family: PingFang SC;
font-weight: 400;
font-size: 16px;
color: #3D8AF5;
margin-bottom: 20px;
cursor: pointer;
}
.fj-card{
  display: flex;
  flex-direction: column;
  align-items: center;
}

.fj-title{
  color: #000;
  font-size: 18px;
  font-weight: 600;
  margin: 20px 0 20px;
}
.fj-message{
  color: #000;
  font-weight: 400;
  margin-bottom: 20px;
  text-align: center;
  line-height: 1.6;
}
.fj-message span:first-child{
  color:#FA5151;
  cursor: pointer;
}
.fj-message span:last-child{
  color:#3D8AF5;
  cursor: pointer;
}

.login-type{
  display: flex;
  width: 85%;
  justify-content: space-between;
  margin-bottom: 15px;
  font-size: 15px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
}
.login-type span {
  cursor: pointer;
  transition: color 0.3s;
  color: #191919;
}
.login-type span.active {
  color: #3D8AF5 !important;
}
</style>
