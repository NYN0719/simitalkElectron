<script setup>
import { computed } from "vue";
import { replaceOssUrl } from "@/utils/replaceOss";

const props = defineProps({
  imgUrl: {
    type: String,
    default: "",
  },
  alt: {
    type: String,
    default: "",
  },
  needPreview: {
    type: Boolean,
    default: false,
  },
});

const normalizedSrc = computed(() => replaceOssUrl(props.imgUrl || ""));
</script>

<template>
  <!-- 继承所有属性 -->
  <el-image
    v-if="props.needPreview"
    :src="normalizedSrc"
    :preview-src-list="[normalizedSrc]"
    v-bind="$attrs"
    @click.stop
  />
  <img v-else :src="normalizedSrc" :alt="alt" v-bind="$attrs" />
</template>
