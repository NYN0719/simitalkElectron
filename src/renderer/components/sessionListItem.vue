<template>
  <li
    :class="{
      act: nowSession.thirdID === item.thirdID,
      act1: item.isTop === 1,
    }"
    v-show="item.sessionPic"
    @click="selectSession(item,type)"
    @contextmenu="showSessionMenu($event, item)"
    :data-session-id="item.thirdID"
  >
    <div class="img-head">
      <el-badge is-dot :hidden="!item.disturbSetting || !item.unreadNum || item.unreadNum==0">
        <SessionAvatar :sessionItem="item" />
      </el-badge>
      <i
        class="session-list-info-unread"
        v-if="item.unreadNum && item.unreadNum !== 0 && item.disturbSetting != 1"
        >{{ item.unreadNum > 99 ? "..." : item.unreadNum }}</i
      >
    </div>
    <div class="session-list-box">
      <p class="session-list-info">
        <span class="session-list-info-name">{{ item.sessionName }}</span>
        <span class="session-list-info-time">{{
          formatTimestamp(item.sessionTime)
        }}</span>
      </p>
      <div class="sessionMsg">
        <p class="session-list-msg">
          <span style="color: red" v-if="sessionCallIds.has(item.thirdID) && item.sessionContent">[{{ getI18nPath('atMe') }}]</span>
          <span v-if="nowSession.thirdID !== item.thirdID && item.draft && !sessionCallIds.has(item.thirdID)" style="color: red">[{{ getI18nPath('draft') }}]</span>
          <span v-if="item.disturbSetting && item.unreadNum>0">[{{item.unreadNum}}{{ getI18nPath('unreadNum') }}]</span> 
          
          <template v-if="nowSession.thirdID !== item.thirdID && item.draft && !sessionCallIds.has(item.thirdID)">
            {{ item.draft.content.replace(/<img[^>]*>/gi, `[${getI18nPath('image')}]`).replaceAll('<br>','') }}
          </template>
          <template v-else>
            {{ translateSessionContent(props.allUtilsTransData,item) }}
          </template>
          
        </p>
        <div class="miandarao" v-if="item.disturbSetting == 1">
          <img src="@/assets/images/svg/mdr.svg" :alt="getI18nPath('msgRemind')" />
        </div>
      </div>
    </div>
  </li>
</template>

<script setup>
import { ref, computed } from 'vue';
import SessionAvatar from '@/components/SessionAvatar.vue';
import { formatTimestamp } from '@/common/utils';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath(__I18N_PATH__);
import { translateSessionContent } from '@/common/utils/translate';
const props = defineProps({
  item: Object,
  nowSession: Object,
  sessionCallIds: Object,
  selectSession: Function,
  showSessionMenu: Function,
  type:String,
  allUtilsTransData:Object
});


</script>

<style scoped lang="less">
.sessionMsg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  .miandarao {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
    img {
      width: 100%;
      height: 100%;
    }
  }
}
li{
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
  height: 74px;
  box-sizing: border-box;
  padding: 10px 15px;
  .img-head {
    width: 36px;
    height: 36px;
    margin-right: 10px;
    position: relative;
    img {
      width: 100%;
      height: 100%;
      border-radius: 12px;
      object-fit: cover;
    }
    .session-list-info-unread {
      position: absolute;
      top: 0;
      right: 0;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background-color: #ff0000;
      color: #fff;
      font-size: calc(var(--global-font-size) * 0.625);
      text-align: center;
      line-height: 16px;
      transform: translate(50%, -50%);
    }
  }
  .session-list-box {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    width: calc(100% - 49px);
    height: 36px;
    .session-list-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      .session-list-info-name {
        width: calc(100% - 70px);
        line-height: 20px;
        font-size: var(--global-font-size);
        color: #1a1a1a;
        font-weight: 500;
        text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
        white-space: nowrap; /*让文字不换行*/
        overflow: hidden; /*超出要隐藏*/
      }
      .session-list-info-time {
        width: 70px;
        font-size: calc(var(--global-font-size) * 0.6875);
        color: #737373;
        text-align: right;
      }
    }
    .session-list-msg {
      width: 90%;
      line-height: 16px;
      font-size: calc(var(--global-font-size) * 0.8125);
      color: #737373;
      text-overflow: ellipsis; /*让截断的文字显示为点点。还有一个值是clip意截断不显示点点*/
      white-space: nowrap; /*让文字不换行*/
      overflow: hidden; /*超出要隐藏*/
      margin-top: 3px;
    }
  }
  &:hover{background-color: #eeeeee;}
  &.act {
    background-color: #dedede!important;
    &:hover{
      background-color: #dedede;
    }
  }
  &.act1 {background-color: #eaeaea;}
}
:deep(.el-badge__content--danger){
  background-color: #ff0000 !important;
  z-index: 0;
  border: none !important;
  padding: 0 !important;
  height: 8px !important;
  width: 8px !important;
  border-radius: 50% !important;
}
</style>