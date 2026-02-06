import { ref, computed } from "vue";
import { defineStore } from "pinia";

// 网络状态
export const useOnline = defineStore("store", () => {
  const isOnline = ref(true);
  const setIsOnline = (online) => {
    isOnline.value = online;
  };
  const getterIsOnline = computed(() => isOnline.value);

  return { isOnline, getterIsOnline, setIsOnline };
});
