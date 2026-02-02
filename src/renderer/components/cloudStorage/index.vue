<template>
    <div class="cloud-storage">
        <!-- 顶部操作栏 -->
        <div class="storage-header">
            <h2 class="header-title">{{ spaceTitle }}</h2>
            <div class="header-actions">
                <el-button v-if="spaceType === 'personal'" type="primary" :icon="Plus" @click="handleUpload">
                    {{ getI18nPath('upload') }}
                </el-button>
                <el-button v-if="spaceType === 'personal'" :icon="FolderAdd" @click="handleCreateFolder">
                    {{ getI18nPath('createFolder') }}
                </el-button>
                <el-button :icon="Filter" @click="handleFilter">
                    {{ getI18nPath('filter') }}
                </el-button>
                <el-button :icon="Search" @click="handleSearch">
                    {{ getI18nPath('search') }}
                </el-button>
            </div>
        </div>

        <!-- 面包屑导航 -->
        <div class="breadcrumb">
            <el-breadcrumb separator="/">
                <el-breadcrumb-item v-for="(item, index) in breadcrumbList" :key="index"
                    :class="{ 'active': index === breadcrumbList.length - 1 }"
                    @click="handleBreadcrumbClick(item, index)">
                    {{ item.name }}
                </el-breadcrumb-item>
            </el-breadcrumb>
            <el-button :icon="Refresh" circle size="small" @click="handleRefresh" class="refresh-btn" />
        </div>

        <!-- 文件列表 -->
        <div class="file-list" v-loading="loading">
            <div v-for="item in fileList" :key="item.id"
                :class="['file-item', { 'fileSelected': selectedIds.has(item.id) }]" @click="handleFileClick(item)"
                @dblclick="handleFileDoubleClick(item)" @contextmenu="handleContextMenu($event, item)">
                <div class="file-icon">
                    <img class="file-img" :src="getFileIcon(item)" :alt="item.name">
                    <!-- 文件夹类型徽章 -->
                    <div v-if="item.isFolder" class="folder-badge" :class="'badge-' + (item.type || 'normal')">
                        <img v-if="getBadgeIcon(item.type)" :src="getBadgeIcon(item.type)" :alt="item.type"
                            class="badge-icon">
                    </div>
                </div>
                <div class="file-name" :title="item.name">{{ item.name }}</div>
            </div>

            <!-- 空状态 -->
            <div v-if="fileList.length === 0 && !loading" class="empty-state">
                <el-empty :description="getI18nPath('noFiles')" />
            </div>
        </div>

        <!-- 右键菜单 -->
        <ContextMenu ref="contextMenuRef" :item="currentContextItem" @action="handleMenuAction"
            @close="closeContextMenu" />

        <!-- 上传对话框 -->
        <el-dialog v-model="uploadDialogVisible" :title="getI18nPath('uploadFiles')" width="500px">
            <el-upload drag multiple :auto-upload="false" :on-change="handleFileChange" :file-list="uploadFileList">
                <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                <div class="el-upload__text">
                    {{ getI18nPath('dragOrClick') }}
                </div>
            </el-upload>
            <template #footer>
                <el-button @click="uploadDialogVisible = false">
                    {{ getI18nPath('cancel') }}
                </el-button>
                <el-button type="primary" @click="confirmUpload">
                    {{ getI18nPath('confirm') }}
                </el-button>
            </template>
        </el-dialog>

        <!-- 新建文件夹对话框 -->
        <el-dialog v-model="createFolderDialogVisible" :title="getI18nPath('createFolder')" width="400px">
            <el-input v-model="newFolderName" :placeholder="getI18nPath('enterFolderName')"
                @keyup.enter="confirmCreateFolder" />
            <template #footer>
                <el-button @click="createFolderDialogVisible = false">
                    {{ getI18nPath('cancel') }}
                </el-button>
                <el-button type="primary" @click="confirmCreateFolder">
                    {{ getI18nPath('confirm') }}
                </el-button>
            </template>
        </el-dialog>

        <!-- 重命名对话框 -->
        <el-dialog v-model="renameDialogVisible" :title="getI18nPath('rename')" width="400px">
            <el-input v-model="renameName" :placeholder="getI18nPath('enterNewName')" @keyup.enter="confirmRename" />
            <template #footer>
                <el-button @click="renameDialogVisible = false">
                    {{ getI18nPath('cancel') }}
                </el-button>
                <el-button type="primary" @click="confirmRename">
                    {{ getI18nPath('confirm') }}
                </el-button>
            </template>
        </el-dialog>

        <!-- 详情对话框 -->
        <el-dialog 
            v-model="detailDialogVisible" 
            :title="getI18nPath('detailTitle')"
            width="500px"
            class="detail-dialog"
        >
            <div v-if="detailItem" class="detail-content">
                <!-- 文件图标 -->
                <div class="detail-icon">
                    <img :src="getFileIcon(detailItem)" :alt="detailItem.name">
                </div>
                
                <!-- 文件名 -->
                <h3 class="detail-name">{{ detailItem.name }}</h3>
                
                <!-- 详细信息列表 -->
                <div class="detail-list">
                    <div class="detail-item">
                        <span class="detail-label">{{ getI18nPath('fileType') }}:</span>
                        <span class="detail-value">{{ detailItem.isFolder ? getI18nPath('typeFolder') : getI18nPath('typeFile') }}</span>
                    </div>
                    
                    <div class="detail-item" v-if="detailItem.shareStatus">
                        <span class="detail-label">{{ getI18nPath('shareStatus') }}:</span>
                        <span class="detail-value link">{{ getI18nPath('viewShare') }}</span>
                    </div>
                    
                    <div class="detail-item">
                        <span class="detail-label">{{ getI18nPath('fileSize') }}:</span>
                        <span class="detail-value">{{ formatFileSize(detailItem.size) }}</span>
                    </div>
                    
                    <div class="detail-item" v-if="detailItem.isFolder && (detailItem.fileCount || detailItem.folderCount)">
                        <span class="detail-label">{{ getI18nPath('contains') }}:</span>
                        <span class="detail-value">
                            {{ detailItem.fileCount || 0 }}{{ getI18nPath('fileCount') }}，
                            {{ detailItem.folderCount || 0 }}{{ getI18nPath('folderCount') }}
                        </span>
                    </div>
                    
                    <div class="detail-item">
                        <span class="detail-label">{{ getI18nPath('modifyTime') }}:</span>
                        <span class="detail-value">{{ formatDate(detailItem.modifyTime) }}</span>
                    </div>
                </div>
            </div>
        </el-dialog>

        <!-- 授权访问对话框 -->
        <AuthorizeDialog
            v-model="authorizeDialogVisible"
            :file-item="authorizeItem"
            @confirm="handleAuthorizeConfirm"
        />
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
    Plus,
    FolderAdd,
    Filter,
    Search,
    Refresh,
    UploadFilled
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import useI18nPath from '@/hook/useI18n'
import ContextMenu from './ContextMenu.vue'
import AuthorizeDialog from './AuthorizeDialog.vue'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'
import fetchObj from '@/api/fetchObj'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
    spaceType: {
        type: String,
        default: 'personal' // personal | shared | hidden
    }
})

// 计算属性
const spaceTitle = computed(() => {
    return getI18nPath('cloudDrive')
})

// 响应式数据
const loading = ref(false)
const fileList = ref([])
const selectedIds = ref(new Set())
const currentFolder = ref(null)
const breadcrumbList = ref([
    { id: 'root', name: getI18nPath('cloudDrive'), path: '/' }
])

// 右键菜单
const contextMenuRef = ref(null)
const currentContextItem = ref(null)

// 对话框
const uploadDialogVisible = ref(false)
const createFolderDialogVisible = ref(false)
const renameDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const authorizeDialogVisible = ref(false)
const uploadFileList = ref([])
const newFolderName = ref('')
const renameName = ref('')
const detailItem = ref(null)
const authorizeItem = ref(null)

// 文件夹图标 - 统一使用一个图标
import folderIcon from '@/assets/images/cloudStorage/folder.png'
// 徽章图标
import iconShare from '@/assets/images/cloudStorage/icon-share.png'
import iconLock from '@/assets/images/cloudStorage/icon-lock.png'
import iconCollect from '@/assets/images/cloudStorage/icon-collect.png'

// 获取文件图标
const getFileIcon = (item) => {
    // 统一返回 folder 图标，通过徽章区分类型
    return folderIcon
}

// 获取徽章图标
const getBadgeIcon = (type) => {
    switch (type) {
        case 'shared':
            return iconShare
        case 'hidden':
            return iconLock
        case 'package':
            return iconCollect
        default:
            return ''
    }
}

// 加载文件列表
const loadFileList = async () => {
    loading.value = true
    try {
        // 根据 props.spaceType 映射到接口的 spaceType
        // 'personal' -> 1 (个人), 'hidden' -> 2 (隐藏), 'shared' -> 3 (分享)
        let spaceType = 1 // 默认个人空间
        if (props.spaceType === 'personal') {
            spaceType = 1 // 个人空间
        } else if (props.spaceType === 'hidden') {
            spaceType = 2 // 隐藏空间
        } else if (props.spaceType === 'shared') {
            spaceType = 3 // 分享空间
        }

        const params = {
            spaceType,
            pageNum: 1,
            pageSize: 100, // 一次加载100条
        }

        // 如果在子文件夹中，添加 parentId
        if (currentFolder.value && currentFolder.value.id) {
            params.parentId = currentFolder.value.id
        }

        // 调用 API 查询文件列表
        const result = await useAsyncData({
            ...fetchObj.searchCloudStorageFile,
            params
        })

        if (result && result.resultCode === '200' && result.content?.page?.list) {
            // 处理返回的数据，映射到组件需要的格式
            fileList.value = result.content.page.list.map(item => ({
                id: item.id,
                name: item.fileName,
                isFolder: item.nodeType === 2, // 2表示文件夹
                type: getNodeType(item), // 根据sharedOutFlag等判断类型
                size: item.fileSize,
                fileCount: 0, // API没返回，默认0
                folderCount: 0, // API没返回，默认0
                shareStatus: item.sharedOutFlag === 1, // 1表示已分享
                modifyTime: new Date(item.updateTime).getTime(),
                parentId: item.parentId,
                fileUrl: item.fileUrl,
                fileCategory: item.fileCategory
            }))
        } else {
            fileList.value = []
        }
    } catch (error) {
        console.error('加载文件列表失败:', error)
        createMessage(getI18nPath('loadError'))
        fileList.value = []
    } finally {
        loading.value = false
    }
}

// 根据文件信息判断文件夹类型
const getNodeType = (item) => {
    if (item.nodeType !== 2) return 'file' // 不是文件夹
    
    // 根据 spaceType 和 sharedOutFlag 判断
    if (item.sharedOutFlag === 1) {
        return 'shared' // 已分享的文件夹
    }
    
    if (item.spaceType === 2) {
        return 'hidden' // 隐藏空间的文件夹
    }
    
    return 'normal' // 普通文件夹
}

// 处理上传
const handleUpload = () => {
    uploadDialogVisible.value = true
}

// 处理文件选择
const handleFileChange = (file, fileList) => {
    uploadFileList.value = fileList
}

// 确认上传
const confirmUpload = async () => {
    if (uploadFileList.value.length === 0) {
        createMessage(getI18nPath('selectFiles'))
        return
    }

    try {
        // TODO: 实现文件上传逻辑
        createMessage(getI18nPath('uploadSuccess'))
        uploadDialogVisible.value = false
        uploadFileList.value = []
        loadFileList()
    } catch (error) {
        console.error('上传失败:', error)
        createMessage(getI18nPath('uploadError'))
    }
}

// 处理创建文件夹
const handleCreateFolder = () => {
    newFolderName.value = ''
    createFolderDialogVisible.value = true
}

// 确认创建文件夹
const confirmCreateFolder = async () => {
    if (!newFolderName.value.trim()) {
        createMessage(getI18nPath('enterFolderName'))
        return
    }
    
    try {
        // 根据 props.spaceType 映射到接口的 spaceType
        // 'personal' -> 1 (个人), 'hidden' -> 2 (隐藏), 'shared' -> 3 (分享)
        let spaceType = 1 // 默认个人空间
        if (props.spaceType === 'personal') {
            spaceType = 1 // 个人空间
        } else if (props.spaceType === 'hidden') {
            spaceType = 2 // 隐藏空间
        } else if (props.spaceType === 'shared') {
            spaceType = 3 // 分享空间
        }

        const params = {
            spaceType,
            fileName: newFolderName.value.trim(),
            nodeType:2 // 文件夹
        }
        console.log('创建文件夹参数:', params)
        // 如果在子文件夹中，添加 parentId
        if (currentFolder.value && currentFolder.value.id) {
            params.parentId = currentFolder.value.id
        }

        // 调用 API 创建文件夹
        const result = await useAsyncData({
            ...fetchObj.saveFileInfo,
            data: params
        })
        console.log('创建文件夹结果:', result)
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('createSuccess'))
            createFolderDialogVisible.value = false
            loadFileList()
        } else {
            createMessage(result?.resultDesc || getI18nPath('createError'))
        }
    } catch (error) {
        console.error('创建文件夹失败:', error)
        createMessage(getI18nPath('createError'))
    }
}

// 处理筛选
const handleFilter = () => {
    // TODO: 实现筛选功能
    createMessage(getI18nPath('featureInDevelopment'))
}

// 处理搜索
const handleSearch = () => {
    // TODO: 实现搜索功能
    createMessage(getI18nPath('featureInDevelopment'))
}

// 处理刷新
const handleRefresh = () => {
    loadFileList()
}

// 处理文件单击
const handleFileClick = (item) => {
    // 处理选中状态
    if (selectedIds.value.has(item.id)) {
        selectedIds.value.delete(item.id)
    } else {
        selectedIds.value.clear()
        selectedIds.value.add(item.id)
    }
}

// 处理文件双击
const handleFileDoubleClick = (item) => {
    if (item.isFolder) {
        // 进入文件夹
        enterFolder(item)
    } else {
        // 打开文件
        openFile(item)
    }
}

// 进入文件夹
const enterFolder = (folder) => {
    currentFolder.value = folder
    breadcrumbList.value.push({
        id: folder.id,
        name: folder.name,
        path: folder.path || `/${folder.name}`
    })
    loadFileList()
}

// 打开文件
const openFile = (file) => {
    // TODO: 实现文件预览或下载
    console.log('打开文件:', file)
    createMessage(getI18nPath('featureInDevelopment'))
}

// 处理面包屑点击
const handleBreadcrumbClick = (item, index) => {
    if (index === breadcrumbList.value.length - 1) return

    breadcrumbList.value = breadcrumbList.value.slice(0, index + 1)
    currentFolder.value = item.id === 'root' ? null : item
    loadFileList()
}

// 处理右键菜单
const handleContextMenu = (event, item) => {
    event.preventDefault()
    event.stopPropagation()

    currentContextItem.value = item
    contextMenuRef.value?.show(event, item)
}

// 关闭右键菜单
const closeContextMenu = () => {
    currentContextItem.value = null
}

// 处理菜单操作
const handleMenuAction = async (action, item) => {
    if (!item) return

    switch (action) {
        case 'open':
            if (item.isFolder) {
                enterFolder(item)
            } else {
                openFile(item)
            }
            break
        case 'download':
            // TODO: 实现下载
            createMessage(getI18nPath('featureInDevelopment'))
            break
        case 'authorize':
            // 授权访问
            authorizeItem.value = item
            authorizeDialogVisible.value = true
            break
        case 'copy':
            // TODO: 实现复制
            createMessage(getI18nPath('featureInDevelopment'))
            break
        case 'cut':
            // TODO: 实现剪切
            createMessage(getI18nPath('featureInDevelopment'))
            break
        case 'rename':
            renameName.value = item.name
            renameDialogVisible.value = true
            break
        case 'detail':
            // 显示详细信息
            showDetail(item)
            break
        case 'delete':
            await handleDelete(item)
            break
    }
}

// 确认重命名
const confirmRename = async () => {
    if (!renameName.value.trim()) {
        createMessage(getI18nPath('enterNewName'))
        return
    }

    try {
        // TODO: 调用 API 重命名
        createMessage(getI18nPath('renameSuccess'))
        renameDialogVisible.value = false
        loadFileList()
    } catch (error) {
        console.error('重命名失败:', error)
        createMessage(getI18nPath('renameError'))
    }
}

// 处理删除
const handleDelete = async (item) => {
    try {
        await ElMessageBox.confirm(
            getI18nPath('deleteConfirm'),
            getI18nPath('warning'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning'
            }
        )

        // TODO: 调用 API 删除
        createMessage(getI18nPath('deleteSuccess'))
        loadFileList()
    } catch (error) {
        if (error === 'cancel') return
        console.error('删除失败:', error)
        createMessage(getI18nPath('deleteError'))
    }
}

// 显示详细信息
const showDetail = (item) => {
    detailItem.value = item
    detailDialogVisible.value = true
}

// 处理授权确认
const handleAuthorizeConfirm = (authData) => {
    console.log('授权数据:', authData)
    // TODO: 调用 API 提交授权信息
}

// 格式化文件大小
const formatFileSize = (bytes) => {
    if (!bytes) return '0B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return (bytes / Math.pow(k, i)).toFixed(1) + sizes[i]
}

// 格式化日期
const formatDate = (timestamp) => {
    if (!timestamp) return '-'
    const date = new Date(timestamp)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}年${month}月${day}日  ${hours}:${minutes}`
}

// 生命周期
onMounted(() => {
    loadFileList()
})
</script>

<style lang="less" scoped>
.cloud-storage {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: #f5f5f5;

    .storage-header {
        display: flex;
        flex-direction: column;
        gap: 16px;

        .header-title {
            margin: 0;
            padding-bottom: 16px;
            font-size: 18px;
            font-weight: 600;
            color: #333;
            padding: 26px 32px 20px;
            background-color: #EDEDED;
            border-bottom: 1px solid #D5D5D5;
            -webkit-app-region: drag;
        }

        .header-actions {
            padding-left: 32px;
            padding-bottom: 14px;
            display: flex;
            flex-wrap: wrap;
        }
    }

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

    .file-list {
        flex: 1;
        padding: 12px;
        overflow-y: auto;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
        gap: 4px;
        align-content: start;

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
                border: 1px solid #d0d0d0;
            }

            .file-icon {
                position: relative;
                width: 80px;
                height: 80px;
                margin-bottom: 8px;
                display: flex;
                align-items: center;
                justify-content: center;

                .file-img {
                    width: 80px;
                    height: 80px;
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
                        width: 16px;
                        height: 16px;
                        object-fit: contain;
                        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
                        display: block;
                    }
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
            }
        }

        .empty-state {
            grid-column: 1 / -1;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 300px;
        }
    }
}

:deep(.el-upload-dragger) {
    padding: 40px;
}

// 详情对话框样式
:deep(.detail-dialog) {
    .el-dialog__body {
        padding: 20px 30px;
    }
}

.detail-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    
    .detail-icon {
        width: 120px;
        height: 120px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 20px;
        
        img {
            max-width: 100px;
            max-height: 100px;
            object-fit: contain;
        }
    }
    
    .detail-name {
        font-size: 18px;
        font-weight: 600;
        color: #333;
        margin: 0 0 30px 0;
        text-align: center;
        word-break: break-all;
    }
    
    .detail-list {
        width: 100%;
        
        .detail-item {
            display: flex;
            padding: 12px 0;
            border-bottom: 1px solid #f0f0f0;
            
            &:last-child {
                border-bottom: none;
            }
            
            .detail-label {
                flex-shrink: 0;
                width: 100px;
                font-size: 14px;
                color: #666;
            }
            
            .detail-value {
                flex: 1;
                font-size: 14px;
                color: #333;
                
                &.link {
                    color: #1890ff;
                    cursor: pointer;
                    
                    &:hover {
                        text-decoration: underline;
                    }
                }
            }
        }
    }
}
</style>

