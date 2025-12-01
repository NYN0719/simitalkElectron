<template>
  <div class="report-window">
    <div class="toolbar">
      <div class="toolbar-center">
        <span class="title">{{ title }}</span>
      </div>
    </div>
    <reportItem
      :reportShow="true"
      :nowSession="nowSession"
      @update:reportShow="handleClose"
      @close="handleClose"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import reportItem from "@/components/reportItem.vue";
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
const title = ref(getI18nPath("title"))
// 从 URL 查询参数获取会话数据
const nowSession = ref({
  thirdType: 0, // 0:用户 1:群组 2:社区内容
  thirdID: "", // 被举报对象的ID
  sessionPic: "",
  isSubCommunity: false, // 是否为子社区帖子
  communityId: "", // 子社区ID
  title: "" // 举报来源标题
});

onMounted(() => {
  // 在 Vue Router hash 模式下，查询参数在 # 之后
  // 需要从 hash 中提取查询参数
  const hash = window.location.hash;
  const queryStart = hash.indexOf('?');
  
  if (queryStart !== -1) {
    const queryString = hash.substring(queryStart + 1);
    
    // 从查询字符串获取数据
    const urlParams = new URLSearchParams(queryString);
    const thirdType = urlParams.get('thirdType');
    const thirdID = urlParams.get('thirdID');
    const sessionPic = urlParams.get('sessionPic');
    const isSubCommunity = urlParams.get('isSubCommunity');
    const communityId = urlParams.get('communityId');
    // 黑名单
    const isBlack = urlParams.get('isBlack');
    const isDeleteCommunityUser = urlParams.get('isDeleteCommunityUser');
    // 管理员删帖
    const isAdminDelete = urlParams.get('isAdminDelete');
    // 标记广告
    const isMarkAd = urlParams.get('isMarkAd');
    // 不调用接口，只返回数据
    const onlyReponseData = urlParams.get('onlyReponseData');
    if (thirdType && thirdID) {
      nowSession.value = {
        thirdType: parseInt(thirdType),
        thirdID: thirdID,
        sessionPic: sessionPic || '',
        isSubCommunity: isSubCommunity === 'true', // 字符串转布尔值
        communityId: communityId || '' // 子社区ID
      };
    }
    if(isBlack) {
      title.value = getI18nPath("blackTitle");
    }

    if(isDeleteCommunityUser) {
      title.value = getI18nPath("deleteCommunityUserTitle");
    }
    
    if(isAdminDelete) {
      title.value = '删除帖子';
      Object.assign(nowSession.value, { isAdminDelete: true });
    }
    
    if(isMarkAd) {
      title.value = '标记广告';
      Object.assign(nowSession.value, { isMarkAd: true });
    }
    
    if(onlyReponseData) {
      // 只显示回复数据的逻辑
      Object.assign(nowSession.value, { onlyReponseData });
    }
  }
});

const handleClose = () => {
  // 关闭窗口的逻辑
  // 可以在这里添加关闭窗口的 IPC 调用
  window.electron.ipcRenderer.send('close-report-window');
};
</script>

<style scoped>
.report-window {
  height: 100vh;
  background-color: #f5f5f5;

}
.toolbar {
    height: 40px;
    width: 100%;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-app-region: drag;
    background: transparent;
    border-bottom: 1px solid #e5e5e5;

    .toolbar-center {
      display: flex;
      align-items: center;
      justify-content: center;

      .title {
        font-size: 16px;
        font-weight: 500;
        color: #333;
      }
    }
  }
</style>
