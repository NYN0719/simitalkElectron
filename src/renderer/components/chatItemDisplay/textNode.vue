<template>
    <div>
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
