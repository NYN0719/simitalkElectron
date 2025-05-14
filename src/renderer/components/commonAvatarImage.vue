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
        required: true
    }
});

const imageSrc = ref('../assets/images/mrPoto.png');
const store = useChatStore();

function getAvatarUrl() {
    const path = api.getAvatarPath(props.name, props.url);
    if (path) {
        imageSrc.value = `file://${path}?t=${Date.now()}`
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

watch(store.updateAvatarList,(newVal, oldVal) => {
    if(newVal.has(props.name)){
        imageSrc.value = './assets/images/mrPoto.png';
        getAvatarUrl();
    }
})

</script>