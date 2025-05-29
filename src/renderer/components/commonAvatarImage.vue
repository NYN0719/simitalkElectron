<template>
    <img
        :src="imageSrc"
        @error="handleImageError"
        class="avatar-image"
        alt=""
        draggable="false"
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
    },
    noCache: Boolean
});

const defaultAvatar = new URL("@/assets/images/mrPoto.png", import.meta.url).href;
const imageSrc = ref('')
const store = useChatStore();
const v = ref(Date.now());

function getAvatarUrl(isRefresh) {
    const path = api.getAvatarPath(props.name, props.url);
    if (path) {
        imageSrc.value = `file://${path}?t=${!isRefresh&&cache?v.value:Date.now()}`;
    }else{
        imageSrc.value = defaultAvatar;
    }
}

// 处理图片加载错误
const handleImageError = () => {
    imageSrc.value = defaultAvatar;
};

onMounted(() => {
    getAvatarUrl(false);
});

watch(()=>[props.url,props.name],()=>{
    if(!props.url || !props.name) return;
    getAvatarUrl(false);
})

watch(store.updateAvatarList,(newVal, oldVal) => {
    if(newVal.has(props.name)){
        getAvatarUrl(true);
    }
})

</script>