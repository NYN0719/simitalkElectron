<script setup>
import { defineProps, defineEmits } from 'vue'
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
  }
})

// 定义emits
const emit = defineEmits(['click-item', 'click-action'])

// 获取按钮文字
const getActionText = () => {
  if (props.type === 'group') {
    return t('communityGroup.join')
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

</script>

<template>
  <div class="item">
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
            size="small"
          />
        </div>
        <!-- 群组类型使用认证用户名组件 -->
        <div v-else-if="type === 'group'" class="name-wrapper">
          <AuthUserName 
            :userNick="getName()" 
            :userId="item.id"
            :authType="'group'"
            size="small"
          />
        </div>
        <!-- VIP类型使用普通名称 -->
        <div v-else class="name">
          {{ getName() }}
        </div>
        <div class="cid" v-if="getSubtitle()">
          {{ getSubtitle() }}
        </div>
      </div>
    </div>
    <div class="follow" @click="handleClickAction">
      {{ getActionText() }}
    </div>
  </div>
</template>

<style scoped>
.item{ 
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.avatar{
  width: 48px;
  height: 48px;
  border-radius: 10px;
}

.people-info{
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  flex: 1;
  min-width: 0;
  cursor: pointer;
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

