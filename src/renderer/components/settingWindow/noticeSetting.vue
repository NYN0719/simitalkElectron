<template>
  <div class="tab-content">
    <div class="setting-group">
      <div class="setting-item">
        <div class="setting-info">
          <span class="setting-label">
            {{ getI18nPath("newMsgVoice") }}
          </span>
          <span class="setting-desc">
            {{ getI18nPath("newMsgVoiceDesc") }}
          </span>
        </div>
        <el-switch
          v-model="notificationSound"
          @change="handleSoundChange"
          class="setting-control"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { getState, setState } from "@/store";
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath('message.renderer.views.SetupWindow');
const notificationSound = ref(false);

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

onMounted(() => {
  getSoundSetting();
});
</script>

<style scoped lang="less">
.tab-content {
  padding: 20px;
}

.setting-group {
  margin-bottom: 20px;

  .setting-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px;
    background: #fff;
    border-radius: 12px;
    margin-bottom: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    transition: all 0.2s;

    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }

    &:last-child {
      margin-bottom: 0;
    }

    .setting-info {
      flex: 1;
      margin-right: 16px;

      .setting-label {
        display: block;
        font-size: 14px;
        font-weight: 500;
        color: #333;
        margin-bottom: 4px;
      }

      .setting-desc {
        display: block;
        font-size: 12px;
        color: #999;
        line-height: 1.4;
      }
    }

    .setting-control {
      flex-shrink: 0;
    }
  }
}
</style>