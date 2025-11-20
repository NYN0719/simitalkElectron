<script setup>
import { ref, watch } from 'vue'
import { ArrowDownBold, ArrowUpBold } from '@element-plus/icons-vue'

const props = defineProps({
  sections: {
    type: Array,
    default: () => []
  },
  selectedCommunityId: {
    type: [String, Number, null],
    default: null
  }
})

const emit = defineEmits(['select', 'create'])

const expandedState = ref({})

const initExpandedState = (sections) => {
  const state = {}
  sections.forEach(section => {
    state[section.id] = expandedState.value[section.id]
    if (state[section.id] === undefined) {
      state[section.id] = true
    }
  })
  expandedState.value = state
}

initExpandedState(props.sections)

watch(
  () => props.sections,
  (newSections) => {
    initExpandedState(newSections)
  },
  { deep: true }
)

const handleSelect = (community) => {
  emit('select', community)
}

const handleCreate = () => {
  emit('create')
}

const toggleSection = (id) => {
  expandedState.value = {
    ...expandedState.value,
    [id]: !expandedState.value[id]
  }
}

const isExpanded = (id) => expandedState.value[id] !== false
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__header">
      <div class="sidebar__title">社区管理</div>
    </div>
    <button class="sidebar__create" type="button" @click="handleCreate">
      <span>＋ 创建社区</span>
    </button>
    <div class="sidebar__sections">
      <section
        v-for="section in sections"
        :key="section.id"
        class="sidebar-section"
      >
        <div class="sidebar-section__title" @click="toggleSection(section.id)">
          <div class="sidebar-section__info">
            <span>{{ section.title }}</span>
            <span class="sidebar-section__count">{{ section.count }}</span>
          </div>
          <el-icon
            class="sidebar-section__arrow"
            :class="{ 'sidebar-section__arrow--expanded': isExpanded(section.id) }"
          >
            <component :is="isExpanded(section.id) ? ArrowUpBold : ArrowDownBold" />
          </el-icon>
        </div>
        <div class="sidebar-section__list" v-show="isExpanded(section.id)">
          <article
            v-for="community in section.items"
            :key="community.id"
            class="community-card"
            :class="{ 'community-card--selected': community.id === selectedCommunityId }"
            @click="handleSelect(community)"
          >
            <img
              v-if="community.logo"
              class="community-card__logo"
              :src="community.logo"
              :alt="community.name"
            />
            <div v-else class="community-card__logo community-card__logo--placeholder">
              {{ community.name?.charAt(0) || '社' }}
            </div>
            <div class="community-card__info">
              <p class="community-card__name">{{ community.name }}</p>
              <p class="community-card__meta">{{ community.memberCount }}成员</p>
            </div>
          </article>
        </div>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 260px;
  background: #f7f8fa;
  border-right: 1px solid #eff0f2;
  padding: 24px 16px;
  box-sizing: border-box;
}

.sidebar__header {
  margin-bottom: 16px;
}

.sidebar__title {
  font-size: 18px;
  font-weight: 600;
  color: #1b1d29;
}

.sidebar__create {
  width: 100%;
  border: none;
  background: #ffffff;
  border-radius: 8px;
  padding: 12px 0;
  font-size: 14px;
  font-weight: 500;
  color: #1b1d29;
  cursor: pointer;
  transition: box-shadow 0.2s ease;
  box-shadow: 0 2px 6px rgba(12, 17, 29, 0.06);
}

.sidebar__create:hover {
  box-shadow: 0 4px 12px rgba(12, 17, 29, 0.08);
}

.sidebar__sections {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.sidebar-section__title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 4px 0;
  cursor: pointer;
}

.sidebar-section__info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #333;
}

.sidebar-section__count {
  font-size: 13px;
}

.sidebar-section__arrow {
  color: #c2c7d6;
  transition: color 0.2s ease;
  font-size: 16px;
}

.sidebar-section__arrow--expanded {
  color: #3d8af5;
}

.community-card {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 8px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.community-card:hover {
  background: rgba(61, 138, 245, 0.08);
}

.community-card--selected {
  background: #fff;
  box-shadow: 0 4px 10px rgba(12, 17, 29, 0.08);
}

.community-card__logo {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  object-fit: cover;
}

.community-card__logo--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #dbe4ff 0%, #f5f7ff 100%);
  color: #3d8af5;
  font-weight: 600;
  font-size: 16px;
}

.community-card__name {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: #1b1d29;
}

.community-card__meta {
  margin: 2px 0 0 0;
  font-size: 12px;
  color: #a0a7ba;
}
</style>

