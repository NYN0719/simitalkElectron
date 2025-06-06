<template>
    <div class="display-container">
        {{ chatItem.msgContent }}
    </div>
</template>

<script setup>
const props = defineProps({
    chatItem: {
        type: Object,
        required: true
    }
})

</script>

<style scoped>
.display-container {line-height: 20px;}
</style>
