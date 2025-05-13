<template>
  <div class="session-avatar">
    <CommonAvatarImage :url="url" :name="name" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import CommonAvatarImage from "@/components/commonAvatarImage.vue";

const props = defineProps({
  sessionItem: {
    type: Object,
    required: true
  }
});

const url = ref('')
const name = ref('');

function getAvatarUrl(){
    let fileName = '';
    if(props.sessionItem.thirdType == 1){
        fileName = `group-${props.sessionItem.thirdID}`
    }else{
        fileName = `friend-${props.sessionItem.thirdID}`
    }
    name.value = fileName
    url.value = props.sessionItem.sessionPic;
}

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

</style>