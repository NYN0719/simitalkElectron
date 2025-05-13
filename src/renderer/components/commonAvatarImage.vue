<template>
    <img
        :src="imageSrc"
        @error="handleImageError"
        class="avatar-image"
        alt=""
    />
</template>

<script setup>
import {ref, onMounted, watch} from 'vue';

const props = defineProps({
    // 格式: friend-thirdID 或 group-thirdId
    // 例如 friend-1、group-1
    name: {
        type: String,
        required: true
    },
    url:{
        type: String,
        required: true
    }
});

const imageSrc = ref('../assets/images/mrPoto.png');

function getAvatarUrl() {
    window.removeEventListener('avatar-downloaded', getAvatarUrl)
    const path = api.getAvatarPath(props.name, props.url);
    if (path) {
        imageSrc.value = `file://${path}`
    } else {
        window.addEventListener('avatar-downloaded', getAvatarUrl);
    }
}

// 处理图片加载错误
const handleImageError = () => {
    imageSrc.value = `../assets/images/mrPoto.png`
};

watch(()=>[props.url,props.name],()=>{
    if(!props.url || !props.name) return;
    getAvatarUrl();
},{immediate:true})

</script>