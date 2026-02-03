<template>
    <div class="breadcrumb">
        <el-breadcrumb separator="/">
            <el-breadcrumb-item 
                v-for="(item, index) in breadcrumbList" 
                :key="index"
                :class="{ 'active': index === breadcrumbList.length - 1 }"
                @click="handleClick(item, index)"
            >
                {{ item.name }}
            </el-breadcrumb-item>
        </el-breadcrumb>
        <el-button :icon="Refresh" circle size="small" @click="handleRefresh" class="refresh-btn" />
    </div>
</template>

<script setup>
import { Refresh } from '@element-plus/icons-vue'

// Props
const props = defineProps({
    breadcrumbList: {
        type: Array,
        required: true,
        default: () => []
    }
})

// Emits
const emit = defineEmits(['item-click', 'refresh'])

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

    :deep(.el-breadcrumb) {
        flex: 1;
        font-size: 14px;
    }

    :deep(.el-breadcrumb__item) {
        cursor: pointer;

        &:not(.active):hover {
            color: #1890ff;
        }

        &.active {
            .el-breadcrumb__inner {
                color: #333;
                font-weight: 500;
            }
        }
    }

    .refresh-btn {
        margin-left: auto;
    }
}
</style>
