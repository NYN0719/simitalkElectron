<script setup>
const props = defineProps(['chatItem'])
console.log(props.chatItem)
</script>
<template>
  <div :class="{'chat-item':true,'chat-item-right':chatItem.msgBelong === 0}">
    <div class="avatar">
      <img :src="chatItem.avatar" alt="">
    </div>
    <div class="content">
      <p class="content-nick" v-if="chatItem.msgBelong !== 0">{{ chatItem.nickName }}</p>
      <div class="content-box">
        <!-- 有可能是文字 也可能是图片 也可能是文件 -->
        <p class="content-text" v-if="chatItem.msgType === 0">{{ chatItem.msgContent }}</p>
        <el-image :src="chatItem.thumbURL" fit="cover" class="content-img" v-if="chatItem.msgType === 1"/>
      </div>
    </div>
  </div>
</template>
<style scoped lang='less'>
  .chat-item{
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
    width: 100%;
    margin-top:12px;
    .avatar{
      width: 32px;
      height: 32px;
      border-radius: 10px;
      margin: 6px;
      overflow: hidden;
      img{
        width: 100%;
        height: 100%;
      }
    }
    .content{
      width: calc(100% - 44px);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: flex-start;
      .content-nick{
        font-size: 14px;
        color: #aaa;
        padding: 6px 0 5px 4px;
      }
      .content-box{
        border-radius: 10px;
        box-sizing: border-box;
        padding: 14px;
        max-width: 60%;
        background-color: #fff;
        overflow: hidden;
        .content-text{
          width: 100%;
          white-space: wrap;
          color: #1a1a1a;
          font-size: 14px;
          line-height: 20px;
        }
        .content-img{
          width: 100%;
          height: auto;
          max-height: 260px;
        }
      }
    }
  }
  .chat-item-right{
    flex-direction: row-reverse;
    margin-top:24px;
    .avatar{
      margin-top: 0;
    }
    .content{
      align-items: flex-end;
      .content-box{
        background-color: #3D8AF5;
        .content-text{
          color: #fff;
        }
      }
    }
    
  }
</style>