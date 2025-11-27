<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDownBold } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  tabs: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue'])

const expandedState = ref({})

const syncExpanded = (items) => {
  const next = {}
  items.forEach(item => {
    if (item.children?.length) {
      next[item.key] = expandedState.value[item.key]
      if (next[item.key] === undefined) {
        next[item.key] = true
      }
    }
  })
  expandedState.value = next
}

watch(
  () => props.tabs,
  (tabs) => syncExpanded(tabs),
  { immediate: true, deep: true }
)

const handleSelect = (key) => {
  emit('update:modelValue', key)
}

const toggleGroup = (key) => {
  if (expandedState.value[key] === undefined) return
  expandedState.value = {
    ...expandedState.value,
    [key]: !expandedState.value[key]
  }
}

const isExpanded = computed(() => (key) => expandedState.value[key] !== false)
</script>

<template>
  <div class="vertical-menu">
    <div
      v-for="tab in tabs"
      :key="tab.key"
      class="menu-section"
      :class="{
        'menu-section--expanded': tab.children && isExpanded(tab.key),
        'menu-section--active': tab.key === modelValue || tab.children?.some(child => child.key === modelValue)
      }"
    >
      <button
        class="menu-item"
        :class="{
          'menu-item--active': tab.key === modelValue,
          'menu-item--group': !!tab.children
        }"
        type="button"
        @click="tab.children ? toggleGroup(tab.key) : handleSelect(tab.key)"
      >
        <span class="menu-item__text">{{ tab.label }}</span>
        <el-icon
          v-if="tab.children"
          class="menu-item__icon"
          :class="{ 'menu-item__icon--expanded': isExpanded(tab.key) }"
        >
          <ArrowDownBold />
        </el-icon>
      </button>

      <div
        v-if="tab.children"
        class="submenu"
        v-show="isExpanded(tab.key)"
      >
        <button
          v-for="child in tab.children"
          :key="child.key"
          class="submenu__item"
          :class="{ 'submenu__item--active': child.key === modelValue }"
          type="button"
          @click="handleSelect(child.key)"
        >
          {{ child.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vertical-menu {
  width: 100%;
  box-sizing: border-box;
  height: 100vh;
  padding: 16px 0;
  border-right: 1px solid #e2e3e8;
  background: #EDEDED;
  overflow: auto;
}

.vertical-menu::-webkit-scrollbar {
  width: 6px;
}

.vertical-menu::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.16);
  border-radius: 999px;
}

.menu-section {
  margin-bottom: 8px;
  border-radius: 12px;
  transition: background 0.2s ease;
}

.menu-item,
.submenu__item {
  width: 100%;
  border: none;
  background: transparent;
  padding: 12px 16px;
  text-align: left;
  font-size: 15px;
  color: #30343c;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.menu-item {
  position: relative;
  overflow: hidden;
}

.menu-item:hover {
  background: #DEDEDE;
  color: #1f2229;
}

.menu-item--active {
  background: #DEDEDE;
  color: #1f2229;
  font-weight: 600;
}

.menu-item__text {
  flex: 1;
  font-weight: 500;
}

.menu-item__icon {
  font-size: 14px;
  color: #7c8089;
  transition: transform 0.2s ease, color 0.2s ease;
}

.menu-item__icon--expanded {
  transform: rotate(180deg);
  color: #4d515a;
}

.submenu {
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.submenu__item {
  font-size: 14px;
  padding: 10px 14px 10px 32px;
  background: transparent;
  color: #4b4f57;
}

.submenu__item:hover {
  background: #DEDEDE;
  color: #1f2229;
}

.submenu__item--active {
  background: #DEDEDE;
  color: #1f2229;
  font-weight: 600;
}
</style>

