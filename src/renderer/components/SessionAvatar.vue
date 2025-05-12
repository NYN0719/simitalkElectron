<template>
  <div class="session-avatar">
    <img
      :src="imageSrc"
      @error="handleImageError"
      class="avatar-image"
      alt=""
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import defaultAvatar from '@/assets/images/mrPoto.png'

const props = defineProps({
  sessionItem: {
    type: Object,
    required: true
  }
});

const imageSrc = ref('../assets/images/mrPoto.png');

function getAvatarUrl(){
    window.removeEventListener('avatar-downloaded',getAvatarUrl)
    let fileName = '';
    if(props.sessionItem.thirdType == 1){
        fileName = `group-${props.sessionItem.thirdID}`
    }else{
        fileName = `friend-${props.sessionItem.thirdID}`
    }
    const path = api.getAvatarPath(fileName,props.sessionItem.sessionPic);
    if(path){
        imageSrc.value = `file://${path}`
    }else{
        window.addEventListener('avatar-downloaded',getAvatarUrl);
    }
}

// 处理图片加载错误
const handleImageError = () => {
    imageSrc.value = `../assets/images/mrPoto.png`
};

onMounted(()=>{
    getAvatarUrl()
})

</script>

<style scoped>
.session-avatar {
  width: 100%;
  height: 100%;
  border-radius: 13px;
  overflow: hidden;
  background-color: #f0f2f5;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.default-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>