<template>
    <div 
        :class="['file-item', { 'fileSelected': selected }]" 
        @click="handleClick"
        @dblclick="handleDoubleClick" 
        @contextmenu="handleContextMenu"
    >
        <div class="file-icon">
            <img class="file-img" :class="{filewidth:!item.isFolder}" :src="fileIcon" :alt="item.name">
            <!-- 文件夹类型徽章（仅文件夹显示） -->
            <div v-if="item.isFolder" class="folder-badge" :class="'badge-' + (item.type || 'normal')">
                <img v-if="badgeIcon" :src="badgeIcon" :alt="item.type" class="badge-icon">
            </div>
            <!-- 已分享标识 -->
            <div v-if="item.sharedOutFlag === 1" class="shared-badge" :class="{filePos:!item.isFolder}">
                {{ getI18nPath('shared') }}
            </div>
        </div>
        <div class="file-name" :title="item.name">{{ item.name }}</div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import useI18nPath from '@/hook/useI18n'
import { getFileTypeImagesByUrl } from '@/common/utils/file'
// 文件夹图标 - 统一使用一个图标
import folderIcon from '@/assets/images/cloudStorage/folder.png'
// 徽章图标
import iconShare from '@/assets/images/cloudStorage/icon-share.png'
import iconLock from '@/assets/images/cloudStorage/icon-lock.png'
import iconCollect from '@/assets/images/cloudStorage/icon-collect.png'
import FileItem from '../collect/MessageTypes/FileItem.vue'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
    item: {
        type: Object,
        required: true
    },
    selected: {
        type: Boolean,
        default: false
    }
})

// Emits
const emit = defineEmits(['click', 'dblclick', 'contextmenu'])

// 获取文件图标
const fileIcon = computed(() => {
    // nodeType === 1 表示文件，否则是文件夹
    if (props.item.nodeType === 1) {
        // 文件：根据文件 URL 或名称获取对应的文件类型图标
        return getFileTypeImagesByUrl(props.item.fileUrl || props.item.name)
    } else {
        // 文件夹：统一返回 folder 图标，通过徽章区分类型
        return folderIcon
    }
})

// 获取徽章图标（仅文件夹显示）
const badgeIcon = computed(() => {
    // 只有文件夹才显示徽章
    if (props.item.nodeType === 1) {
        return ''
    }
    
    switch (props.item.type) {
        case 'shared':
            return iconShare
        case 'hidden':
            return iconLock
        case 'package':
            return iconCollect
        default:
            return ''
    }
})

// 处理点击
const handleClick = () => {
    emit('click', props.item)
}

// 处理双击
const handleDoubleClick = () => {
    emit('dblclick', props.item)
}

// 处理右键菜单
const handleContextMenu = (event) => {
    emit('contextmenu', event, props.item)
}
</script>

<style lang="less" scoped>
.file-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s;
    user-select: none;

    &:hover {
        background-color: #f0f0f0;
    }

    &.fileSelected {
        background-color: #e8e8e8;
    }

    .file-icon {
        position: relative;
        width: 60px;
        height: 60px;
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        justify-content: center;

        .file-img {
            width: 60px;
            // height: 60px;
        }
        .filewidth{
            width: 50px;
        }

        img {
            object-fit: contain;
        }

        .folder-badge {
            position: absolute;
            top: 57%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;

            .badge-icon {
                width: 18px;
                height: 18px;
                object-fit: contain;
                filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
                display: block;
            }
        }

        .shared-badge {
            position: absolute;
            bottom: 5px;
            right: 0;
            background: rgba(0, 0, 0, 0.5);
            color: #ffffff;
            font-size: 10px;
            padding: 3px 5px;
            border-radius: 4px 0 0 0;
            font-weight: 500;
            letter-spacing: 0.5px;
            transition: all 0.3s ease;
        }
        .filePos{
             right: 7px;
             bottom: 0px;
        }
    }

    .file-name {
        width: 100%;
        font-size: 13px;
        color: #333;
        text-align: center;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        word-break: break-all;
        line-height: 1.2;
    }
}
</style>
