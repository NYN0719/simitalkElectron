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
        <span>{{ tab.label }}</span>
        <el-icon
          v-if="tab.children"
          :class="{ 'arrow--expanded': isExpanded(tab.key) }"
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
  border-right: 1px solid #f1f1f5;
  background: #EDEDED;
  box-sizing: border-box;
  height: 100%;
  padding-top: 40px;
}

.menu-section + .menu-section {
  margin-top: 6px;
}

.menu-item,
.submenu__item {
  width: 100%;
  border: none;
  background: transparent;
  padding: 10px 14px;
  text-align: left;
  font-size: 16px;
  color: #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
  font-weight: 500;
}

.menu-item:hover,
.submenu__item:hover {
  background: #ddd;
}

.menu-item--active,
.submenu__item--active {
  background: #DEDEDE;
  font-weight: 600;
  color: #1f2129;
}

.menu-item--group .el-icon {
  font-size: 14px;
  color: #7a7d86;
  transition: transform 0.2s ease;
}

.arrow--expanded {
  transform: rotate(180deg);
}

.submenu {
  margin-top: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.submenu__item {
  padding: 8px 14px;
  font-size: 14px;
  text-indent: 12px;
}
</style>

