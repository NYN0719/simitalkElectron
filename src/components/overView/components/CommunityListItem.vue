<script setup>
import { defineProps, defineEmits, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AuthUserName from '@/components/common/AuthUserName.vue'

const { t } = useI18n()

// 定义props
const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  type: {
    type: String, // 'group', 'vip', 'member'
    required: true,
    validator: (value) => ['group', 'vip', 'member'].includes(value)
  },
  isAdminCollapsed: {
    type: Boolean,
    default: false
  },
  onToggleAdminCollapse: {
    type: Function,
    default: () => {}
  },
})

// 定义emits
const emit = defineEmits(['click-item', 'click-action'])

// 获取按钮文字
const getActionText = (item) => {
  if (props.type === 'group') {
    if(item.userGroupState == 0){
      return t('communityGroup.join')
    }else{
      return '加入'
    }
  }
  return t('communityGroup.follow')
}

// 获取头像
const getAvatar = () => {
  if (props.type === 'group') {
    return props.item.groupHeadUrl
  }
  return props.item.userHeadUrl
}

// 获取名称
const getName = () => {
  if (props.type === 'group') {
    return props.item.groupName
  }
  return props.item.userNick
}

// 获取副标题（ID或简介）
const getSubtitle = () => {
  if (props.type === 'group') {
    return props.item.groupIntroduction || ''
  }
  return props.item.cid ? `ID:${props.item.cid}` : ''
}

// 点击项目
const handleClickItem = () => {
  emit('click-item', props.item)
}

// 点击操作按钮
const handleClickAction = () => {
  emit('click-action', props.item)
}
const isMe = (item)=>{
  return item.userId == localStorage.getItem('userId')
}

</script>

<template>
  <div class="item">
    <!-- 标题部分 -->
    <div 
      class="title" 
      v-if="item.showMasterTitle"
    >
      社区主
    </div>
    <div 
      class="title" 
      v-if="item.showDeputyTitle"
    >
      社区管理员（{{ item.masterNum }}）
      <div class="toggle" @click="onToggleAdminCollapse">
          {{ isAdminCollapsed ? '展开' : '收起' }}
      </div>
    </div>
    <div 
      class="title" 
      v-if="item.showMemberTitle"
    >
      社区成员（{{ item.normalUserNum }}）
    </div>
    
    <!-- 成员内容部分 - 管理员在收起状态下不显示内容 -->
    <div 
      class="people-fllow" 
      v-show="item.isDeputyMaster !== 1 || !isAdminCollapsed"
    >
      <div class="people-info" @click="handleClickItem">
        <img 
          v-lazy="getAvatar() || '@/assets/images/Twitter.png'" 
          class="avatar"
          alt="avatar"
        >
        <div class="name-cid">
          <!-- 成员类型使用认证用户名组件 -->
          <div v-if="type === 'member'" class="name-wrapper">
            <AuthUserName 
              :userNick="getName()" 
              :userId="item.userId"
              :highlightedNick="item.highlightedNick"
              size="small"
            />
          </div>
          <!-- 群组类型使用认证用户名组件 -->
          <div v-else-if="type === 'group'" class="name-wrapper">
            <AuthUserName 
              :userNick="getName()" 
              :userId="item.id"
              :highlightedNick="item.highlightedGroupName"
              :authType="'group'"
              size="small"
            />
          </div>
          <!-- VIP类型使用普通名称 -->
          <div v-else class="name">
            {{ getName() }}
          </div>
          <div class="cid" v-if="getSubtitle()">
            <span v-if="item.highlightedCid" v-html="item.highlightedCid"></span>
            <span v-else>{{ getSubtitle() }}</span>
          </div>
        </div>
      </div>
      <div class="follow" v-if="type === 'member'  && item.isMaster !== 1" @click="handleClickAction">
        {{ getActionText(item) }}
      </div>
      <div class="follow" v-if="type === 'group'" >
        {{ getActionText(item) }}
      </div>
       <div class="follow" v-if="type === 'vip' && !isMe(item)">
        {{ getActionText(item) }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.item{ 
  display: flex;
  flex-direction: column;
  width: 100%;
  margin: 0 auto;
}

.title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  padding: 10px 18px 10px 18px;
  background: #F4F4F4;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toggle {
  font-size: 14px;
  font-weight: 400;
  color: #666;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.toggle:hover {
  background-color: rgba(0, 0, 0, 0.05);
  color: #333;
}

.people-fllow{
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 95%;
  margin: 0 auto ;
}
.people-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  gap: 10px;
  cursor: pointer;
}

.avatar{
  width: 48px;
  height: 48px;
  border-radius: 10px;
}

.name-cid {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.name{
  color: #000;
  font-family: "PingFang SC";
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
  letter-spacing: 0.96px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 200px;
}

.name-wrapper {
  max-width: 200px;
  overflow: hidden;
}

.cid{
  color: #737373;
  font-family: "PingFang SC";
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: normal;
  letter-spacing: 0.8px;
  margin-top: 2px;
}

.follow{
  border-radius: 56px;
  background: #3D8AF5;
  color: #FFF;
  font-family: "PingFang SC";
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: normal;
  letter-spacing: 1.08px;
  padding: 6px 12px;
  cursor: pointer;
  flex-shrink: 0;
}

.follow:active {
  opacity: 0.8;
}
</style>

<style>
/* 全局高亮样式 - 确保在CommunityListItem组件中生效 */
.search-highlight {
    color: #3d8af5 !important;
    font-weight: 500 !important;
}
</style>

