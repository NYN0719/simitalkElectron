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
import axios from "axios";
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
import { useOnline } from "@vueuse/core";
const online = useOnline();
const chatStore = useChatStore();
import { ElMessage } from "element-plus";
import UpdateNotification from "@/components/UpdateNotification.vue";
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
const dialogVisible1 = ref(false);
let schemaPopoverData = reactive({
  default: "86",
  defaultVisible: false,
  defaultVisible2: false,
});

const openUserService = async () => {
  await window.api.openExternal(
    "https://cnv0rhttwcqq.objectstorage.ap-singapore-1.oci.customer-oci.com/n/cnv0rhttwcqq/b/bucket-im/o/im-system%2Fsimitalk_user_service_agreement.html"
  );
};

const openPrivacyPolicy = async () => {
  await window.api.openExternal(
    "https://cnv0rhttwcqq.objectstorage.ap-singapore-1.oci.customer-oci.com/n/cnv0rhttwcqq/b/bucket-im/o/im-system%2Fsimitalk_user_privacy_policy.html"
  );
};
const sort = (a, b) => {
  const topCountries = ["cn", "hk", "tw"];
  const aIndex = topCountries.indexOf(a.iso2);
  const bIndex = topCountries.indexOf(b.iso2);
  // 优先处理前三名
  if (aIndex !== -1 && bIndex !== -1) {
    return aIndex - bIndex; // 前三名按顺序排列
  } else if (aIndex !== -1) {
    return -1; // a 在前三名，b 不在
  } else if (bIndex !== -1) {
    return 1; // b 在前三名，a 不在
  } else {
    // return a.name.localeCompare(b.name); // 其余国家按名称排序
  }
};
// 手机未注册弹窗展示内容
const popupData = ref({
  popupTitle: "手机号未注册",
  popupMessage: "我们没有查询到您的手机号请您根据 提示进行注册",
  confirmText: "去注册",
  callback: () => {
    dialogVisible.value = false;
    gotoSignup();
  },
});
// 登录
const onLogin = async () => {
  try {
    if (!online.value) {
      $message.error("请检查您的网络");
      return;
    }

    if (!privacyCheck.value) {
      $message.error("请勾选隐私协议和用户协议");
      return;
    }

    if (!loginUsername.value) {
      $message.error("请输入手机号！");
      return;
    }

    if (!loginPassword.value) {
      $message.error("请输入密码");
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
    } else {
      $message.error(loginObj.resultDesc);
      loading.value = false;
    }
  } catch (error) {
    loading.value = false;
    console.error("登录过程中发生错误:", error);
    $message.error("登录失败，请稍后重试！");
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
      $message.error("请检查您的网络");
      return;
    }

    // 注册
    if (!privacyCheck.value) {
      // 是否勾选了隐私协议
      $message.error("请勾选隐私协议和用户协议");
      return;
    }

    if (!signupUsername.value) {
      // 判断手机号是否合法
      $message.error("请输入手机号！");
      return;
    }

    if (signupCode.value.length !== 6) {
      // 判断验证码是否是6位
      $message.error("验证码不正确，请重新输入！");
      return;
    }

    if (signupPassword.value.length < 6) {
      // 判断密码是否合法
      $message.error("至少6位密码，请重新输入！");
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
        message: registerObj.resultDesc,
        type: "success",
      });

      // 注册成功，存储 token 及用户信息
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.token = registerObj.content.token;
      newGlobal.refreshToken = registerObj.content.refreshToken;
      newGlobal.userInfo = registerObj.content.data;
      setState(newGlobal, "state");
      await init(registerObj.content.data.id);
      router.push({ name: "home", replace: true });
    } else {
      loading.value = false;
      $message({
        message: registerObj.resultDesc,
        type: "warning",
      });
    }
  } catch (error) {
    loading.value = false; // 确保在发生错误时停止加载状态
    console.error("注册过程中发生错误:", error); // 打印错误信息
    $message.error("注册失败，请稍后重试！"); // 提示用户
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

const apiIpList = [
  "https://imapi2.simitalk.com",
  "https://imapi1.simitalk.com",
  "https://imapi3.simitalk.com",
  "https://imapi4.simitalk.com",
  "https://imapi.simitalk.com",
  "https://imapiga.clchatzts.top",
  "https://imapiga1.clchatzts.top",
  "https://imapiga2.clchatzts.top",
  "https://imapiga3.clchatzts.top",
  "https://imapiga4.clchatzts.top",
  "https://imapiga5.clchatzts.top",
];
let apiApIndex = 0;
const socketIplist = [
  "https://imsk.simitalk.com",
  "https://imsk1.simitalk.com",
  "https://imsk2.simitalk.com",
  "https://imsk3.simitalk.com",
  "https://imsk4.simitalk.com",
  "https://imskga.clchatzts.top",
  "https://imskga1.clchatzts.top",
  "https://imskga2.clchatzts.top",
  "https://imskga3.clchatzts.top",
  "https://imskga4.clchatzts.top",
  "https://imskga5.clchatzts.top",
];
let socketIpIndex = 0;
async function checkApi(url) {
  try {
    if (import.meta.env.VITE_API_URL === "http://111.193.48.174:8199") {
      // 开发环境直接使用配置的API地址
      setState(import.meta.env.VITE_API_URL, "apiIp");
      return;
    }

    // 如果提供了URL，优先使用本地存储的最优URL
    const lastResponseTime = parseInt(localStorage.getItem('lastApiResponseTime') || '0');
    const urlToCheck = getState("apiIp") || url ;

    if (urlToCheck!='http://111.193.48.174:8199') {
      try {
        const startTime = Date.now();
        await axios({
          method: "get",
          url: "/v1/base/check",
          baseURL: urlToCheck,
          timeout: 5000 // 设置超时时间为5秒
        });
        const responseTime = Date.now() - startTime;
        
        // 如果响应时间比上次记录的时间慢50%以上，尝试检测其他域名
        if (lastResponseTime > 0 && responseTime > lastResponseTime * 1.5) {
          console.warn(`当前域名 ${urlToCheck} 响应时间显著增加，尝试切换到其他域名`);
          throw new Error('响应时间显著增加');
        }
        localStorage.setItem('lastApiResponseTime', responseTime.toString());
        setState(urlToCheck, "apiIp");
        return;
      } catch (error) {
        // console.warn(`域名 检测失败，尝试切换到其他域名`);
        // console.warn(`上次成功的域名 ${urlToCheck} 检测失败，开始检测其他域名`);
      }
    }

    // 测试所有域名的响应时间
    let bestUrl = null;
    let bestResponseTime = Infinity;
    const domainCheckResults = [];
    const checkPromises = apiIpList.map(async (domain) => {
      try {
        const startTime = Date.now();
        await axios({
          method: "get",
          url: "/v1/base/check",
          baseURL: domain,
          timeout: 5000
        });
        const responseTime = Date.now() - startTime;
        return { domain, responseTime, success: true };
      } catch (error) {
        return { domain, success: false };
      }
    });

    // 并行检测所有域名
    const results = await Promise.all(checkPromises);
    console.log('域名检测结果:');
    results.forEach(result => {
      if (result.success) {
        console.log(`域名: ${result.domain}, 响应时间: ${result.responseTime}ms`);
        domainCheckResults.push({
          url: result.domain,
          responseTime: result.responseTime
        });
        if (result.responseTime < bestResponseTime) {
          bestResponseTime = result.responseTime;
          bestUrl = result.domain;
        }
      } else {
        console.warn(`域名 ${result.domain} 不可用`);
      }
    });

    if (bestUrl) {
      // 存储最优域名和响应时间
      localStorage.setItem('lastApiResponseTime', bestResponseTime.toString());
      // 存储所有可用域名的检测结果，按响应时间排序
      localStorage.setItem('apiDomainCheckResults', JSON.stringify(
        domainCheckResults.sort((a, b) => a.responseTime - b.responseTime)
      ));
      console.log(`选择使用最优域名: ${bestUrl}, 响应时间: ${bestResponseTime}ms`);
      setState(bestUrl, "apiIp");
    } else {
      throw new Error("没有可用的API域名");
    }
  } catch (error) {
    console.error("API域名检测失败:", error);
    if (!navigator.onLine) {
      throw new Error("网络连接异常，请检查网络设置");
    }
    throw new Error("无法连接到服务器，请稍后重试");
  }
}

async function checkSocket(url) {
  if (import.meta.env.VITE_API_URL === "http://111.193.48.174:8199") {
    // 开发环境直接使用配置的Socket地址
    setState(import.meta.env.VITE_SOCKET_URL, "socketIp");
    return;
  }
  if (socketIplist[socketIpIndex]) {
    try {
      // console.log("socketIplist[socketIpIndex]", socketIplist[socketIpIndex]);
      await axios({
        method: "get",
        url: "/base/check",
        baseURL: url || socketIplist[socketIpIndex],
      });
      setState(socketIplist[socketIpIndex], "socketIp");
      //将 url 存入本地存储
    } catch (error) {
      if (navigator.onLine) {
        console.log("error", "域名异常");
        if (socketIplist[socketIpIndex]) {
          socketIpIndex = socketIpIndex + 1;
          await checkSocket();
        } else {
          throw new Error("没有可用ip");
        }
      } else {
        console.log("error", "网络异常");
      }
    }
  }
}

// async function checkSocket(url) {
//   try {
//     if (import.meta.env.VITE_API_URL === "http://111.193.48.174:8199") {
//       // 开发环境直接使用配置的Socket地址
//       setState(import.meta.env.VITE_SOCKET_URL, "socketIp");
//       return true;
//     }

//     // 如果提供了URL，优先使用本地存储的最优URL
//     const lastResponseTime = parseInt(localStorage.getItem('lastSocketResponseTime') || '0');
//     const urlToCheck = getState("socketIp") || url;
    
//     if (urlToCheck!='ws://111.193.48.174:8198') {
//       try {
//         const startTime = Date.now();
//         await axios({
//           method: "get",
//           url: "/base/check",
//           baseURL: urlToCheck,
//           timeout: 5000
//         });
//         const responseTime = Date.now() - startTime;

//         // 如果响应时间比上次记录的时间慢50%以上，尝试检测其他域名
//         if (lastResponseTime > 0 && responseTime > lastResponseTime * 1.5) {
//           console.warn(`当前Socket域名 ${urlToCheck} 响应时间显著增加，尝试切换到其他域名`);
//           throw new Error('响应时间显著增加');
//         }

//         localStorage.setItem('lastSocketResponseTime', responseTime.toString());
//         setState(urlToCheck, "socketIp");
//         return true;
//       } catch (error) {
//         // console.warn(`上次成功的Socket域名 ${urlToCheck} 检测失败，开始检测其他域名`);
//       }
//     }

//     // 测试所有域名的响应时间
//     let bestUrl = null;
//     let bestResponseTime = Infinity;
//     const domainCheckResults = [];

//     const checkPromises = socketIplist.map(async (domain) => {
//       try {
//         const startTime = Date.now();
//         await axios({
//           method: "get",
//           url: "/base/check",
//           baseURL: domain,
//           timeout: 5000
//         });
//         const responseTime = Date.now() - startTime;
//         return { domain, responseTime, success: true };
//       } catch (error) {
//         return { domain, success: false };
//       }
//     });

//     // 并行检测所有域名
//     const results = await Promise.all(checkPromises);
//     console.log('域名检测结果:');
//     results.forEach(result => {
//       if (result.success) {
//         console.log(`域名: ${result.domain}, 响应时间: ${result.responseTime}ms`);
//         domainCheckResults.push({
//           url: result.domain,
//           responseTime: result.responseTime
//         });

//         if (result.responseTime < bestResponseTime) {
//           bestResponseTime = result.responseTime;
//           bestUrl = result.domain;
//         }
//       } else {
//         console.warn(`Socket域名 ${result.domain} 不可用`);
//       }
//     });

//     if (bestUrl) {
//       // 存储最优域名和响应时间
//       localStorage.setItem('lastSocketResponseTime', bestResponseTime.toString());
//       // 存储所有可用域名的检测结果，按响应时间排序
//       localStorage.setItem('socketDomainCheckResults', JSON.stringify(
//         domainCheckResults.sort((a, b) => a.responseTime - b.responseTime)
//       ));
//       setState(bestUrl, "socketIp");
//       return true;
//     } else {
//       throw new Error("没有可用的Socket域名");
//     }
//   } catch (error) {
//     console.error("Socket域名检测失败:", error);
//     if (!navigator.onLine) {
//       throw new Error("网络连接异常，请检查网络设置");
//     }
//     throw new Error("无法连接到服务器，请稍后重试");
//   }
//   return false;
// }
const updateNotificationRef = ref(null);
// 修改 checkUpdates 方法，添加回调函数参数
// 在 checkUpdates 方法中添加一个变量来跟踪是否需要等待更新
const needUpdate = ref(false);

// 修改 checkUpdates 方法
const checkUpdates = (callback) => {
  useAsyncData("upgradeVersion", {
    type: "pc",
    appVersion: version.value,
  })
    .then((res) => {
      if (res.resultCode == 200) {
        if (!res.content.upgrade) {
          // ElMessage.success("当前已是最新版本");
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

        // 版本不一致，不立即执行回调，等待用户操作
        // 回调会在用户点击"稍后更新"或关闭对话框时通过事件触发
      } else {
        ElMessage.error(res.resultMsg || "检查更新失败");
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
    const global = await getState(); // 获取全局状态
    if (global && global.userInfo) {
      console.log("稍后更新，继续进入应用");
      await init(global.userInfo.id);
      // 保存当前登录环境
    } else {
      console.warn("无法获取用户信息，无法初始化应用");
    }
};

// 修改 checkToken 方法
const checkToken = async () => {
  const global = await getState();
  const apiIp = await getState("apiIp");
  const socketIp = await getState("socketIp");

  // 检查环境是否改变
  const currentEnv = import.meta.env.VITE_API_URL;
  
  // 添加重试逻辑
  let retryCount = 0;
  const maxRetries = 3;
  
  async function tryCheckApi() {
    try {
      await checkApi(apiIp);
      return true;
    } catch (error) {
      console.error('API检查失败:', error);
      if (retryCount < maxRetries) {
        retryCount++;
        console.log(`尝试切换到下一个API域名，第${retryCount}次重试`);
        return tryCheckApi();
      }
      return false;
    }
  }

  async function tryCheckSocket() {
    try {
      await checkSocket(socketIp);
      return true;
    } catch (error) {
      console.error('Socket检查失败:', error);
      if (retryCount < maxRetries) {
        retryCount++;
        console.log(`尝试切换到下一个Socket域名，第${retryCount}次重试`);
        return tryCheckSocket();
      }
      return false;
    }
  }

  const apiCheckResult = await tryCheckApi();
  retryCount = 0; // 重置重试计数
  const socketCheckResult = await tryCheckSocket();

  if (!apiCheckResult || !socketCheckResult) {
    ElMessage.error('所有可用域名检查失败，请检查网络连接');
    showLogin.value = true;
    return;
  }
  if (global && global.token && global.userInfo) {
    console.log("start refreshToken");
    try {
      const refreshTokenObj = await refreshToken();
      console.log("refreshToken success type", refreshTokenObj.type);
      // 添加对登录状态异常的处理
      if (refreshTokenObj.forceLogout) {
        // 清除本地存储的登录信息
        setState({}, "state");
        setState({}, "selectedfriend");
        showLogin.value = true;
        // ElMessage.error("您的账号已在其他设备登录，如果不是您本人操作请及时修改密码！");
        return;
      }

      if (refreshTokenObj.type === 1) {
        checkUpdates(async(canProceed) => {
          if (canProceed) {
            await init(global.userInfo.id);
          }
        });
      } else if (refreshTokenObj.type === 0) {
        setTimeout(() => {
          showLogin.value = true;
          // setTimeout(() => {
          //   checkUpdates();
          // }, 1000);
        }, 800);
      }
    } catch (error) {
      console.error("Token 验证失败:", error);
      showLogin.value = true;
    }
  } else {
    setTimeout(() => {
      showLogin.value = true;
    }, 800);
  }
};
checkToken();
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

getVersion();
</script>
<template>
  <div class="start" :class="{ 'show-login': showLogin }">
    <div class="start-content">
      <img src="@/assets/images/logo.png" alt="" class="logo" />
      <p class="app-slogan">私聊不存储用户数据</p>
    </div>
    <div class="login-area" :class="{ rotate: isRotate }">
      <div class="box" v-if="tabBar === 1">
        <vue3-country-intl
          schema="popover"
          popover-class="popover-class1111"
          v-model="schemaPopoverData.default"
          v-model:visible="schemaPopoverData.defaultVisible2"
          :use-chinese="true"
          :sort="sort"
          searchInputPlaceholder="输入国家/地区名称"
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
        <p class="box-title">账号登录</p>
        <input
          type="text"
          placeholder="账号"
          v-model="loginUsername"
          class="accountNumber"
          @input="validateInput"
          @keyup.enter="onLogin"
        />
        <div class="password-container">
          <input
            :type="showPassword ? 'text' : 'password'"
            placeholder="请输入密码"
            v-model="loginPassword"
            @keyup.enter="onLogin"
            style="padding-right: 35px"
          />
          <div class="password-toggle" @click="togglePasswordVisibility">
            <el-icon v-if="showPassword"><View /></el-icon>
            <el-icon v-else><Hide /></el-icon>
          </div>
        </div>
        <el-button @click="onLogin" :loading="loading">登录</el-button>
        <div class="options">
          <span @click="gotoForgot">
            <!-- 忘记密码 -->
          </span>
          <!-- |  -->
          <span @click="gotoSignup">注册新账号</span>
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
            >我已阅读并同意私米<span
              class="user-service"
              @click="openUserService"
              >《用户服务协议》</span
            >
            <span class="privacy-policy" @click="openPrivacyPolicy"
              >《隐私政策》</span
            >并清楚的了解私米的使用条例</span
          >
        </p>
      </div>
      <div class="box" v-else-if="tabBar === 2">
        <vue3-country-intl
          schema="popover"
          popover-class="popover-class1111"
          v-model="schemaPopoverData.default"
          v-model:visible="schemaPopoverData.defaultVisible2"
          :use-chinese="true"
          :sort="sort"
          searchInputPlaceholder="输入国家/地区名称"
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
        <p class="box-title">注册账号</p>
        <input
          type="text"
          @input="resgisInput"
          placeholder="请输入手机号"
          v-model="signupUsername"
          class="accountNumber"
        />
        <div class="input-box">
          <input
            type="text"
            max="6"
            placeholder="请输入验证码"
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
            placeholder="请输入密码"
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
        <el-button @click="onSignup" :loading="loading">注册</el-button>
        <p class="tologin" @click="gotoLogin">已注册，去登录</p>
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
            >我已阅读并同意私米<span
              class="user-service"
              @click="openUserService"
              >《用户服务协议》</span
            >
            <span class="privacy-policy" @click="openPrivacyPolicy"
              >《隐私政策》</span
            >并清楚的了解私米的使用条例</span
          >
        </p>
      </div>
      <div class="box" v-else-if="tabBar === 3">
        <p class="box-title">忘记密码</p>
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
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="popupData.callback">
            {{ popupData.confirmText }}
          </el-button>
        </div>
      </template>
    </el-dialog>

    <div class="footer">
      <div class="dataLoading" v-if="!showLogin">
        加载中<span class="loading-dots"
          ><span>·</span><span>·</span><span>·</span></span
        >
      </div>
      <p class="version">私米 {{ version }}beta1</p>
      <p class="viewLog" @click="viewClick()">查看日志</p>
    </div>
    <UpdateNotification
      ref="updateNotificationRef"
      @update-later="handleUpdateLater"
    />
  </div>
</template>
<style lang="less">
.iti-flag{
  display: none!important;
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
    font-size: 16px !important;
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
      font-size: 21px;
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
        font-size: 18px;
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
            font-size: 14px;
            color: #657787;
          }
        }
      }
      .tologin {
        font-size: 12px;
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
        font-size: 16px;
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
        font-size: 18px;
        cursor: pointer;
        margin-bottom: 25px;
      }
      .options {
        margin-bottom: 50px;
        span {
          font-weight: 500;
          font-size: 16px;
          color: #585e6d;
          cursor: pointer;
        }
      }
      .privacy-check {
        display: flex;
        font-size: 13px;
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
  font-size: 14px;
  .version {
    margin-bottom: 10px;
  }
  .viewLog {
    cursor: pointer;
    font-size: 12px;
  }
  .dataLoading {
    margin-bottom: 80px;
    font-size: 18px;
    text-align: center;
    .loading-dots {
      display: inline-block;

      span {
        display: inline-block;
        animation: dotFade 1.4s infinite ease-in-out both;
        font-size: 22px;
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
</style>
