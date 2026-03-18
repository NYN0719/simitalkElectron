<template>
  <div class="tab-content">
    <div class="user-card">
      <AvatarImage
        :src="userInfoObj.userHeadUrl"
        :name="`user-${userInfoObj.id}`"
        class="user-avatar"
      />
      <div class="user-info">
        <div class="user-name">{{ userInfoObj.userNick }}</div>
        <div class="user-id">
          ID: {{ userInfoObj.userName }}
          <el-icon
            @click="copyOrderNumber(userInfoObj.userName)"
            class="copy-icon"
          >
            <CopyDocument />
          </el-icon>
        </div>
      </div>
      <div class="sidebar-footer">
        <el-button class="logout-btn" @click="logout">
          {{ getI18nPath("logout") }}
        </el-button>
      </div>
    </div>
    <div class="email-Phone">
      <div class="Phone">
        <div class="label">
          <div class="title">
          绑定手机
          </div>
          <div class="status">
            {{ bindInfo.phoneAccount ? `+${bindInfo.countryCode} ${bindInfo.phoneAccount}` : '未绑定' }}
          </div>
        </div>
        <div class="tips">
          <div class="goBinding" @click="onBindPhone">
            {{ bindInfo.phoneAccount ? '修改' : '去绑定' }}
          </div>
        </div>
      </div>
      <div class="line"></div>
      <div class="Phone">
        <div class="label">
          <div class="title">
            绑定邮箱
          </div>
          <div class="status">
            {{ bindInfo.emailAccount || '未绑定' }}
          </div>
        </div>
        <div class="tips">
          <div class="goBinding" @click="onBindEmail">
            {{ bindInfo.emailAccount ? '修改' : '去绑定' }}
          </div>
        </div>
      </div>
    </div>
    <div class="change-pwd">
      <div class="title">
      修改密码
      </div>
      <div class="goBinding" @click="onChangePassword">
        更改
      </div>
    </div>

    <!-- 身份验证弹窗 -->
    <el-dialog
      v-model="verifyDialogVisible"
      width="400px"
      :show-close="true"
      class="verify-dialog"
    >
      <div class="verify-content">
        <h3 class="verify-title">身份验证</h3>
        <div v-if="verifyTypeInfo.phone" class="verify-option" @click="onVerifySelect('phone')">
          <span class="verify-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="35" viewBox="0 0 22 35" fill="none">
              <path d="M8.64 25.92C8.35357 25.92 8.07886 26.0338 7.87632 26.2363C7.67378 26.4389 7.56 26.7136 7.56 27C7.56 27.2864 7.67378 27.5611 7.87632 27.7637C8.07886 27.9662 8.35357 28.08 8.64 28.08H12.96C13.2464 28.08 13.5211 27.9662 13.7237 27.7637C13.9262 27.5611 14.04 27.2864 14.04 27C14.04 26.7136 13.9262 26.4389 13.7237 26.2363C13.5211 26.0338 13.2464 25.92 12.96 25.92H8.64ZM4.32 0C3.17426 0 2.07546 0.455141 1.2653 1.2653C0.455141 2.07546 0 3.17426 0 4.32V30.24C0 31.3857 0.455141 32.4845 1.2653 33.2947C2.07546 34.1049 3.17426 34.56 4.32 34.56H17.28C18.4257 34.56 19.5245 34.1049 20.3347 33.2947C21.1449 32.4845 21.6 31.3857 21.6 30.24V4.32C21.6 3.17426 21.1449 2.07546 20.3347 1.2653C19.5245 0.455141 18.4257 0 17.28 0H4.32ZM2.16 4.32C2.16 3.74713 2.38757 3.19773 2.79265 2.79265C3.19773 2.38757 3.74713 2.16 4.32 2.16H17.28C17.8529 2.16 18.4023 2.38757 18.8074 2.79265C19.2124 3.19773 19.44 3.74713 19.44 4.32V30.24C19.44 30.8129 19.2124 31.3623 18.8074 31.7673C18.4023 32.1724 17.8529 32.4 17.28 32.4H4.32C3.74713 32.4 3.19773 32.1724 2.79265 31.7673C2.38757 31.3623 2.16 30.8129 2.16 30.24V4.32Z" fill="black"/>
            </svg>
          </span>
          <span>通过手机验证</span>
        </div>
        <div v-if="verifyTypeInfo.email" class="verify-option" @click="onVerifySelect('email')">
          <span class="verify-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="26" viewBox="0 0 30 26" fill="none">
              <g clip-path="url(#clip0_672_173)">
                <path d="M26.3088 23.5873H2.7216C1.21565 23.5873 0 22.3716 0 20.8657V4.53605C0 3.0301 1.21565 1.81445 2.7216 1.81445H26.3088C27.8148 1.81445 29.0304 3.0301 29.0304 4.53605V20.8657C29.0304 22.3716 27.8148 23.5873 26.3088 23.5873ZM2.7216 3.62885C2.21357 3.62885 1.8144 4.02802 1.8144 4.53605V20.8657C1.8144 21.3737 2.21357 21.7729 2.7216 21.7729H26.3088C26.8168 21.7729 27.216 21.3737 27.216 20.8657V4.53605C27.216 4.02802 26.8168 3.62885 26.3088 3.62885H2.7216Z" fill="black"/>
                <path d="M14.5149 16.2571C13.2448 16.2571 12.0836 15.7491 11.2127 14.8238L1.68706 4.6994C1.34232 4.33652 1.36047 3.75591 1.72335 3.41118C2.08623 3.06644 2.66683 3.08459 3.01157 3.44747L12.5372 13.5718C13.5714 14.6786 15.4584 14.6786 16.4926 13.5718L26.0182 3.46561C26.3629 3.10273 26.9435 3.08459 27.3064 3.42932C27.6693 3.77406 27.6874 4.35467 27.3427 4.71755L17.8171 14.8419C16.9462 15.7672 15.7849 16.2753 14.5149 16.2753V16.2571Z" fill="black"/>
              </g>
              <defs>
                <clipPath id="clip0_672_173">
                  <rect width="29.0304" height="25.4016" fill="white"/>
                </clipPath>
              </defs>
            </svg>
          </span>
          <span>通过邮箱验证</span>
        </div>
        <p class="verify-tips">
          如果您的原手机号及邮箱已无法使用，<span class="contact-link" @click="openQuestionDialog">联系我们</span>
        </p>
      </div>
    </el-dialog>

    <!-- 验证码验证弹窗（手机/邮箱共用） -->
    <el-dialog
      v-model="codeVerifyDialogVisible"
      width="400px"
      :show-close="true"
      class="verify-dialog"
    >
      <div class="phone-verify-content">
        <h3 class="verify-title">{{ verifyType === 'phone' ? '手机验证' : '邮箱验证' }}</h3>
        <p class="phone-verify-desc">
          <template v-if="verifyType === 'phone'">
            为了您的账号安全，需要验证您的手机号码。验证码将通过短信形式发送
            至：<span class="phone-number">{{ maskedPhone }}</span>
          </template>
          <template v-else>
            为了您的账号安全，需要验证您的邮箱验证码将通过邮箱发送
            至：<span class="phone-number">{{ maskedEmail }}</span>
          </template>
        </p>
        <div class="code-input-wrapper">
          <input
            type="text"
            v-model="verifyCode"
            placeholder="请输入验证码"
            maxlength="6"
            class="code-input"
          />
          <button
            class="get-code-btn"
            :disabled="codeDisabled"
            @click="getVerifyCode"
          >{{ codeBtnText }}</button>
        </div>
        <button class="next-step-btn" @click="onVerifyNext">下一步</button>
        <p v-if="bindTarget === 'resetPassword'" class="verify-tips">
          如果您的原手机号及邮箱已无法使用，<span class="contact-link" @click="openQuestionDialog">联系我们</span>
        </p>
      </div>
    </el-dialog>
    <!-- 滑动拼图验证弹窗 -->
    <el-dialog v-model="showCaptcha" width="360px" :close-on-click-modal="false" destroy-on-close class="no-close-style" align-center>
      <template #header>
        <span>安全验证</span>
      </template>
      <div style="display:flex;justify-content:center;">
        <SlideVerifyImg
          :w="310"
          :h="155"
          :l="42"
          :r="10"
          slider-text="向右滑动完成验证"
          :imgs="slideImages"
          @success="onCaptchaSuccess"
          @fail="onCaptchaFail"
        />
      </div>
    </el-dialog>

    <!-- 新邮箱设置弹窗 -->
    <el-dialog
      v-model="newEmailDialogVisible"
      width="400px"
      :show-close="true"
      class="verify-dialog"
    >
      <div class="new-email-content">
        <h3 class="verify-title">新邮箱设置</h3>
        <p class="new-email-desc">当前你正在修改登录邮箱，请先输入新的邮箱</p>
        <div class="new-email-input-wrapper">
          <input
            type="text"
            v-model="newEmail"
            placeholder="填写你的邮箱"
            class="new-email-input"
          />
        </div>
        <div class="code-input-wrapper">
          <input
            type="text"
            v-model="newEmailCode"
            placeholder="填写邮箱验证码"
            maxlength="6"
            class="code-input"
          />
          <button
            class="get-code-btn"
            :disabled="newEmailCodeDisabled"
            @click="getNewEmailCode"
          >{{ newEmailCodeBtnText }}</button>
        </div>
        <button class="next-step-btn" @click="onSubmitNewEmail">提交</button>
      </div>
    </el-dialog>

    <!-- 新手机号设置弹窗 -->
    <el-dialog
      v-model="newPhoneDialogVisible"
      width="400px"
      :show-close="true"
      class="verify-dialog"
      :append-to-body="true"
    >
      <div class="new-email-content">
        <h3 class="verify-title">新手机号设置</h3>
        <p class="new-email-desc">当前你正在修改登录手机号，请先输入新的手机号</p>
        <div class="phone-input-with-country">
          <vue3-country-intl
            schema="popover"
            popover-class="country-code-popover-in-dialog"
            v-model="newPhoneCountryCode"
            v-model:visible="countryCodePopoverVisible"
            @update:modelValue="handleNewPhoneCountrySelect"
            :use-chinese="countryIntlConfigData.useChinese"
            :searchInputPlaceholder="countryIntlConfigData.searchPlaceholder"
          >
            <div>
              <button
                type="button"
                @click="countryCodePopoverVisible = !countryCodePopoverVisible"
                class="country-code-btn"
              >
                +{{ newPhoneCountryCode }}
                <el-icon v-if="countryCodePopoverVisible"><ArrowUp /></el-icon>
                <el-icon v-else><ArrowDown /></el-icon>
              </button>
            </div>
          </vue3-country-intl>
          <input
            type="text"
            v-model="newPhone"
            placeholder="填写你的手机号"
            class="phone-input"
          />
        </div>
        <div class="code-input-wrapper">
          <input
            type="text"
            v-model="newPhoneCode"
            placeholder="填写手机验证码"
            maxlength="6"
            class="code-input"
          />
          <button
            class="get-code-btn"
            :disabled="newPhoneCodeDisabled"
            @click="getNewPhoneCode"
          >{{ newPhoneCodeBtnText }}</button>
        </div>
        <button class="next-step-btn" @click="onSubmitNewPhone">提交</button>
      </div>
    </el-dialog>

    <!-- 修改密码弹窗 -->
    <el-dialog
      v-model="changePasswordDialogVisible"
      width="500px"
      :show-close="true"
      class="verify-dialog"
    >
      <div class="change-password-content">
        <h3 class="verify-title">新密码设置</h3>
        <p class="password-tips">
          密码可由数字、大写英文字母、小写英文字母、特殊字符组成，至少包含两种类型，长度要求8-16位字符。
        </p>
        <div class="password-input-wrapper">
          <input
            :type="showOldPassword ? 'text' : 'password'"
            v-model="oldPassword"
            placeholder="请输入原密码"
            class="password-input"
          />
          <el-icon class="password-toggle-icon" @click="showOldPassword = !showOldPassword">
            <View v-if="showOldPassword" />
            <Hide v-else />
          </el-icon>
        </div>
        <div class="password-input-wrapper">
          <input
            :type="showNewPassword ? 'text' : 'password'"
            v-model="newPassword"
            placeholder="请输入新密码"
            class="password-input"
          />
          <el-icon class="password-toggle-icon" @click="showNewPassword = !showNewPassword">
            <View v-if="showNewPassword" />
            <Hide v-else />
          </el-icon>
        </div>
        <div class="password-input-wrapper">
          <input
            :type="showConfirmPassword ? 'text' : 'password'"
            v-model="confirmPassword"
            placeholder="再次输入新密码"
            class="password-input"
          />
          <el-icon class="password-toggle-icon" @click="showConfirmPassword = !showConfirmPassword">
            <View v-if="showConfirmPassword" />
            <Hide v-else />
          </el-icon>
        </div>
        <button class="submit-password-btn" @click="onSubmitPassword">提交</button>
        <p class="forget-password-tips">
          忘记原密码？您可以
          <span class="link-text" @click="onForgetPasswordByPhone">通过手机号验证重置</span>
          或
          <span class="link-text" @click="onForgetPasswordByEmail">通过邮箱验证</span>。
        </p>
      </div>
    </el-dialog>

    <!-- 重置密码弹窗（不需要原密码） -->
    <el-dialog
      v-model="resetPasswordDialogVisible"
      width="500px"
      :show-close="true"
      class="verify-dialog"
    >
      <div class="change-password-content">
        <h3 class="verify-title">重置密码</h3>
        <p class="password-tips">
          密码可由数字、大写英文字母、小写英文字母、特殊字符组成，至少包含两种类型，长度要求8-16位字符。
        </p>
        <div class="password-input-wrapper">
          <input
            :type="showResetNewPassword ? 'text' : 'password'"
            v-model="resetNewPassword"
            placeholder="请输入新密码"
            class="password-input"
          />
          <el-icon class="password-toggle-icon" @click="showResetNewPassword = !showResetNewPassword">
            <View v-if="showResetNewPassword" />
            <Hide v-else />
          </el-icon>
        </div>
        <div class="password-input-wrapper">
          <input
            :type="showResetConfirmPassword ? 'text' : 'password'"
            v-model="resetConfirmPassword"
            placeholder="再次输入新密码"
            class="password-input"
          />
          <el-icon class="password-toggle-icon" @click="showResetConfirmPassword = !showResetConfirmPassword">
            <View v-if="showResetConfirmPassword" />
            <Hide v-else />
          </el-icon>
        </div>
        <button class="submit-password-btn" @click="onSubmitResetPassword">提交</button>
      </div>
    </el-dialog>

    <!-- 问题反馈弹窗 -->
    <el-dialog
      v-model="dialogQuestionVisible"
      title='问题反馈'
      width="470px"
      center
      @close="handleCloseQuestionDialog"
      :append-to-body="true"
    >
      <div>
        <div class="question-title">问题描述:</div>
        <el-input
          v-model="question"
          type="textarea"
          :maxlength="500"
          show-word-limit
          :autosize="{ minRows: 4, maxRows: 6 }"
          placeholder="请输入问题描述"
        />
      </div>
      <div class="question-btn">
        <el-button @click="dialogQuestionVisible = false">取消</el-button>
        <el-button type="primary" @click="submitQuestion" :loading="questionFeedbackLoading">提交</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { ElMessageBox } from "element-plus";
import { CopyDocument, ArrowUp, ArrowDown, View, Hide } from "@element-plus/icons-vue";
import AvatarImage from "@/components/AvatarImage.vue";
import { createMessage } from "@/common/plugins/globalMessage";
import { useAsyncData } from "@/api";
import { displacementEncrypt } from "@/common/utils/encrypt";
import { md5 } from "js-md5";
import SlideVerifyImg from 'vue3-slide-verify';
import 'vue3-slide-verify/dist/style.css';
import verify01 from '@/assets/images/verify-01.png';
import verify02 from '@/assets/images/verify-02.png';
import verify03 from '@/assets/images/verify-03.png';
import verify04 from '@/assets/images/verify-04.png';
import useI18nPath from "@/hook/useI18n";
import countryIntlConfig from "@/common/utils/countryIntlConfig";
const { getI18nPath } = useI18nPath("message.renderer.views.SetupWindow");
const ipcRenderer = window.electron.ipcRenderer;

// 计算属性：根据当前语言获取 vue3-country-intl 配置
const countryIntlConfigData = computed(() => {
  return countryIntlConfig.getConfig();
});

const props = defineProps({
  userInfoObj: {
    type: Object,
    required: true,
  },
});

// 退出登录
const logout = () => {
  ElMessageBox.confirm(getI18nPath("logoutTips"), getI18nPath("tips"), {
    confirmButtonText: getI18nPath("confirm"),
    cancelButtonText: getI18nPath("cancel"),
    type: "warning",
  })
    .then(() => {
      // 通过 IPC 通知主进程执行退出登录
      
      ipcRenderer.send("sendMessageToWindowByName", {
        name: "voice-call",
        data: {
          type: "execute-logout",
        },
      });
      ipcRenderer.send("messageToMain", {
        type: "execute-logout",
      });
      // 关闭设置窗口
      window.close();
    })
    .catch((e) => {
      console.log(e);
    });
};

function copyOrderNumber(val) {
  navigator.clipboard.writeText(val).then(() => {
    createMessage(getI18nPath("copySuccess"));
  });
}

// 绑定手机号
const verifyDialogVisible = ref(false);

// 绑定信息
const bindInfo = ref({
  phoneAccount: '',
  emailAccount: '',
  countryCode: ''
});

// 验证方式信息
const verifyTypeInfo = ref({
  phone: '',
  email: ''
});

// 获取绑定信息
const fetchBindInfo = async () => {
  try {
    const res = await useAsyncData('getAccountBindInfo');
    if (res?.resultCode === 200 || res?.resultCode === '200') {
      const data = res.content || {};
      bindInfo.value = {
        phoneAccount: data.userAccount || '',
        emailAccount: data.email || '',
        countryCode: data.countryCode || ''
      };
    }
  } catch (e) {
    console.error('获取绑定信息失败:', e);
  }
};

onMounted(() => {
  fetchBindInfo();
});

const onBindPhone = async () => {
  bindTarget.value = 'phone';
  if (bindInfo.value.phoneAccount) {
    // 已绑定，修改操作，弹出提示
    await handleBind('为保障账号安全，手机号每30天仅可更新一次');
  } else {
    // 首次绑定，直接进入绑定流程
    await handleBindDirect();
  }
};

const onBindEmail = async () => {
  bindTarget.value = 'email';
  if (bindInfo.value.emailAccount) {
    // 已绑定，修改操作，弹出提示
    await handleBind('为保障账号安全，邮箱每30天仅可更新一次');
  } else {
    // 首次绑定，直接进入绑定流程
    await handleBindDirect();
  }
};

// 合并绑定逻辑
const handleBind = async (confirmText) => {
  try {
    await ElMessageBox.confirm(
      confirmText,
      {
        confirmButtonText: '继续',
        cancelButtonText: '取消',
        center: true,
        showClose: false,
      }
    );

    // 调用 getVerifyType 接口获取验证方式
    const res = await useAsyncData('getVerifyType');
    if (res?.resultCode === 200 || res?.resultCode === '200') {
      const content = res.content || {};
      verifyTypeInfo.value = {
        phone: content.phone || '',
        email: content.email || ''
      };
      verifyDialogVisible.value = true;
    } else {
      createMessage('获取验证方式失败，请稍后重试');
    }
  } catch (e) {
    console.log('用户取消或获取验证方式失败:', e);
  }
};

// 首次绑定，跳过安全提示和验证，直接打开设置弹窗
const handleBindDirect = async () => {
  if (bindTarget.value === 'phone') {
    newPhone.value = '';
    newPhoneCode.value = '';
    newPhoneCodeBtnText.value = '获取验证码';
    newPhoneCodeDisabled.value = false;
    newPhoneCountryCode.value = bindInfo.value.countryCode || '86';
    newPhoneDialogVisible.value = true;
  } else if (bindTarget.value === 'email') {
    newEmail.value = '';
    newEmailCode.value = '';
    newEmailCodeBtnText.value = '获取验证码';
    newEmailCodeDisabled.value = false;
    newEmailDialogVisible.value = true;
  }
};

const onVerifySelect = (type) => {
  verifyDialogVisible.value = false;
  verifyType.value = type;
  verifyCode.value = '';
  codeBtnText.value = '获取验证码';
  codeDisabled.value = false;
  codeVerifyDialogVisible.value = true;
};

// 验证码弹窗（手机/邮箱共用）
const verifyType = ref('phone');
const codeVerifyDialogVisible = ref(false);
const verifyCode = ref('');
const codeDisabled = ref(false);
const codeBtnText = ref('获取验证码');
const verifySessionId = ref('');

// 滑动拼图验证
const slideImages = [verify01, verify02, verify03, verify04];
const showCaptcha = ref(false);
let captchaCallback = null;

// 记录当前绑定目标（phone / email）
const bindTarget = ref('');

// 新邮箱设置弹窗
const newEmailDialogVisible = ref(false);
const newEmail = ref('');
const newEmailCode = ref('');
const newEmailCodeDisabled = ref(false);
const newEmailCodeBtnText = ref('获取验证码');
const newEmailSessionId = ref('');

// 新手机号设置弹窗
const newPhoneDialogVisible = ref(false);
const newPhone = ref('');
const newPhoneCode = ref('');
const newPhoneCodeDisabled = ref(false);
const newPhoneCodeBtnText = ref('获取验证码');
const newPhoneCountryCode = ref('86');
const countryCodePopoverVisible = ref(false);

const handleNewPhoneCountrySelect = (value) => {
  newPhoneCountryCode.value = value;
};

// 修改密码弹窗
const changePasswordDialogVisible = ref(false);
const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const showOldPassword = ref(false);
const showNewPassword = ref(false);
const showConfirmPassword = ref(false);

// 重置密码弹窗
const resetPasswordDialogVisible = ref(false);
const resetNewPassword = ref('');
const resetConfirmPassword = ref('');
const showResetNewPassword = ref(false);
const showResetConfirmPassword = ref(false);
const resetPasswordVerifyType = ref(''); // 记录重置密码的验证方式
const resetPasswordVerifyCode = ref(''); // 记录验证码
const resetPasswordSessionId = ref(''); // 记录邮箱验证的sessionId

const onChangePassword = () => {
  oldPassword.value = '';
  newPassword.value = '';
  confirmPassword.value = '';
  showOldPassword.value = false;
  showNewPassword.value = false;
  showConfirmPassword.value = false;
  changePasswordDialogVisible.value = true;
};

const onSubmitPassword = async () => {
  if (!oldPassword.value) {
    createMessage('请输入原密码');
    return;
  }
  if (!newPassword.value) {
    createMessage('请输入新密码');
    return;
  }
  if (newPassword.value.length < 6) {
    createMessage('密码长度不能少于6位');
    return;
  }
  if (!confirmPassword.value) {
    createMessage('请再次输入新密码');
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    createMessage('两次输入的密码不一致');
    return;
  }

  try {
    const res = await useAsyncData('changePassword', {
      oldPassword: md5(oldPassword.value),
      newPassword: md5(newPassword.value)
    });

    if (res?.resultCode === '200' || res?.resultCode === 200) {
      createMessage('密码修改成功，请重新登录');
      changePasswordDialogVisible.value = false;
      oldPassword.value = '';
      newPassword.value = '';
      confirmPassword.value = '';

      // 延迟1秒后执行退出登录
      setTimeout(() => {
        ipcRenderer.send("sendMessageToWindowByName", {
          name: "voice-call",
          data: {
            type: "execute-logout",
          },
        });
        ipcRenderer.send("messageToMain", {
          type: "execute-logout",
        });
        window.close();
      }, 1000);
    } else if (res?.resultNewCode === 'ER652') {
      createMessage('旧密码错误');
    } else {
      createMessage(res?.resultMsg || '修改密码失败，请稍后重试');
    }
  } catch (e) {
    console.error('修改密码失败:', e);
    createMessage('修改密码失败，请稍后重试');
  }
};

const onForgetPasswordByPhone = () => {
  // 关闭修改密码弹窗
  changePasswordDialogVisible.value = false;

  // 检查是否绑定了手机号
  if (!bindInfo.value.phoneAccount) {
    createMessage('您还未绑定手机号，无法通过手机号验证重置密码');
    return;
  }

  // 设置为手机验证模式，并打开验证码弹窗
  bindTarget.value = 'resetPassword';
  verifyType.value = 'phone';
  verifyCode.value = '';
  codeBtnText.value = '获取验证码';
  codeDisabled.value = false;
  codeVerifyDialogVisible.value = true;
};

const onForgetPasswordByEmail = () => {
  // 关闭修改密码弹窗
  changePasswordDialogVisible.value = false;

  // 检查是否绑定了邮箱
  if (!bindInfo.value.emailAccount) {
    createMessage('您还未绑定邮箱，无法通过邮箱验证重置密码');
    return;
  }

  // 设置为邮箱验证模式，并打开验证码弹窗
  bindTarget.value = 'resetPassword';
  verifyType.value = 'email';
  verifyCode.value = '';
  codeBtnText.value = '获取验证码';
  codeDisabled.value = false;
  codeVerifyDialogVisible.value = true;
};

const onSubmitResetPassword = async () => {
  if (!resetNewPassword.value) {
    createMessage('请输入新密码');
    return;
  }
  if (resetNewPassword.value.length < 6) {
    createMessage('密码长度不能少于6位');
    return;
  }
  if (!resetConfirmPassword.value) {
    createMessage('请再次输入新密码');
    return;
  }
  if (resetNewPassword.value !== resetConfirmPassword.value) {
    createMessage('两次输入的密码不一致');
    return;
  }

  try {
    let res;
    if (resetPasswordVerifyType.value === 'email') {
      // 通过邮箱重置密码
      res = await useAsyncData('resetPasswordByEmail', {
        email: bindInfo.value.emailAccount,
        userPassWord: md5(resetNewPassword.value),
        code: resetPasswordVerifyCode.value,
        requestSessionId: resetPasswordSessionId.value,
        type: 'changePassword'
      });
    } else {
      // 通过手机号重置密码
      res = await useAsyncData('resetPasswordByPhone', {
        countryCode: bindInfo.value.countryCode,
        userAccount: displacementEncrypt(String(bindInfo.value.phoneAccount)),
        userPassWord: md5(resetNewPassword.value),
        smsCode: resetPasswordVerifyCode.value,
      });
    }

    if (res?.resultCode === '200' || res?.resultCode === 200) {
      createMessage('密码重置成功，请重新登录');
      resetPasswordDialogVisible.value = false;
      resetNewPassword.value = '';
      resetConfirmPassword.value = '';

      // 保存登录类型和账号信息到 localStorage，以便登录页面恢复
      if (resetPasswordVerifyType.value === 'email') {
        localStorage.setItem('lastLoginType', '1'); // 邮箱登录
        localStorage.setItem('lastLoginAccount', bindInfo.value.emailAccount);
      } else {
        localStorage.setItem('lastLoginType', '0'); // 手机号登录
        localStorage.setItem('lastLoginAccount', bindInfo.value.phoneAccount);
        localStorage.setItem('phoneNumber', bindInfo.value.phoneAccount);
        localStorage.setItem('countryCode', bindInfo.value.countryCode);
      }

      // 延迟1秒后执行退出登录
      setTimeout(() => {
        ipcRenderer.send("sendMessageToWindowByName", {
          name: "voice-call",
          data: {
            type: "execute-logout",
          },
        });
        ipcRenderer.send("messageToMain", {
          type: "execute-logout",
        });
        window.close();
      }, 1000);
    } else {
      createMessage(res?.resultMsg || '重置密码失败，请稍后重试');
    }
  } catch (e) {
    console.error('重置密码失败:', e);
    createMessage('重置密码失败，请稍后重试');
  }
};

// 根据是否已绑定邮箱决定 type
const emailActionType = computed(() => bindInfo.value.emailAccount ? 'changeBind' : 'setEmail');

// 手机号脱敏显示
const maskedPhone = computed(() => {
  const phone = verifyTypeInfo.value.phone || bindInfo.value.phoneAccount || '';
  const countryCode = bindInfo.value.countryCode || '';
  if (phone.length >= 7) {
    return `+${countryCode} ${phone.substring(0, 3)}****${phone.substring(phone.length - 4)}`;
  }
  return phone ? `+${countryCode} ${phone}` : '';
});

// 邮箱脱敏显示
const maskedEmail = computed(() => {
  const email = verifyTypeInfo.value.email || bindInfo.value.emailAccount || '';
  const atIndex = email.indexOf('@');
  if (atIndex > 3) {
    return email.substring(0, 3) + '****' + email.substring(atIndex - 4, atIndex) + email.substring(atIndex);
  }
  return email;
});

const getVerifyCode = () => {
  if (codeDisabled.value) return;
  captchaCallback = sendVerifyCode;
  showCaptcha.value = true;
};

const onCaptchaSuccess = () => {
  showCaptcha.value = false;
  if (captchaCallback) {
    captchaCallback();
    captchaCallback = null;
  }
};

const onCaptchaFail = () => {
  createMessage('验证失败，请重试');
};

const sendVerifyCode = async () => {
  if (codeDisabled.value) return;

  try {
    if (verifyType.value === 'phone') {
      // 发送手机验证码
      const phone = verifyTypeInfo.value.phone || bindInfo.value.phoneAccount;
      const countryCode = bindInfo.value.countryCode;
      if (!phone) {
        createMessage('手机号不存在');
        return;
      }

      const res = await useAsyncData('userSendSmsCodeByChainless', {
        type: 4,
        countryCode: countryCode,
        phone: displacementEncrypt(phone)
      });

      if (res?.resultCode === 'ER558') {
        createMessage('请勿频繁获取验证码');
        return;
      } else if (res?.resultCode !== '200' && res?.resultCode !== 200) {
        createMessage('发送验证码失败');
        return;
      }
      createMessage('验证码已发送');
    } else if (verifyType.value === 'email') {
      // 发送邮箱验证码
      const email = verifyTypeInfo.value.email || bindInfo.value.emailAccount;
      if (!email) {
        createMessage('邮箱不存在');
        return;
      }

      verifySessionId.value = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
      const res = await useAsyncData('sendEmailCode', {
        email: email,
        type: bindTarget.value === 'resetPassword' ? 'changePassword' : 'changeBind',
        requestSessionId: verifySessionId.value
      });

      if (res?.resultCode === 'ER558') {
        createMessage('请勿频繁获取验证码');
        return;
      } else if (res?.resultCode !== '200' && res?.resultCode !== 200) {
        createMessage('发送验证码失败');
        return;
      }
      createMessage('验证码已发送');
    }

    // 开始倒计时
    codeDisabled.value = true;
    let second = 60;
    codeBtnText.value = `${second}s`;
    const t = setInterval(() => {
      second--;
      if (second <= 0) {
        codeBtnText.value = '重新发送';
        codeDisabled.value = false;
        clearInterval(t);
      } else {
        codeBtnText.value = `${second}s`;
      }
    }, 1000);
  } catch (e) {
    console.error('发送验证码失败:', e);
    createMessage('发送验证码失败');
  }
};

const onVerifyNext = async () => {
  if (!verifyCode.value || verifyCode.value.length !== 6) {
    createMessage('请输入6位验证码');
    return;
  }

  try {
    const isPhone = verifyType.value === 'phone';
    const rawAccount = isPhone
      ? (verifyTypeInfo.value.phone || bindInfo.value.phoneAccount)
      : (verifyTypeInfo.value.email || bindInfo.value.emailAccount);

    let res;
    if (isPhone) {
      // 手机验证码校验
      const params = {
        countryCode: bindInfo.value.countryCode,
        userName: displacementEncrypt(rawAccount),
        smsCode: verifyCode.value
      };
      res = await useAsyncData('checkVerificationCode', params);
    } else {
      // 邮箱验证码校验
      const params = {
        email: rawAccount,
        code: verifyCode.value,
        requestSessionId: verifySessionId.value,
        type: bindTarget.value === 'resetPassword' ? 'changePassword' : 'changeBind'
      };
      res = await useAsyncData('checkEmailCode', params);
    }

    if (res?.resultCode === '200' || res?.resultCode === 200) {
      // 校验通过，关闭验证码弹窗，打开对应的新设置弹窗
      codeVerifyDialogVisible.value = false;
      if (bindTarget.value === 'email') {
        newEmail.value = '';
        newEmailCode.value = '';
        newEmailCodeBtnText.value = '获取验证码';
        newEmailCodeDisabled.value = false;
        newEmailDialogVisible.value = true;
      } else if (bindTarget.value === 'phone') {
        newPhone.value = '';
        newPhoneCode.value = '';
        newPhoneCodeBtnText.value = '获取验证码';
        newPhoneCodeDisabled.value = false;
        newPhoneCountryCode.value = bindInfo.value.countryCode || '86';
        newPhoneDialogVisible.value = true;
      } else if (bindTarget.value === 'resetPassword') {
        // 重置密码：验证通过后，打开重置密码弹窗
        resetNewPassword.value = '';
        resetConfirmPassword.value = '';
        showResetNewPassword.value = false;
        showResetConfirmPassword.value = false;
        // 保存验证方式、验证码和sessionId
        resetPasswordVerifyType.value = verifyType.value;
        resetPasswordVerifyCode.value = verifyCode.value;
        if (verifyType.value === 'email') {
          resetPasswordSessionId.value = verifySessionId.value;
        }
        resetPasswordDialogVisible.value = true;
      }
    } else {
      createMessage(res?.resultMsg || '验证码校验失败');
    }
  } catch (e) {
    console.error('验证码校验失败:', e);
    createMessage('验证码校验失败，请稍后重试');
  }
};

const getNewEmailCode = () => {
  if (newEmailCodeDisabled.value) return;
  if (!newEmail.value) {
    createMessage('请输入邮箱地址');
    return;
  }
  captchaCallback = sendNewEmailCode;
  showCaptcha.value = true;
};

const sendNewEmailCode = async () => {
  // 生成 requestSessionId
  newEmailSessionId.value = `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  const res = await useAsyncData('sendEmailCode', {
    email: newEmail.value,
    type: emailActionType.value,
    requestSessionId: newEmailSessionId.value
  });

  if (res?.resultCode === 'ER558') {
    createMessage('请勿频繁获取验证码');
    return;
  } else if (res?.resultCode === '200' || res?.resultCode === 200) {
    createMessage('验证码已发送');
  } else {
    createMessage('发送验证码失败');
    return;
  }

  // 开始倒计时
  newEmailCodeDisabled.value = true;
  let second = 60;
  newEmailCodeBtnText.value = `${second}s`;
  const t = setInterval(() => {
    second--;
    if (second <= 0) {
      newEmailCodeBtnText.value = '重新发送';
      newEmailCodeDisabled.value = false;
      clearInterval(t);
    } else {
      newEmailCodeBtnText.value = `${second}s`;
    }
  }, 1000);
};

const onSubmitNewEmail = async () => {
  if (!newEmail.value) {
    createMessage('请输入邮箱地址');
    return;
  }
  if (!newEmailCode.value || newEmailCode.value.length !== 6) {
    createMessage('请输入6位验证码');
    return;
  }
  try {
    const res = await useAsyncData('changeBind', {
      account: newEmail.value,
      code: newEmailCode.value,
      verifyType: 2,
      requestSessionId: newEmailSessionId.value,
      type: 'changeBind'
    });
    if (res?.resultCode === '200' || res?.resultCode === 200) {
      createMessage('邮箱修改成功，请重新登录');
      newEmailDialogVisible.value = false;

      // 延迟1秒后执行退出登录
      setTimeout(() => {
        ipcRenderer.send("sendMessageToWindowByName", {
          name: "voice-call",
          data: {
            type: "execute-logout",
          },
        });
        ipcRenderer.send("messageToMain", {
          type: "execute-logout",
        });
        window.close();
      }, 1000);
    } else if (res?.resultCode === 'ER676' || res?.resultNewCode === 'ER676') {
      createMessage('该邮箱已被绑定');
    } else if (res?.resultCode === '407' || res?.resultCode === 407) {
      createMessage('短信验证码错误');
    } else {
      createMessage(res?.resultMsg || '修改失败，请稍后重试');
    }
  } catch (e) {
    console.error('修改邮箱失败:', e);
    createMessage('修改失败，请稍后重试');
  }
};

const getNewPhoneCode = () => {
  if (newPhoneCodeDisabled.value) return;
  if (!newPhone.value) {
    createMessage('请输入手机号');
    return;
  }
  captchaCallback = sendNewPhoneCode;
  showCaptcha.value = true;
};

const sendNewPhoneCode = async () => {
  const res = await useAsyncData('userSendSmsCodeByChainless', {
    type: 4,
    countryCode: newPhoneCountryCode.value,
    phone: displacementEncrypt(newPhone.value)
  });

  if (res?.resultCode === 'ER558') {
    createMessage('请勿频繁获取验证码');
    return;
  } else if (res?.resultCode === '200' || res?.resultCode === 200) {
    createMessage('验证码已发送');
  } else {
    createMessage('发送验证码失败');
    return;
  }

  newPhoneCodeDisabled.value = true;
  let second = 60;
  newPhoneCodeBtnText.value = `${second}s`;
  const t = setInterval(() => {
    second--;
    if (second <= 0) {
      newPhoneCodeBtnText.value = '重新发送';
      newPhoneCodeDisabled.value = false;
      clearInterval(t);
    } else {
      newPhoneCodeBtnText.value = `${second}s`;
    }
  }, 1000);
};

const onSubmitNewPhone = async () => {
  if (!newPhone.value) {
    createMessage('请输入手机号');
    return;
  }
  if (!newPhoneCode.value || newPhoneCode.value.length !== 6) {
    createMessage('请输入6位验证码');
    return;
  }
  try {
    const res = await useAsyncData('changeBind', {
      account: displacementEncrypt(newPhone.value),
      code: newPhoneCode.value,
      verifyType: 1,
      countryCode: newPhoneCountryCode.value
    });
    if (res?.resultCode === '200' || res?.resultCode === 200) {
      createMessage('手机号修改成功，请重新登录');
      newPhoneDialogVisible.value = false;

      // 延迟1秒后执行退出登录
      setTimeout(() => {
        ipcRenderer.send("sendMessageToWindowByName", {
          name: "voice-call",
          data: {
            type: "execute-logout",
          },
        });
        ipcRenderer.send("messageToMain", {
          type: "execute-logout",
        });
        window.close();
      }, 1000);
    } else if (res?.resultCode === 'ER675' || res?.resultNewCode === 'ER675') {
      createMessage('手机号已被绑定');
    } else if (res?.resultCode === '407' || res?.resultCode === 407) {
      createMessage('短信验证码错误');
    } else {
      createMessage(res?.resultMsg || '修改失败，请稍后重试');
    }
  } catch (e) {
    console.error('修改手机号失败:', e);
    createMessage('修改失败，请稍后重试');
  }
};

// 问题反馈弹窗
const dialogQuestionVisible = ref(false);
const question = ref('');
const fileUrl = ref('');
const questionFeedbackLoading = ref(false);

const openQuestionDialog = () => {
  dialogQuestionVisible.value = true;
  question.value = '';
  getLogFileUrl();
};

const getLogFileUrl = async () => {
  const res = await ipcRenderer.invoke('upload-log-file');
  fileUrl.value = res;
};

const submitQuestion = async () => {
  questionFeedbackLoading.value = true;
  if (!fileUrl.value) {
    await getLogFileUrl();
  }

  // 在提交时过滤内容
  const filteredContent = question.value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();

  useAsyncData('questionFeedback', {
    feedbackContent: filteredContent,
    fileUrl: fileUrl.value
  }).then(res => {
    if (res.resultCode == 200) {
      createMessage(getI18nPath('questionFeedbackSuccess'));
      dialogQuestionVisible.value = false;
    } else {
      if (res?.resultCode == 'E001') {
        createMessage(getI18nPath('questionFeedbackFailed') + getI18nPath('operationTooFrequent'));
      } else {
        createMessage(getI18nPath('questionFeedbackFailed'));
      }
    }
  }).finally(() => {
    questionFeedbackLoading.value = false;
  });
};

const handleCloseQuestionDialog = () => {
  question.value = '';
  fileUrl.value = '';
  questionFeedbackLoading.value = false;
};
</script>

<style scoped lang="less">
.tab-content {
  padding: 20px;
}

.user-card {
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }

  .user-avatar {
    width: 48px;
    height: 48px;
    border-radius: 8px;
    margin-right: 12px;
  }

  .user-info {
    flex: 1;
    min-width: 0;

    .user-name {
      font-size: 16px;
      font-weight: 500;
      color: #333;
      margin-bottom: 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      padding-bottom: 1px;
    }

    .user-id {
      font-size: 12px;
      color: #999;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      padding-bottom: 3px;

      .copy-icon {
        font-size: 14px;
        cursor: pointer;
        opacity: 0.6;
        transition: all 0.2s;
        flex-shrink: 0;

        &:hover {
          opacity: 1;
          color: #1890ff;
        }
      }
    }
  }
}

.email-Phone{
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 12px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: all 0.2s;
  cursor: pointer;
    &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
}
.change-pwd{
    padding: 20px;
    border-bottom: 1px solid #f0f0f0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 20px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: all 0.2s;
    cursor: pointer;
      &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
}
.Phone{
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title{
  color: #000;
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
}
.status{
  color: #9D9D9D;
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
  }
.line{
  height: 1px;
  background: #f0f0f0;
  margin: 20px 0;
}
.tips{
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.goBinding{
  color: #000;
  cursor: pointer;
  background: #eaeaea;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  min-width: 40px;
  text-align:  center;
}
.sidebar-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;

  .logout-btn {
    width: 100%;
    justify-content: center;
    font-size: 12px;
    background: #efefef;
    border-radius: 4px;
    border: none;
    color: #000;
  }
}

.verify-dialog {
  :deep(.el-dialog__header) {
    display: none;
  }
  :deep(.el-dialog__body) {
    padding: 30px;
  }
}

.verify-content {
  padding: 10px;
  .verify-title {
    font-size: 18px;
    font-weight: 600;
    color: #000;
    margin-bottom: 24px;
    text-align:  center;
  }

  .verify-option {
    display: flex;
    align-items: center;
    padding: 16px 20px;
    background: #f5f5f5;
    border: none;
    border-radius: 12px;
    margin-bottom: 16px;
    cursor: pointer;
    transition: all 0.2s;
    font-size: 16px;
    color: #000;

    &:hover {
      background: #ebebeb;
    }

    .verify-icon {
      display: flex;
      align-items: center;
      margin-right: 16px;
    }
  }

  .verify-tips {
    margin-top: 16px;
    font-size: 14px;
    color: #999;
    margin-bottom: 15px;

    .contact-link {
      color: #3D8AF5;
      cursor: pointer;
    }
  }
}

.phone-verify-content {
  text-align: center;


  .verify-title {
    font-size: 20px;
    font-weight: 600;
    color: #191919;
    margin-bottom: 16px;
  }

  .phone-verify-desc {
    color: #000;
    text-align: left;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    width: 82%;
    margin: 0 auto;
     margin-bottom: 24px;

    .phone-number {
      color: #3D8AF5;
      font-weight: 500;
    }
  }

  .code-input-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 24px;

    .code-input {
      flex: 1;
      height: 40px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      padding: 0 12px;
      font-size: 14px;
      outline: none;

      &:focus {
        border-color: #3D8AF5;
      }
    }

    .get-code-btn {
      white-space: nowrap;
      padding: 0 16px;
      height: 40px;
      background: #3D8AF5;
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      cursor: pointer;

      &:disabled {
        background: #a0c4f5;
        cursor: not-allowed;
      }
    }
  }

  .next-step-btn {
    width: 200px;
    height: 42px;
    background: #3D8AF5;
    color: #fff;
    border: none;
    border-radius: 12px;
    font-size: 16px;
    cursor: pointer;
    margin-bottom: 15px;
  }

  .verify-tips {
    font-size: 14px;
    color: #999;
    text-align: center;

    .contact-link {
      color: #3D8AF5;
      cursor: pointer;

      &:hover {
        color: #2d7ae5;
      }
    }
  }
}

.new-email-content {
  text-align: center;

  .verify-title {
    font-size: 20px;
    font-weight: 600;
    color: #191919;
    margin-bottom: 12px;
  }

  .new-email-desc {
    color: #666;
    font-size: 14px;
    margin-bottom: 24px;
  }

  .new-email-input-wrapper {
    margin-bottom: 16px;

    .new-email-input {
      width: 100%;
      height: 44px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      padding: 0 12px;
      font-size: 14px;
      outline: none;
      box-sizing: border-box;
      background: #f5f5f5;

      &:focus {
        border-color: #3D8AF5;
        background: #fff;
      }
    }
  }

  .phone-input-with-country {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;

    .country-code-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 44px;
      padding: 0 12px;
      background: #f5f5f5;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      font-size: 14px;
      cursor: pointer;
      white-space: nowrap;
      outline: none;

      &:hover {
        background: #ebebeb;
      }

      .el-icon {
        font-size: 12px;
      }
    }

    .phone-input {
      flex: 1;
      height: 44px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      padding: 0 12px;
      font-size: 14px;
      outline: none;
      background: #f5f5f5;

      &:focus {
        border-color: #3D8AF5;
        background: #fff;
      }
    }
  }

  .code-input-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 24px;

    .code-input {
      flex: 1;
      height: 44px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      padding: 0 12px;
      font-size: 14px;
      outline: none;
      background: #f5f5f5;

      &:focus {
        border-color: #3D8AF5;
        background: #fff;
      }
    }

    .get-code-btn {
      white-space: nowrap;
      padding: 0 16px;
      height: 44px;
      background: #3D8AF5;
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      cursor: pointer;

      &:disabled {
        background: #a0c4f5;
        cursor: not-allowed;
      }
    }
  }

  .next-step-btn {
    width: 200px;
    height: 42px;
    background: #3D8AF5;
    color: #fff;
    border: none;
    border-radius: 12px;
    font-size: 16px;
    cursor: pointer;
    margin-bottom: 15px;
  }
}

.change-password-content {
  text-align: center;
  padding: 20px;

  .verify-title {
    font-size: 20px;
    font-weight: 600;
    color: #191919;
    margin-bottom: 16px;
  }

  .password-tips {
    color: #666;
    font-size: 14px;
    line-height: 1.6;
    margin-bottom: 24px;
    text-align: left;
  }

  .password-input-wrapper {
    margin-bottom: 16px;
    position: relative;

    .password-input {
      width: 100%;
      height: 44px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      padding: 0 40px 0 12px;
      font-size: 14px;
      outline: none;
      box-sizing: border-box;
      background: #f5f5f5;

      &:focus {
        border-color: #3D8AF5;
        background: #fff;
      }
    }

    .password-toggle-icon {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      font-size: 18px;
      color: #999;
      cursor: pointer;

      &:hover {
        color: #666;
      }
    }
  }

  .submit-password-btn {
    width: 100%;
    height: 44px;
    background: #3D8AF5;
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 16px;
    cursor: pointer;
    margin-bottom: 16px;

    &:hover {
      background: #2d7ae5;
    }
  }

  .forget-password-tips {
    color: #666;
    font-size: 14px;
    text-align: center;

    .link-text {
      color: #3D8AF5;
      cursor: pointer;

      &:hover {
        color: #2d7ae5;
      }
    }
  }
}

:deep(.no-close-style) .el-dialog__headerbtn {
  position: absolute !important;
  top: 8px !important;
  right: 12px !important;
  z-index: 2 !important;
  width: 36px !important;
  height: 36px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 0 !important;
  margin: 0 !important;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  cursor: pointer !important;
}
:deep(.no-close-style) .el-dialog__headerbtn .el-dialog__close {
  font-size: 18px !important;
  color: #909399 !important;
}
:deep(.no-close-style) .el-dialog__headerbtn:hover .el-dialog__close {
  color: #606266 !important;
}

.question-btn {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.question-title {
  margin-bottom: 10px;
}

.tips {
  display: block;
  margin: 10px 0;
  line-height: 16px;
}

</style>

<style lang="less">
// 全局样式，确保国家区号选择器弹出层在对话框之上
.country-code-popover-in-dialog {
  z-index: 9999 !important;
}
</style>
