<template>
  <div class="avatar-wrapper">
    <CommonAvatarImage class="avatar-image" :url="src" :name="name" />
  </div>
</template>

<script setup>
import {ref, onMounted, watch} from "vue";
import CommonAvatarImage from "@/components/commonAvatarImage.vue";

const props = defineProps({
  src: String,
  name: String,
});

</script>

<style scoped>
.avatar-wrapper {
  width: 100%;
  height: 100%;
  /* border-radius: 50%; */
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

.placeholder-icon {
  font-size: calc(var(--global-font-size) * 1.5);
  color: #909399;
}
.default-avatar {
  width: 100%;
  height: 100%;
}
</style>
