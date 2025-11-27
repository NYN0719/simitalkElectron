<template>
  <div ref="chartRef" class="base-echarts" :style="{ width: width, height: height }"></div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, markRaw } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  options: {
    type: Object,
    required: true,
    default: () => ({})
  },
  width: {
    type: String,
    default: '100%'
  },
  height: {
    type: String,
    default: '100%'
  },
  theme: {
    type: [String, Object],
    default: ''
  }
})

const chartRef = ref(null)
const chartInstance = ref(null)

const initChart = () => {
  if (chartRef.value) {
    // 使用 markRaw 避免 vue 深度监听 chart 实例，提升性能
    chartInstance.value = markRaw(echarts.init(chartRef.value, props.theme))
    setOptions()
    
    window.addEventListener('resize', resizeHandler)
  }
}

const defaultOptions = {
  grid: {
    top: '10%',
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: '#999' }
  },
  yAxis: {
    type: 'value',
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: {
      lineStyle: { type: 'dashed', color: '#eee' }
    }
  },
  tooltip: {
    trigger: 'axis',
    confine: true
  }
}

const isObject = (item) => {
  return (item && typeof item === 'object' && !Array.isArray(item))
}

const mergeDeep = (target, source) => {
  let output = Object.assign({}, target)
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target))
          Object.assign(output, { [key]: source[key] })
        else
          output[key] = mergeDeep(target[key], source[key])
      } else {
        Object.assign(output, { [key]: source[key] })
      }
    })
  }
  return output
}

const setOptions = () => {
  if (chartInstance.value && props.options) {
    const finalOptions = mergeDeep(defaultOptions, props.options)
    chartInstance.value.setOption(finalOptions, true)
  }
}

const resizeHandler = () => {
  chartInstance.value?.resize()
}

watch(() => props.options, () => {
  setOptions()
}, { deep: true })

onMounted(() => {
  initChart()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeHandler)
  chartInstance.value?.dispose()
})

defineExpose({
  chartInstance,
  resize: resizeHandler
})
</script>

<style scoped>
.base-echarts {
  overflow: hidden;
}
</style>

