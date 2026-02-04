<template>
    <div class="breadcrumb">
        <el-breadcrumb separator="/" class="breadcrumb-wrapper">
            <!-- 始终显示第一项（根节点） -->
            <el-breadcrumb-item 
                v-if="displayItems[0]"
                :key="0"
                :class="{ 'active': breadcrumbList.length === 1 }"
                @click="handleClick(displayItems[0], 0)"
            >
                <span class="breadcrumb-text">{{ displayItems[0].name }}</span>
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
                <span class="breadcrumb-text">{{ item.name }}</span>
            </el-breadcrumb-item>

            <!-- 始终显示最后一项（当前节点） -->
            <el-breadcrumb-item 
                v-if="lastItem && breadcrumbList.length > 1"
                :key="breadcrumbList.length - 1"
                class="active"
                @click="handleClick(lastItem, breadcrumbList.length - 1)"
            >
                <span class="breadcrumb-text">{{ lastItem.name }}</span>
            </el-breadcrumb-item>
        </el-breadcrumb>
        <el-button :icon="Refresh" circle size="small" @click="handleRefresh" class="refresh-btn" />
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { Refresh } from '@element-plus/icons-vue'

// Props
const props = defineProps({
    breadcrumbList: {
        type: Array,
        required: true,
        default: () => []
    },
    maxVisibleItems: {
        type: Number,
        default: 5  // 最多显示的面包屑项数量（包括首尾，中间会省略）
    }
})

// Emits
const emit = defineEmits(['item-click', 'refresh'])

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
    emit('refresh')
}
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
    
    .breadcrumb-wrapper {
        flex: 1;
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
        width: 100%;
    }

    :deep(.el-breadcrumb__item) {
        // display: block;
        cursor: pointer;
        flex-shrink: 1;
        min-width: 0; // 关键：允许缩小到更小
        max-width: calc((100vw - 456px) / 5); // 单个面包屑项最大宽度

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

    .refresh-btn {
        flex-shrink: 0; // 刷新按钮不缩小
    }
}
</style>
