<template>
    <div class="display-container">
        <pre v-html="formattedContent"></pre>
    </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
    chatItem: {
        type: Object,
        required: true
    }
});

const formattedContent = computed(() => {
    return props.chatItem.msgContent
        .replace(/\*\\n/g, "<br>")
        .replace(/<br\s*\/?>/gi, "<br>");
});
</script>

<style scoped>
.display-container {line-height: 20px;}
pre{
    white-space: pre-wrap;
}
</style>
