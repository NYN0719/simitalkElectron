<template>
	<div>
		<slot></slot>
		<globalPopup v-if="alertMessage" :message="alertMessage" @confirm="handleConfirm" @cancel="handleCancel" />
	</div>
</template>

<script setup>
import { ref, provide,inject } from 'vue'

const alertMessage = ref('')
const confirmCallback = ref(null)
const cancelCallback = ref(null)

const showAlert = (message, onConfirm, onCancel) => {
	alertMessage.value = message
	confirmCallback.value = onConfirm
	cancelCallback.value = onCancel
}

const handleConfirm = () => {
	if (confirmCallback.value) {
		confirmCallback.value()
	}
	hideAlert()
}

const handleCancel = () => {
	if (cancelCallback.value) {
		cancelCallback.value()
	}
	hideAlert()
}

const hideAlert = () => {
	alertMessage.value = ''
	confirmCallback.value = null
	cancelCallback.value = null
}

provide('globalPopup', { showAlert })
</script>
