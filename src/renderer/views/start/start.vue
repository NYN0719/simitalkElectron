<!-- 判断是否登录 两个token是否失效， -->
<script setup>
import { ref, getCurrentInstance, reactive } from "vue";
import { useRouter } from "vue-router";
import { setState, getState } from "@/store";
import init from "@/common/utils/init";
import refreshToken from "@/common/utils/refreshToken";
import sendCode from "@/components/sendCode.vue";
import { useAsyncData } from "@/api";
import { displacementEncrypt } from "@/common/utils/encrypt";
import { md5 } from "js-md5";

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
  default: "+86",
  defaultVisible: false,
  defaultVisible2: false,
});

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
  if (!privacyCheck.value) {
    $message.error("请勾选隐私协议和用户协议");
    return;
  }
  const phoneNumberRegex = /^\d{10,12}$/;
  if (!phoneNumberRegex.test(loginUsername.value)) {
    //判断手机号是否合法
    $message.error("手机号格式不正确，请重新输入！");
    return;
  }
  loading.value = true;
  const reData = {
    userName: displacementEncrypt(loginUsername.value),
    password: md5(loginPassword.value),
    deviceType: 2,
  };
  let loginObj = await useAsyncData("userLoginByChainless", reData);
  if (loginObj.resultCode == "345") {
    //未注册
    dialogVisible.value = true;
    loading.value = false;
  } else if (loginObj.resultCode == "200") {
    //登录成功，存储token及用户信息 跳转主页
    const global = await getState();
    let newGlobal = Object.assign({}, global);
    newGlobal.token = loginObj.content.token;
    newGlobal.refreshToken = loginObj.content.refreshToken;
    newGlobal.userInfo = loginObj.content.data;
    setState(newGlobal, "state");
    init(loginObj.content.data.id);
    loading.value = false;
  } else {
    $message.error(loginObj.resultDesc);
    loading.value = false;
  }
};

// 注册用到的变量
const signupUsername = ref("");
const signupPassword = ref("");
const signupCode = ref("");
//注册
const onSignup = async () => {
  // 注册
  if (!privacyCheck.value) {
    //是否勾选了隐私协议
    $message.error("请勾选隐私协议和用户协议");
    return;
  }
  const phoneNumberRegex = /^\d{10,12}$/;
  if (!phoneNumberRegex.test(signupUsername.value)) {
    //判断手机号是否合法
    $message.error("手机号格式不正确，请重新输入！");
    return;
  }
  if (signupCode.value.length !== 6) {
    //判断验证码是否是6位
    $message.error("验证码不正确，请重新输入！");
    return;
  }
  if (signupPassword.value.length < 6) {
    //判断密码是否合法w
    $message.error("至少6位密码，请重新输入！");
    return;
  }
  loading.value = true;
  const reData = {
    countryCode: "86",
    userAccount: displacementEncrypt(signupUsername.value),
    userPassWord: md5(signupPassword.value),
    smsCode: signupCode.value,
    deviceType: 2,
  };
  let registerObj = await useAsyncData("userRegisterByChainless", reData);
  if (registerObj.resultCode == 200) {
    loading.value = false;
    $message({
      message: registerObj.resultDesc,
      type: "success",
    });

    //注册成功，存储token及用户信息
    const global = await getState();
    let newGlobal = Object.assign({}, global);
    newGlobal.token = registerObj.content.token;
    newGlobal.refreshToken = registerObj.content.refreshToken;
    newGlobal.userInfo = registerObj.content.data;
    setState(newGlobal, "state");
    init(registerObj.content.data.id);
    router.push({ name: "home", replace: true });
  } else {
    loading.value = false;
    $message({
      message: registerObj.resultDesc,
      type: "warning",
    });
  }
};

const gotoLogin = () => {
  goRotate();
  setTimeout(() => {
    tabBar.value = 1;
  }, 200);
};
const gotoSignup = () => {
  goRotate();
  setTimeout(() => {
    tabBar.value = 2;
  }, 200);
};
const gotoForgot = () => {
  goRotate();
  setTimeout(() => {
    tabBar.value = 3;
  }, 200);
};
const goRotate = () => {
  isRotate.value = true;
  setTimeout(() => {
    isRotate.value = false;
  }, 300);
};

const checkToken = async () => {
  const global = await getState();
  if (global) {
    const refreshTokenObj = await refreshToken();
    if (refreshTokenObj.type === 1) {
      init(global.userInfo.id);
    } else if (refreshTokenObj.type === 0) {
      setTimeout(() => {
        showLogin.value = true;
      }, 800);
    }
  } else {
    setTimeout(() => {
      showLogin.value = true;
    }, 800);
  }
};
checkToken();

const quickLogin = (phone) => {
  loginUsername.value = phone;
  loginPassword.value = "";
  privacyCheck.value = true;
  onLogin();
};
</script>
<template>
  <div class="start" :class="{ 'show-login': showLogin }">
    <div class="start-content">
      <img src="@/assets/images/logo.png" alt="" class="logo" />
      <p class="app-slogan" @click="quickLogin()">私聊不存储用户数据</p>
    </div>
    <div class="login-area" :class="{ rotate: isRotate }">
      <div class="box" v-if="tabBar === 1">
        <!-- <el-button plain @click="dialogVisible1 = true">
          Click to open the Dialog
        </el-button>

        <el-dialog v-model="dialogVisible1" title="Tips" width="500">
          <vue3-country-intl v-model="countryCode" :use-chinese="true"></vue3-country-intl>
        </el-dialog> -->
        <vue3-country-intl
          schema="popover"
          popover-class="popover-class1111"
          v-model="schemaPopoverData.default"
          v-model:visible="schemaPopoverData.defaultVisible2"
          :use-chinese="true"
        >
          <button
            type="button"
            @click="schemaPopoverData.defaultVisible2 = true"
            class="btn-popover"
          >
            {{ schemaPopoverData.default }}
          </button>
          <!-- <template slot="emptyData"><h1>没有找到该国籍！</h1></template> -->
        </vue3-country-intl>
        <p class="box-title">账号登录</p>
        <input type="text" placeholder="账号" v-model="loginUsername" />
        <input
          type="password"
          placeholder="请输入密码"
          v-model="loginPassword"
        />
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
            >我已阅读并同意SimiTalk《用户服务协议》《隐私政策》并清楚的了解SimiTalk的使用条例</span
          >
        </p>
      </div>
      <div class="box" v-else-if="tabBar === 2">
        <p class="box-title">注册账号</p>

        <input
          type="text"
          placeholder="请输入手机号"
          v-model="signupUsername"
        />
        <div class="input-box">
          <input
            type="text"
            max="6"
            placeholder="请输入验证码"
            v-model="signupCode"
          />
          <send-code
            :phone="signupUsername"
            :type="1"
            :countryCode="'86'"
          ></send-code>
        </div>
        <input
          type="password"
          placeholder="请输入密码"
          v-model="signupPassword"
        />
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
            >我已阅读并同意CLChat《用户服务协议》《隐私政策》并清楚的了解CLChat的使用条例</span
          >
        </p>
      </div>
      <div class="box" v-else-if="tabBar === 3">
        <p class="box-title">忘记密码</p>
      </div>
    </div>
    <el-dialog v-model="dialogVisible" :title="popupData.popupTitle">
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
  </div>
</template>
<style lang="less">
.start {
  .popover-class1111 .vue-country-no-data {
    color: blue;
  }
  .vue-country-item.selected {
    background-color: #3d8af5;
  }
  .btn-popover {
    width: 40px !important;
    color: #585e6d !important;
    font-weight: 500 !important;
    font-size: 16px;
    cursor: pointer;
    background-color: transparent !important;
    border: none !important;;
  }
  .vue-country-intl-schema-popover {
    top: 56px;
    left: 0px;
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
      border: 1px solid red;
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
        input {
          width: 180px;
          line-height: 46px;
          border: none;
          box-sizing: border-box;
          padding: 0 25px;
          margin-bottom: 0;
          outline: none;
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
        padding: 0 25px 0 40px;
        margin-bottom: 25px;
        font-weight: 500;
        font-size: 16px;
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
</style>
