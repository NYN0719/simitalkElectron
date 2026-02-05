<template>
    <div class="breadcrumb" ref="breadcrumbRef" :style="breadcrumbStyles">
        <el-breadcrumb separator="/" class="breadcrumb-wrapper">
            <!-- 始终显示第一项（根节点） -->
            <el-breadcrumb-item 
                v-if="displayItems[0]"
                :key="0"
                :class="{ 'active': breadcrumbList.length === 1 }"
                @click="handleClick(displayItems[0], 0)"
            >
                <span class="breadcrumb-text" :title="displayItems[0].name">{{ displayItems[0].name }}</span>
            </el-breadcrumb-item>

            <!-- 如果有省略，显示省略号 -->
            <el-breadcrumb-item v-if="hasEllipsis" class="ellipsis-item">
                <span>...</span>
            </el-breadcrumb-item>

            <!-- 显示中间项 -->
            <el-breadcrumb-item 
                v-for="(item, index) in middleItems" 
                :key="item.originalIndex"
                @click="handleClick(item, item.originalIndex)"
            >
                <span class="breadcrumb-text" :title="item.name">{{ item.name }}</span>
            </el-breadcrumb-item>

            <!-- 始终显示最后一项（当前节点） -->
            <el-breadcrumb-item 
                v-if="lastItem && breadcrumbList.length > 1"
                :key="breadcrumbList.length - 1"
                class="active"
                @click="handleClick(lastItem, breadcrumbList.length - 1)"
            >
                <span class="breadcrumb-text" :title="lastItem.name">{{ lastItem.name }}</span>
            </el-breadcrumb-item>
        </el-breadcrumb>
        <el-icon :class="['refresh-icon', { rotating: isRefreshing }]" @click="handleRefresh">
            <RefreshRight />
        </el-icon>
    </div>
</template>

<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { RefreshRight } from '@element-plus/icons-vue'

// Props
const props = defineProps({
    breadcrumbList: {
        type: Array,
        required: true,
        default: () => []
    },
    maxVisibleItems: {
        type: Number,
        default: 10  // 最多显示的面包屑项数量（包括首尾，中间会省略）
    }
})

// Emits
const emit = defineEmits(['item-click', 'refresh'])

// 容器 ref
const breadcrumbRef = ref(null)

// 刷新旋转状态
const isRefreshing = ref(false)

// CSS 变量
const itemMaxWidth = ref('200px')

// 计算 CSS 样式
const breadcrumbStyles = computed(() => ({
    '--item-max-width': itemMaxWidth.value
}))

// 计算显示的面包屑项
const displayItems = computed(() => {
    return props.breadcrumbList
})

// 是否需要显示省略号
const hasEllipsis = computed(() => {
    return props.breadcrumbList.length > props.maxVisibleItems
})

// 中间显示的项
const middleItems = computed(() => {
    const total = props.breadcrumbList.length
    
    // 如果总数小于等于最大显示数，显示所有中间项（除了首尾）
    if (total <= props.maxVisibleItems) {
        return props.breadcrumbList.slice(1, -1).map((item, index) => ({
            ...item,
            originalIndex: index + 1
        }))
    }
    
    // 需要省略：保留首尾，中间显示最后几项
    // 例如：maxVisibleItems=5，显示 [0, ..., n-3, n-2, n-1]
    const middleCount = props.maxVisibleItems - 2  // 减去首尾两项
    const startIndex = total - middleCount - 1
    
    return props.breadcrumbList.slice(startIndex, -1).map((item, index) => ({
        ...item,
        originalIndex: startIndex + index
    }))
})

// 最后一项
const lastItem = computed(() => {
    return props.breadcrumbList[props.breadcrumbList.length - 1]
})

// 处理面包屑项点击
const handleClick = (item, index) => {
    // 如果点击的是最后一项（当前项），不触发事件
    if (index === props.breadcrumbList.length - 1) return
    
    emit('item-click', item, index)
}

// 处理刷新按钮点击
const handleRefresh = () => {
    isRefreshing.value = true
    
    // 800ms 后停止旋转动画
    setTimeout(() => {
        isRefreshing.value = false
    }, 500)
    
    emit('refresh')
}

// 计算面包屑项最大宽度
const calculateItemWidth = () => {
    if (!breadcrumbRef.value) return
    
    const container = breadcrumbRef.value
    const containerWidth = container.offsetWidth
    
    // 预留空间：left padding(32px) + right padding(32px) + 刷新按钮(32px) + gap(12px) = 108px
    const reservedWidth = 108
    
    // 可用宽度
    const availableWidth = containerWidth - reservedWidth
    
    // 显示的项数（包括省略号）
    const visibleCount = Math.min(props.breadcrumbList.length, props.maxVisibleItems)
    
    // 分隔符宽度约 20px，省略号宽度约 40px
    const separatorWidth = 20
    const ellipsisWidth = hasEllipsis.value ? 40 : 0
    
    // 计算每项的平均宽度
    const totalSeparatorWidth = (visibleCount - 1) * separatorWidth
    const itemsWidth = availableWidth - totalSeparatorWidth - ellipsisWidth
    const avgItemWidth = Math.floor(itemsWidth / visibleCount)
    
    // 设置最大宽度，但不超过 250px，不小于 60px
    const maxWidth = Math.max(60, Math.min(250, avgItemWidth))
    itemMaxWidth.value = `${maxWidth}px`
}

// ResizeObserver
let resizeObserver = null

// 生命周期
onMounted(() => {
    // 初始计算
    calculateItemWidth()
    
    // 监听容器大小变化
    if (breadcrumbRef.value) {
        resizeObserver = new ResizeObserver(() => {
            calculateItemWidth()
        })
        resizeObserver.observe(breadcrumbRef.value)
    }
    
    // 监听窗口大小变化
    window.addEventListener('resize', calculateItemWidth)
})

onBeforeUnmount(() => {
    if (resizeObserver && breadcrumbRef.value) {
        resizeObserver.unobserve(breadcrumbRef.value)
        resizeObserver.disconnect()
    }
    window.removeEventListener('resize', calculateItemWidth)
})

// 监听面包屑列表变化
watch(() => props.breadcrumbList.length, () => {
    calculateItemWidth()
})
</script>

<style lang="less" scoped>
.breadcrumb {
    padding: 2px 32px;
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    width: 100%;
    box-sizing: border-box;
    overflow: hidden; // 防止内容溢出
    margin-bottom: 12px;
    .breadcrumb-wrapper {
        // flex: 1;
        min-width: 0;
        max-width: 100%; // 减去刷新按钮和间隙的宽度
        overflow: hidden;
    }

    :deep(.el-breadcrumb) {
        font-size: 14px;
        display: flex;
        align-items: center;
        flex-wrap: nowrap;
        overflow: hidden;
        // width: 100%;
    }

    :deep(.el-breadcrumb__item) {
        cursor: pointer;
        flex-shrink: 1;
        min-width: 0;
        max-width: var(--item-max-width, 150px); // 使用 CSS 变量，动态计算

        .el-breadcrumb__inner {
            display: block;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .breadcrumb-text {
            display: block;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        &:not(.active):not(.ellipsis-item):hover {
            color: #1890ff;
        }

        &.active {
            .el-breadcrumb__inner {
                color: #333;
                font-weight: 500;
            }
        }

        &.ellipsis-item {
            cursor: default;
            flex-shrink: 0;
            max-width: none;
            
            .el-breadcrumb__inner {
                color: #999;
            }

            &:hover {
                color: inherit;
            }
        }
    }

    .refresh-icon {
        flex-shrink: 0;
        font-size: 16px;
        color: #000;
        cursor: pointer;
        margin-left: 10px;
        &:hover {
            color: #409eff;
        }

        &.rotating {
            animation: rotate 0.8s linear;
        }
    }

    @keyframes rotate {
        from {
            transform: rotate(0deg);
        }
        to {
            transform: rotate(360deg);
        }
    }
}
</style>
