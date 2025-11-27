<template>
  <div class="community-stats">
    <!-- 头部信息 -->
    <div class="stats-header">
      <div class="community-info">
        <h1 class="community-name">社区数据</h1>
      </div>
      
      <div class="section-divider"></div>

      <!-- <div class="sub-section">
        <h2 class="section-title">超级群管理</h2>
        <p class="section-subtitle">当前超级群 ({{ superGroupCount }}/{{ superGroupLimit }})</p>
      </div> -->
    </div>

    <!-- 数据卡片 -->
    <div class="stats-cards">
      <div class="card" v-for="(item, index) in statCards" :key="index">
        <div class="card-title">{{ item.title }}</div>
        <div class="card-value">{{ item.value }}</div>
      </div>
    </div>

    <div class="condition">
      <el-radio-group v-model="days" size="small">
        <el-radio-button :label="7">7天</el-radio-button>
        <el-radio-button :label="30">30天</el-radio-button>
        <el-radio-button :label="90">90天</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 图表区域 -->
    <div class="charts-container">
      <div class="chart-wrapper">
        <div class="chart-title">成员增长趋势</div>
        <div class="chart-content">
          <BaseECharts :options="memberGrowthOptions" />
        </div>
      </div>
      <div class="chart-wrapper">
        <div class="chart-title">社区访问趋势</div>
        <div class="chart-content">
          <BaseECharts :options="visitTrendOptions" />
        </div>
      </div>
      <div class="chart-wrapper">
        <div class="chart-title">内容发布热度</div>
        <div class="chart-content">
          <BaseECharts :options="contentHeatOptions" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from 'vue'
import BaseECharts from '@/components/common/BaseECharts.vue'
import { useAsyncData } from '@/api'
import { ElMessage } from 'element-plus'

const props = defineProps({
  communityId: {
    type: [String, Number],
    default: ''
  }
})

const selectedCommunity = inject('selectedCommunity')

// Mock Data / State
const superGroupCount = ref(5)
const superGroupLimit = ref(10)
const days = ref(7)

const statsData = ref({})

const statCards = computed(() => [
  { title: '社区浏览量', value: statsData.value.viewNum },
  { title: '社区总人数', value: statsData.value.currentNum },
  { title: '7日内新增', value: statsData.value.newUserCount },
  { title: '内容总数', value: statsData.value.communityPostCount }
])

// Chart Options
const memberGrowthOptions = ref({})
const visitTrendOptions = ref({})
const contentHeatOptions = ref({})

// 预留加载数据方法
const loadData = async () => {
  // TODO: 调用实际接口
  // const stats = await getCommunityStats(selectedCommunity.value.id)
  // statsData.value = stats
  const {data} = await useAsyncData('communityData', {
    communityId: selectedCommunity.value.id,
    days: days.value
  })
  console.log(data)
  if (data.resultCode == 200) {
    statsData.value = data.content
  } else {
    ElMessage.error(data.resultDesc)
  }
  initCharts()
}

const initCharts = () => {
  // 成员增长趋势配置
  memberGrowthOptions.value = {
    xAxis: {
      data: statsData.value.newUserLineData.x,
    },
    series: [
      {
        name: '新增成员',
        type: 'line',
        smooth: true,
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 6,
        data: statsData.value.newUserLineData.y,
        itemStyle: { color: '#a389ff' },
        lineStyle: { width: 3 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(163, 137, 255, 0.2)' },
              { offset: 1, color: 'rgba(163, 137, 255, 0)' }
            ]
          }
        }
      }
    ]
  }

  // 社区访问趋势配置
  visitTrendOptions.value = {
    xAxis: {
      data: statsData.value.communityVisitLineData.x,
    },
    series: [
      {
        name: '访问量',
        type: 'line',
        smooth: true,
        showSymbol: true,
        symbol: 'circle',
        symbolSize: 6,
        data: statsData.value.communityVisitLineData.y,
        itemStyle: { color: '#5b9cff' }, 
        lineStyle: { width: 3 },
         areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(91, 156, 255, 0.2)' },
              { offset: 1, color: 'rgba(91, 156, 255, 0)' }
            ]
          }
        }
      }
    ]
  }

  // 内容发布热度配置
  contentHeatOptions.value = {
    xAxis: {
      data: statsData.value.postSendLineData.x,
    },
    series: [
      {
        name: '发布数',
        type: 'bar',
        barWidth: '40%',
        data: statsData.value.postSendLineData.y,
        itemStyle: {
          color: '#ffa600', 
          borderRadius: [4, 4, 0, 0]
        }
      }
    ]
  }
}

watch(() => props.communityId, (newVal) => {
  if (newVal) {
    loadData()
  }
})

watch(days, () => {
  loadData()
})

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.community-stats {
  padding: 20px;
  background-color: #fff;
  min-height: 100%;
  box-sizing: border-box;
}

.stats-header {
  margin-bottom: 30px;
}

.community-info {
  margin-bottom: 15px;
}

.community-name {
  font-size: 20px;
  font-weight: bold;
  color: #1a1a1a;
  margin: 0 0 4px 0;
}

.member-count {
  font-size: 14px;
  color: #666;
  margin: 0;
}

.section-divider {
  height: 1px;
  background-color: #eee;
  margin: 15px 0;
}

.sub-section {
  margin-top: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: bold;
  color: #1a1a1a;
  margin: 0 0 4px 0;
}

.section-subtitle {
  font-size: 12px;
  color: #999;
  margin: 0;
}

.stats-cards {
  display: flex;
  gap: 20px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.card {
  flex: 1;
  min-width: 200px;
  background: #fff;
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 30px 20px;
  text-align: center;
  transition: all 0.3s ease;
}

.card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.card-title {
  font-size: 16px;
  font-weight: bold;
  color: #1a1a1a;
  margin-bottom: 15px;
}

.card-value {
  font-size: 24px;
  color: #333;
  font-family: 'DIN', sans-serif; /* 假设有数字字体，如果没有则回退 */
}

.condition {
  margin-bottom: 20px;
  text-align: right;
}

.charts-container {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
}

.chart-wrapper {
  flex: 1;
  min-width: 300px;
  background: #f9f9f9; /* 浅灰背景 */
  border-radius: 12px;
  padding: 20px;
}

.chart-title {
  font-size: 14px;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
}

.chart-content {
  height: 250px;
  width: 100%;
}
</style>
