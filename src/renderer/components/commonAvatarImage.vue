<template>
    <img
        :src="imageSrc"
        @error="handleImageError"
        class="avatar-image"
        alt=""
        draggable="false"
        loading="lazy"
    />
</template>

<script setup>
import {ref, onMounted, watch} from 'vue';
import { useChatStore } from "@/store/pinia";

const props = defineProps({
    // 格式: user-thirdID 或 group-thirdId
    // 例如 user-1、group-1
    name: {
        type: String,
        required: true
    },
    url:{
        type: String,
    },
});

const defaultAvatar = new URL("@/assets/images/mrPoto.png", import.meta.url).href;
const imageSrc = ref('')
const store = useChatStore();
const {setAvatarImgV,getAvatarImgV} = store; 
function getAvatarUrl() {
    const path = api.getAvatarPath(props.name, props.url);
    if (path) {
        imageSrc.value = `file://${path}?t=${getAvatarImgV(props.name)}`;
    }else{
        imageSrc.value = defaultAvatar;
    }
}

// 处理图片加载错误
const handleImageError = () => {
    imageSrc.value = defaultAvatar;
};

onMounted(() => {
    getAvatarUrl();
});

watch(()=>[props.url,props.name],(newVal,oldVal)=>{
    if(!props.url || !props.name) return;
    if(oldVal[0]!='' && oldVal[1]!=''){
      setAvatarImgV(props.name)
    };
    getAvatarUrl();
})

watch(store.updateAvatarList,(newVal, oldVal) => {
    if(newVal.has(props.name)){
        getAvatarUrl();
    }
})

</script>

<style scoped>
img{object-fit: cover;}
</style>