<template>
  <div class="friendBox">
    <!-- 个人资料 -->
    <el-dialog
      class="add-friend-dialog"
      style="border-radius: 10px; width: 500px"
      :model-value="editProfileShow"
      :title="getI18nPath('editProfileTittle')"
      center
      @close="cancelAddFriend"
      :close-on-click-modal="false"
      :show-close="false"
      :append-to-body="true"
    >
      <template #title>
        <div class="add-friend-dialog-header">
          <span>{{ getI18nPath('editProfileTittle') }}</span>
          <div @click="editClcik">{{ !editClcikShow ? getI18nPath('edit') : getI18nPath('cancel') }}</div>
        </div>
      </template>
      <div class="editContent">
        <div class="editContent_item">
          <div class="editContent_item_left">{{ getI18nPath('avatar') }}</div>
          <div class="editContent_item_right">
            <el-upload
              :file-list="imgList"
              accept="image/*"
              :action="uploadUrl"
              list-type="picture-card"
              :on-success="handleSuccess"
              :limit="1"
              style="width: 70px; height: 70px"
              :before-upload="beforeUpload"
              @remove="handleRemove"
              :disabled="!editClcikShow"
            >
              <el-icon class="avatar-uploader-icon"><Plus /></el-icon>
            </el-upload>
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">{{ getI18nPath('name') }}</div>
          <div class="editContent_item_right" v-if="!userNickFocus">
            {{ userInfo.userNick }}
            <span class="noAdd" v-if="!userInfo.userNick">{{ getI18nPath('notAddYet') }}</span>
          </div>
          <div class="editContent_item_right" v-else>
            <el-input
              v-model="userInfo.userNick"
              style="width: 240px"
              :placeholder="getI18nPath('input')"
              ref="userNickInput"
            />
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">ID</div>
          <div
            class="editContent_item_right"
            @click="copyTost(userInfo.userName)"
            style="cursor: pointer"
          >
            {{ userInfo.userName }}
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">{{ getI18nPath('sex') }}</div>
          <div class="editContent_item_right" v-if="!userSexFocus">
            {{
              userInfo.userSex == 0 ? getI18nPath('woman') : userInfo.userSex == 1 ? getI18nPath('man') : ""
            }}
            <span class="noAdd" v-if="userInfo.userSex == -1">{{ getI18nPath('secret') }}</span>
          </div>
          <div class="editContent_item_right" v-else>
            <!-- <el-input v-model="userInfo.userSex" style="width: 240px" placeholder="请输入" @blur="lostBulr('2')" /> -->
            <el-select
              v-model="userInfo.userSex"
              placeholder="Select"
              size="large"
              style="width: 240px"
              ref="userSexInput"
            >
              <el-option :label="getI18nPath('man')" :value="Number(1)" />
              <el-option :label="getI18nPath('woman')" :value="Number(0)" />
              <el-option :label="getI18nPath('secret')" :value="Number(-1)" />
            </el-select>
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">{{ getI18nPath('email') }}</div>
          <div class="editContent_item_right" v-if="!emailFocus">
            <span> {{ userInfo.email }}</span>
            <span class="noAdd" v-if="!userInfo.email">{{ getI18nPath('notAddYet') }}</span>
          </div>
          <div class="editContent_item_right" v-else>
            <el-input
              v-model="userInfo.email"
              style="width: 240px"
              :placeholder="getI18nPath('inputEmail')"
              ref="emailInput"
            />
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">{{ getI18nPath('sign') }}</div>
          <div class="editContent_item_right" v-if="!userSignFocus">
            <span> {{ userInfo.userSign }}</span>
            <span class="noAdd" v-if="!userInfo.userSign">{{ getI18nPath('notAddYetEmail') }}</span>
          </div>
          <div class="editContent_item_right" v-else>
            <el-input
              v-model="userInfo.userSign"
              style="width: 240px"
              :placeholder="getI18nPath('input')"
              ref="userSignInput"
              maxlength="32"
            />
          </div>
        </div>
        <div class="relatedAccounts">{{ getI18nPath('linkedAccount') }}</div>
        <div class="editContent_item">
          <div class="editContent_item_left">Facebook</div>
          <div class="editContent_item_right" v-if="!facebookFocus">
            <span> {{ userInfo.facebook }}</span>
            <span class="noAdd" v-if="!userInfo.facebook">{{ getI18nPath('notAddYetEmail') }}</span>
          </div>
          <div class="editContent_item_right" v-else>
            <el-input
              v-model="userInfo.facebook"
              style="width: 240px"
              :placeholder="getI18nPath('inputEmail')"
              ref="facebookInput"
              @blur="handleFacebookBlur"
            />
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">X</div>
          <div class="editContent_item_right" v-if="!twitterFocus">
            <span> {{ userInfo.twitter }}</span>
            <span class="noAdd" v-if="!userInfo.twitter">{{ getI18nPath('notAddYetEmail') }}</span>
          </div>
          <div class="editContent_item_right" v-else>
            <el-input
              v-model="userInfo.twitter"
              style="width: 240px"
              :placeholder="getI18nPath('inputEmail')"
              ref="twitterInput"
              @blur="handleTwitterBlur"
            />
          </div>
        </div>
        <div class="editContent_item">
          <div class="editContent_item_left">{{ getI18nPath('chainlessId') }}</div>
          <div class="editContent_item_right">
            <span
              v-if="userInfo.tpUserId"
              @click="copyTost(displacementDecrypt(userInfo.tpUserId))"
            >
              {{ displacementDecrypt(userInfo.tpUserId) }}</span
            >
            <!-- <span class="noAdd" v-if="!userInfo.tpUserId">暂未添加</span> -->
            <!-- <a
              href="https://eco.chainless.top/download?code=861891016669DQ"
              class="aClass"
              v-if="!userInfo.tpUserId"
              target="_blank"
              >未绑定无链ID 去绑定</a
            > -->
            <span @click="goBlank" class="aClass" v-if="!userInfo.tpUserId"
              >{{ getI18nPath('notBindingCidTips') }}</span
            >
          </div>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="cancelAddFriend" :loading="loading">{{ getI18nPath('cancel') }}</el-button>
        <el-button type="primary" @click="submit" :loading="loading" :disabled="!facebookValid || !twitterValid"
          >{{ getI18nPath('confirm') }}</el-button
        >
      </span>
    </el-dialog>
  </div>
</template>
<!-- 编辑个人资料 -->
<script setup>
import { ref, nextTick, onMounted } from "vue";
import { useAsyncData } from "@/api";
import { getState, setState } from "@/store";
import { ElMessage, ElMessageBox } from "element-plus";
import { displacementDecrypt } from "@/common/utils/encrypt";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);

const props = defineProps({
  editProfileShow: {
    type: Boolean,
    default: false,
  },
});
// 获取用户个人信息
const userInfo = ref({});
const imgList = ref([]);
async function getUserInfo() {
  const global = await getState();
  userInfo.value = Object.assign({}, global.userInfo);
  // userInfo.value.tpUserId = displacementDecrypt(userInfo.value.tpUserId)
  imgList.value.push({ url: userInfo.value.userHeadUrl });
}
getUserInfo();

const baseUrl = ref('');

const emit = defineEmits(["update:modelValue", "getInfo"]);
const cancelAddFriend = async () => {
  emit("update:editProfileShow", false);
};

const userNickFocus = ref(false);
const userSexFocus = ref(false);
const emailFocus = ref(false);
const userSignFocus = ref(false);
const facebookFocus = ref(false);
const twitterFocus = ref(false);

// 校验状态跟踪
const facebookValid = ref(true);
const twitterValid = ref(true);

// 通用闪烁函数
const triggerShake = (inputRef) => {
  if (inputRef.value) {
    inputRef.value.$el.classList.add('shake-animation');
    setTimeout(() => {
      inputRef.value.$el.classList.remove('shake-animation');
    }, 600);
  }
};

const userNickInput = ref(null);
const userSexInput = ref(null);
const userSignInput = ref(null);
const facebookInput = ref(null);
const twitterInput = ref(null);
const emailInput = ref(null);

// Facebook 失去焦点处理函数
const handleFacebookBlur = () => {
  const value = userInfo.value.facebook;
  
  if (!value) {
    facebookValid.value = true; // 空值认为是有效的
    // facebookFocus.value = false; // 注释掉，让输入框保持显示
    return;
  }
  
  // 1. 不允许空格
  if (/\s/.test(value)) {
    ElMessage.error('Facebook账号不能包含空格');
    facebookValid.value = false;
    triggerShake(facebookInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 2. 不允许URL（检查是否包含 http://, https://, www. 等）
  if (/(https?:\/\/|www\.|\.com|\.net|\.org|\.edu)/i.test(value)) {
    ElMessage.error('Facebook账号不能是URL格式');
    facebookValid.value = false;
    triggerShake(facebookInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 3. 只允许数字和字母
  if (!/^[a-zA-Z0-9]+$/.test(value)) {
    ElMessage.error('Facebook账号只能包含字母和数字');
    facebookValid.value = false;
    triggerShake(facebookInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 4. 长度限制
  if (value.length < 3 || value.length > 50) {
    ElMessage.error('Facebook账号长度应在3-50个字符之间');
    facebookValid.value = false;
    triggerShake(facebookInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 校验通过
  facebookValid.value = true;
  // facebookFocus.value = false; // 注释掉，让输入框保持显示
};

// Twitter 失去焦点处理函数
const handleTwitterBlur = () => {
  const value = userInfo.value.twitter;
  
  if (!value) {
    twitterValid.value = true; // 空值认为是有效的
    // twitterFocus.value = false; // 注释掉，让输入框保持显示
    return;
  }
  
  // 1. 不允许空格
  if (/\s/.test(value)) {
    ElMessage.error('Twitter账号不能包含空格');
    twitterValid.value = false;
    triggerShake(twitterInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 2. 不允许 @
  if (value.includes('@')) {
    ElMessage.error('Twitter账号不能包含@符号');
    twitterValid.value = false;
    triggerShake(twitterInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 3. 只允许字母、数字、下划线
  if (!/^[a-zA-Z0-9_]+$/.test(value)) {
    ElMessage.error('Twitter账号只能包含字母、数字和下划线');
    twitterValid.value = false;
    triggerShake(twitterInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 4. 长度限制
  if (value.length < 1 || value.length > 50) {
    ElMessage.error('Twitter账号长度应在1-50个字符之间');
    twitterValid.value = false;
    triggerShake(twitterInput); // 触发闪烁
    // 不清空内容，保持编辑状态让用户修改
    return;
  }
  
  // 校验通过
  twitterValid.value = true;
  // twitterFocus.value = false; // 注释掉，让输入框保持显示
};

const goBlank = () => {
  ElMessageBox.confirm(
    getI18nPath('notBindingCidTips'),
    getI18nPath('tips'),
    {
      confirmButtonText: getI18nPath('confirm'),
      cancelButtonText: getI18nPath('cancel'),
    }
  )
    .then(async () => {
      await window.api.openExternal(
        "https://eco.chainless.top/download?code=861891016669DQ"
      );
    })
    .catch(() => {});
};
// 编辑状态
const editClcikShow = ref(false);
const editClcik = () => {
  editClcikShow.value = !editClcikShow.value;
  userNickFocus.value = !userNickFocus.value;
  emailFocus.value = !emailFocus.value;
  userSignFocus.value = !userSignFocus.value;
  userSexFocus.value = !userSexFocus.value;
  facebookFocus.value = !facebookFocus.value;
  twitterFocus.value = !twitterFocus.value;
  // nextTick(() => {
  //   userNickInput.value.focus(); // 在获取焦点后调用 focus()
  // });
};
function beforeUpload(file) {
  const isImage = file.type.startsWith("image/"); // 检查文件类型
  const isLt3M = file.size / 1024 / 1024 < 3; // 检查文件大小

  if (!isImage) {
    ElMessage.error(getI18nPath('uploadImageFormat'));
  }
  if (!isLt3M) {
    ElMessage.error(getI18nPath('uploadImageSize'));
  }
  return isImage && isLt3M; // 返回 true 允许上传，返回 false 阻止上传
}
const getFocus = (num) => {
  switch (num) {
    case "1":
      userNickFocus.value = true;
      nextTick(() => {
        userNickInput.value.focus(); // 在获取焦点后调用 focus()
      });
      break;
    case "2":
      userSexFocus.value = true;
      break;
    case "3":
      emailFocus.value = true;
      nextTick(() => {
        emailInput.value.focus(); // 在获取焦点后调用 focus()
      });
      break;
    case "4":
      userSignFocus.value = true;
      nextTick(() => {
        userSignInput.value.focus(); // 在获取焦点后调用 focus()
      });
      break;
    case "5":
      facebookFocus.value = true;
      nextTick(() => {
        facebookInput.value.focus(); // 在获取焦点后调用 focus()
      });
      break;
    case "6":
      twitterFocus.value = true;
      nextTick(() => {
        twitterInput.value.focus(); // 在获取焦点后调用 focus()
      });
      break;
    default:
      break;
  }
};

const lostBulr = async (num) => {
  switch (num) {
    case "1":
      userNickFocus.value = false;
      break;
    case "2":
      userSexFocus.value = false;
      break;
    case "3":
      const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (userInfo.value.email) {
        if (!emailPattern.test(userInfo.value.email)) {
          ElMessage.error(getI18nPath('emailTips'));
          userInfo.value.email = "";
          emailFocus.value = false;
        }
        emailFocus.value = false;
      } else {
        emailFocus.value = false;
      }
      break;
    case "4":
      userSignFocus.value = false;
      break;
    case "5":
      // Facebook 校验已在 @blur 事件中处理
      facebookFocus.value = false;
      break;
    case "6":
      twitterFocus.value = false;
      break;
    default:
      break;
  }
};
const handleSuccess = async (response) => {
  imgList.value.push({
    url: response.content.headUrl,
  });
};
const handleRemove = (res) => {
  imgList.value = [];
};
const copyTost = (val) => {
  navigator.clipboard.writeText(val).then(() => {
    ElMessage({
      type: "success",
      message: getI18nPath('copySuccess'),
    });
  });
};
const loading = ref(false);
const submit = async () => {
  if (!userInfo.value.userHeadUrl || imgList.value?.length == 0) {
    ElMessage({
      type: "error",
      message:  getI18nPath('uploadAvatarTips'),
    });
    return;
  }
  if (!userInfo.value.userNick) {
    ElMessage({
      type: "error",
      message: getI18nPath('plsInputName'),
    });
    return;
  }
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (userInfo.value.email) {
    if (!emailPattern.test(userInfo.value.email)) {
      ElMessage.error(getI18nPath('emailTips'));
      userInfo.value.email = "";
      return
    }
  }
  
  // 检查 Facebook 校验状态
  if (!facebookValid.value) {
    ElMessage.error('请先修正 Facebook 账号格式错误');
    facebookFocus.value = true; // 重新进入编辑状态
    return;
  }
  
  // 检查 Twitter 校验状态
  if (!twitterValid.value) {
    ElMessage.error('请先修正 Twitter 账号格式错误');
    twitterFocus.value = true; // 重新进入编辑状态
    return;
  }
  
  loading.value = true;
  const data = {
    userHeadUrl: imgList.value[0]?.url,
    userNick: userInfo.value.userNick,
    userSex: userInfo.value.userSex,
    userSign: userInfo.value.userSign || "",
    email: userInfo.value.email || "",
    facebook: userInfo.value.facebook || "",
    twitter: userInfo.value.twitter || "",
  };
  try {
    const respones = await useAsyncData("updateUserInfo", data);
    if (respones.resultCode == 200) {
      loading.value = false;
      const global = await getState();
      let newGlobal = Object.assign({}, global);
      newGlobal.userInfo.userHeadUrl = imgList.value[0]?.url;
      newGlobal.userInfo.userNick = userInfo.value.userNick;
      newGlobal.userInfo.userSex = userInfo.value.userSex;
      newGlobal.userInfo.userSign = userInfo.value.userSign;
      newGlobal.userInfo.email = userInfo.value.email;
      newGlobal.userInfo.facebook = userInfo.value.facebook;
      newGlobal.userInfo.twitter = userInfo.value.twitter;
      setState(newGlobal, "state");
      ElMessage({
        type: "success",
        message: getI18nPath('editSuccess'),
      });
      emit("getInfo");
      // cancelAddFriend();
      editProfileShow.value = false
    } else {
      loading.value = false;
      // cancelAddFriend();
      ElMessage({
        type: "error",
        message: respones.resultDesc,
      });
    }
  } catch {
    loading.value = false;
    cancelAddFriend();
  }
};
const uploadUrl = ref();

onMounted(async() => {
  const ip = await getState('apiIp') || import.meta.env.VITE_API_URL
  baseUrl.value = ip
  uploadUrl.value = `${baseUrl.value}/v1/user/uploadUserHead`;
  if(import.meta.env.VITE_APP_TYPE === 'global'){
    uploadUrl.value = `${baseUrl.value}/v1/user/transmitUserHead`;
  }
})
</script>

<style scoped lang="less">
.editContent {
  width: 100%;
  display: flex;
  flex-direction: column;
  .editContent_item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 25px;
    .editContent_item_left {
      flex-shrink: 0;
    }
    .editContent_item_right {
      padding: 1px 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin-left: 160px;
      span{
        padding-bottom: 4px;
      }
      img {
        width: 70px;
        height: 70px;
      }
    }
  }
}
:deep(.el-upload-list .el-upload) {
  width: 70px !important;
  height: 70px !important;
}
:deep(.el-upload-list__item-actions) {
  width: 70px !important;
  height: 70px !important;
}
:deep(.el-upload-list__item) {
  width: 70px !important;
  height: 70px !important;
}
:deep(.el-icon--close-tip) {
  display: none !important;
}
:deep(.el-upload-list__item-preview) {
  display: none !important;
}
:deep(.el-upload-list__item-delete) {
  margin-left: -3px !important;
  display: block !important;
}
.relatedAccounts {
  margin-bottom: 30px;
  font-weight: 500;
  font-size: var(--global-font-size);
  color: #a4a3a3;
}
.noAdd {
  font-weight: 400;
  font-size: calc(var(--global-font-size) * 0.875);
  color: #a4a3a3;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
.aClass {
  color: #3d8af5;
  text-decoration: underline;
  cursor: pointer;
}
.add-friend-dialog-header {
  span {
    font-size: calc(var(--global-font-size) * 0.9375);
    color: #181818;
  }
  div {
    float: right;
    font-weight: 400;
    font-size: calc(var(--global-font-size) * 0.875);
    color: #181818;
    cursor: pointer;
  }
}

// 输入框闪烁动画
.shake-animation {
  animation: shake 0.6s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-3px); }
  20%, 40%, 60%, 80% { transform: translateX(3px); }
}
</style>
<style>
.add-friend-dialog{app-region: no-drag;}
</style>