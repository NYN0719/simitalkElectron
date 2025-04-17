<template>
  <div>
    <p class="sensitive-words-check-text">注意，请勿相信任何转账信息，谨防诈骗</p>
  </div>
</template>

<script setup>

const props = defineProps({
  msg: {
    type: Object,
    required: true,
  },
});

</script>

<style scoped>
.sensitive-words-check-text {
  color: red;
}
</style>