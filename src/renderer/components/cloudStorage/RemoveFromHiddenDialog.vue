<template>
    <el-dialog
        v-model="visible"
        :title="getI18nPath('selectDestination')"
        width="600px"
        :close-on-click-modal="false"
    >
        <div class="dialog-content">
            <h3 class="section-title">{{ getI18nPath('personalSpace') }}</h3>
            <div class="tree-container">
                <el-tree
                    ref="treeRef"
                    :data="treeData"
                    :props="treeProps"
                    :load="loadNode"
                    lazy
                    node-key="id"
                    :highlight-current="true"
                    :expand-on-click-node="false"
                    @node-click="handleNodeClick"
                >
                    <template #default="{ node, data }">
                        <span class="custom-tree-node">
                            <el-icon class="folder-icon"><Folder /></el-icon>
                            <span class="node-label" :title="node.label">{{ node.label }}</span>
                        </span>
                    </template>
                </el-tree>
            </div>
        </div>

        <template #footer>
            <div class="dialog-footer">
                <el-button @click="handleClose">{{ getI18nPath('cancel') }}</el-button>
                <el-button type="primary" @click="handleConfirm" :disabled="!selectedNode">
                    {{ getI18nPath('confirm') }}
                </el-button>
            </div>
        </template>
    </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Folder } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    hiddenSpaceId: {
        type: [String, Number],
        required: true
    },
    selectedFiles: {
        type: Array,
        default: () => []
    }
})

const emit = defineEmits(['update:modelValue', 'confirm'])

const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
})

const treeRef = ref(null)
const treeData = ref([])
const selectedNode = ref(null)
const loading = ref(false)

// 树形组件配置
const treeProps = {
    label: 'name',
    children: 'children',
    isLeaf: 'isLeaf'
}

// 初始化根节点
watch(visible, async (val) => {
    if (val) {
        selectedNode.value = null
        await loadRootNodes()
    }
})

// 加载根节点（个人空间）
const loadRootNodes = async () => {
    try {
        loading.value = true
        const result = await useAsyncData('searchCloudStorageFile', {
            spaceType: 1, // 个人空间
            parentId: 0,
            pageNum: 1,
            pageSize: 1000
        })

        if (result && result.resultCode == '200' && result.content) {
            // 只显示文件夹
            const folders = result.content.page.list.filter(item => item.nodeType === 2)
            treeData.value = folders.map(folder => ({
                id: folder.id,
                name: folder.fileName,
                parentId: folder.parentId,
                isLeaf: false // 假设所有文件夹都可能有子文件夹
            }))
            
            // 添加根节点
            if (treeData.value.length === 0) {
                treeData.value = [{
                    id: 0,
                    name: getI18nPath('personalSpace'),
                    parentId: null,
                    isLeaf: false
                }]
            }
        }
    } catch (error) {
        console.error('加载根节点失败:', error)
        createMessage(getI18nPath('loadFailed'))
    } finally {
        loading.value = false
    }
}

// 懒加载子节点
const loadNode = async (node, resolve) => {
    // 如果是根节点，直接返回已加载的数据
    if (node.level === 0) {
        return resolve(treeData.value)
    }
    try {
        const params = {
            spaceType: 1, // 个人空间
            pageNum: 1,
            pageSize: 1000
        }
        if(node.data.id!=undefined) {
            params.parentId = node.data.id
        }
        const result = await useAsyncData('searchCloudStorageFile', params)

        if (result && result.resultCode ==='200' && result.content) {
            console.log('加载子节点结果:', result)
            // 只显示文件夹
            const folders = result.content.page.list.filter(item => item.nodeType === 2)
            const children = folders.map(folder => ({
                id: folder.id,
                name: folder.fileName,
                parentId: folder.parentId,
                isLeaf: false
            }))
            
            // 如果没有子文件夹，标记为叶子节点
            if (children.length === 0) {
                node.data.isLeaf = true
            }
            
            resolve(children)
        } else {
            resolve([])
        }
    } catch (error) {
        console.error('加载子节点失败:', error)
        resolve([])
    }
}

// 处理节点点击
const handleNodeClick = (data, node) => {
    selectedNode.value = data
}

// 关闭对话框
const handleClose = () => {
    visible.value = false
    selectedNode.value = null
}

// 确认移除
const handleConfirm = async () => {
    if (!selectedNode.value) {
        createMessage(getI18nPath('pleaseSelectFolder'))
        return
    }

    try {
        loading.value = true
        const result = await useAsyncData('removeHiddenSpace', {
            hiddenSpaceId: props.hiddenSpaceId,
            personalParentId: selectedNode.value.id
        })

        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('removeSuccess'))
            handleClose()
            emit('confirm', selectedNode.value)
        } else {
            createMessage(result?.resultDesc || getI18nPath('removeFailed'))
        }
    } catch (error) {
        console.error('移除隐藏空间失败:', error)
        createMessage(getI18nPath('removeFailed'))
    } finally {
        loading.value = false
    }
}
</script>

<style lang="less" scoped>
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.dialog-content {
    min-height: 400px;
    max-height: 500px;
    overflow-y: auto;
    .section-title {
        font-size: 14px;
        font-weight: 600;
        margin-bottom: 12px;
    }
    .tree-container {
        height: 100%;
        overflow-y: auto;
        overflow-x: hidden;

        border: 1px solid #dcdfe6;
        border-radius: 4px;
        padding: 12px;

        .custom-tree-node {
            display: flex;
            align-items: center;
            flex: 1;
            padding-right: 8px;
            box-sizing: border-box;
            min-width: 0;
            
            .folder-icon {
                margin-right: 8px;
                color: #409eff;
                font-size: 16px;
                flex-shrink: 0;
            }

            .node-label {
                font-size: 14px;
                color: #606266;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                flex: 1;
                min-width: 0;
            }
        }

        :deep(.el-tree-node__content) {
            height: 36px;
            
            &:hover {
                background-color: #f5f7fa;
            }
        }

        :deep(.el-tree-node.is-current > .el-tree-node__content) {
            background-color: #e6f7ff;
        }
    }
}

.dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}
</style>
