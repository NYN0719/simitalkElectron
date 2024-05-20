<script setup>
import { ref,computed } from 'vue'
import draggableRegion from '@/components/draggableRegion.vue'
import homeMain from '@/components/homeMain.vue'
import friendList from '@/components/friendList.vue'
import { useChatStore } from '@/store/pinia';
const chatStore = useChatStore();
//切换nav
const navIndex = computed(() => {
  return ref(chatStore.navInd).value;
});
</script>

<template>
	<div class="home">
		<draggable-region @to-nav="toNav"></draggable-region>
		<home-main v-if="navIndex === 1"></home-main>
		<friend-list v-if="navIndex === 2"></friend-list>
	</div>
</template>

<style scoped lang="less">
.home {
	position: absolute;
	top: 0;
	bottom: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	background: linear-gradient(#f48c8d, #f4c58d);
	overflow: hidden;
}
</style>
