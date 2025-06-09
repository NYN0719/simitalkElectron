<template>
    <div class="display-container">
        <pre>{{ chatItem.msgContent }}</pre>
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
pre{
    white-space: pre-wrap;
}
</style>
