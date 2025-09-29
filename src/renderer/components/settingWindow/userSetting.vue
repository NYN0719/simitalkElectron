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
  </div>
</template>

<script setup>
import { ElMessageBox } from "element-plus";
import { CopyDocument } from "@element-plus/icons-vue";
import AvatarImage from "@/components/AvatarImage.vue";
import { createMessage } from "@/common/plugins/globalMessage";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath("message.renderer.views.SetupWindow");
const ipcRenderer = window.electron.ipcRenderer;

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
</style>
