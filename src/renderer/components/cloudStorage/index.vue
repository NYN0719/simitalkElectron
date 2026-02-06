<template>
    <div class="cloud-storage">
        <!-- 顶部操作栏 -->
        <div class="storage-header">
            <h2 class="header-title">{{ spaceTitle }}  <span v-if="groupName" class="group-name">{{ groupName }}</span></h2>
           
            <!-- 下载列表按钮 -->
            <el-badge :value="downloadingCount" :hidden="downloadingCount === 0" :max="99" class="download-badge-fixed">
                <el-button circle @click="downloadDrawerVisible = true" >
                    <svg t="1770263853441" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="6907" width="18" height="18"><path d="M160 640c0-38.4 12.8-70.4 38.4-96 25.6-25.6 57.6-44.8 89.6-51.2l44.8-6.4V448c0-70.4 25.6-128 76.8-179.2C460.8 217.6 524.8 192 595.2 192s134.4 25.6 185.6 76.8c44.8 51.2 70.4 108.8 70.4 179.2h96c0-44.8-12.8-89.6-25.6-134.4-19.2-44.8-44.8-76.8-76.8-108.8s-70.4-57.6-115.2-76.8c-44.8-19.2-89.6-25.6-140.8-25.6s-89.6 6.4-134.4 25.6c-44.8 19.2-83.2 44.8-115.2 76.8s-57.6 64-76.8 108.8c-12.8 32-19.2 64-25.6 96-44.8 12.8-76.8 32-108.8 70.4-44.8 44.8-64 96-64 160 0 134.4 108.8 243.2 243.2 243.2h275.2v-96H307.2c-83.2-6.4-147.2-70.4-147.2-147.2z" p-id="6908" fill="#8a8a8a"></path><path d="M889.6 672l-64 70.4V531.2h-96v211.2l-70.4-70.4-70.4 64 185.6 185.6 185.6-185.6z" p-id="6909" fill="#8a8a8a"></path></svg>
                </el-button>
            </el-badge>

            <HeaderActions
                :space-type="spaceType"
                :has-selected-files="selectedIds.size > 0"
                v-model:search-keyword="searchKeyword"
                @upload="handleUpload"
                @create-folder="handleCreateFolder"
                @search="handleSearch"
                @search-clear="handleSearchClear"
                @update-password="handleUpdatePassword"
                @update-question="handleUpdateQuestion"
                @remove-from-hidden="handleRemoveFromHidden"
            />
        </div>

        <!-- 面包屑导航 -->
        <div class="breadcrumb-container">
            <Breadcrumb 
                :breadcrumb-list="breadcrumbList"
                @item-click="handleBreadcrumbClick"
                @refresh="handleRefresh"
            />
        </div>

        <!-- 内容区域：分享空间显示用户列表，所有空间共用文件列表 -->
        <div class="content-layout">
            <!-- 左侧用户列表（仅分享空间显示） -->
            <SharedUserList 
                v-if="spaceType === 3"
                :visible="spaceType === 3"
                @user-select="handleUserSelect"
            />
            
            <!-- 文件列表（所有空间共用） -->
            <div class="file-list" v-loading="loading">
                <FileItem
                    v-for="item in fileList"
                    :key="item.id"
                    :item="item"
                    :selected="selectedIds.has(item.id)"
                    @click="handleFileClick"
                    @dblclick="handleFileDoubleClick"
                    @contextmenu="handleContextMenu"
                />

                <!-- 空状态 -->
                <div v-if="fileList.length === 0 && !loading" class="empty-state">
                    <el-empty :description="getI18nPath('noFiles')" />
                </div>
            </div>
        </div>

        <!-- 右键菜单 -->
        <ContextMenu 
            ref="contextMenuRef" 
            :item="currentContextItem" 
            :space-type="props.spaceType"
            @action="handleMenuAction"
            @close="closeContextMenu" 
        />

        <!-- 上传对话框 -->
        <UploadDialog
            v-model="uploadDialogVisible"
            :space-type="spaceType"
            :group-id="props.groupId"
            :current-folder-id="currentFolder?.id"
            @confirm="handleUploadConfirm"
        />

        <!-- 新建文件夹对话框 -->
        <CreateFolderDialog
            v-model="createFolderDialogVisible"
            @confirm="confirmCreateFolder"
        />

        <!-- 重命名对话框 -->
        <RenameDialog
            v-model="renameDialogVisible"
            :default-name="renameName"
            @confirm="confirmRename"
        />

        <!-- 详情对话框 -->
        <DetailDialog
            v-model="detailDialogVisible"
            :file-item="detailItem"
        />

        <!-- 授权访问对话框 -->
        <AuthorizeDialog
            v-model="authorizeDialogVisible"
            :file-item="authorizeItem"
            @confirm="handleAuthorizeConfirm"
        />

        <!-- 隐藏空间设置对话框 -->
        <SetupHiddenSpaceDialog
            v-model="setupHiddenSpaceDialogVisible"
            @success="handleSetupHiddenSpaceSuccess"
            @cancel="handleHiddenSpaceCancel"
        />

        <!-- 隐藏空间密码验证对话框 -->
        <VerifyHiddenSpaceDialog
            v-model="verifyHiddenSpaceDialogVisible"
            @success="handleVerifySuccess"
            @cancel="handleHiddenSpaceCancel"
        />

        <!-- 修改密码对话框 -->
        <UpdatePasswordDialog
            v-model="updatePasswordDialogVisible"
        />

        <!-- 修改问答对话框 -->
        <UpdateQuestionDialog
            v-model="updateQuestionDialogVisible"
        />

        <!-- 文件预览对话框 -->
        <FilePreviewDialog
            v-model="filePreviewDialogVisible"
            :file="previewFile"
        />

        <!-- 移除隐藏空间对话框 -->
        <RemoveFromHiddenDialog
            v-model="removeFromHiddenDialogVisible"
            :hidden-space-id="props.spaceType === 2 ? currentHiddenSpaceId : ''"
            :selected-files="selectedFiles"
            @confirm="handleRemoveFromHiddenConfirm"
        />

        <!-- 移动到对话框 -->
        <MoveToDialog
            v-model="moveToDialogVisible"
            :space-type="props.spaceType"
            :file-item="moveToItem"
            @confirm="handleMoveToConfirm"
        />

        <!-- 下载抽屉 -->
        <DownloadDrawer
            ref="downloadDrawerRef"
            v-model="downloadDrawerVisible"
        />

        <!-- 下载动效元素 -->
        <div
            v-if="downloadAnimation.show"
            class="download-animation"
            :style="downloadAnimation.style"
        >
            <el-icon><Download /></el-icon>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import useI18nPath from '@/hook/useI18n'
import ContextMenu from './ContextMenu.vue'
import AuthorizeDialog from './AuthorizeDialog.vue'
import DetailDialog from './DetailDialog.vue'
import UploadDialog from './UploadDialog.vue'
import SharedUserList from './SharedUserList.vue'
import FileItem from './FileItem.vue'
import Breadcrumb from './Breadcrumb.vue'
import HeaderActions from './HeaderActions.vue'
import CreateFolderDialog from './CreateFolderDialog.vue'
import RenameDialog from './RenameDialog.vue'
import SetupHiddenSpaceDialog from './SetupHiddenSpaceDialog.vue'
import VerifyHiddenSpaceDialog from './VerifyHiddenSpaceDialog.vue'
import UpdatePasswordDialog from './UpdatePasswordDialog.vue'
import UpdateQuestionDialog from './UpdateQuestionDialog.vue'
import FilePreviewDialog from './FilePreviewDialog.vue'
import DownloadDrawer from './DownloadDrawer.vue'
import RemoveFromHiddenDialog from './RemoveFromHiddenDialog.vue'
import MoveToDialog from './MoveToDialog.vue'
import { createMessage } from '@/common/plugins/globalMessage'
import { useAsyncData } from '@/api'

const { getI18nPath } = useI18nPath('message.renderer.components.cloudStorage.index')

// Props
const props = defineProps({
    spaceType: {
        type: Number,
        default: 1,// 1: 个人空间, 2: 隐藏空间, 3: 共享空间, 4: 群空间
    },
    groupId: {
        type: [String, Number],
        default: null // 群空间需要传入 groupId
    },
    groupName: {
        type: String,
        default: '' // 群空间需要传入 groupName
    }
})

// Emits
const emit = defineEmits(['update:spaceType'])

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
const setupHiddenSpaceDialogVisible = ref(false)
const verifyHiddenSpaceDialogVisible = ref(false)
const updatePasswordDialogVisible = ref(false)
const updateQuestionDialogVisible = ref(false)
const filePreviewDialogVisible = ref(false)
const previewFile = ref(null)
const removeFromHiddenDialogVisible = ref(false)
const moveToDialogVisible = ref(false)
const moveToItem = ref(null)
const currentHiddenSpaceId = ref('')
const selectedFiles = ref([])
const downloadDrawerVisible = ref(false)
const downloadDrawerRef = ref(null)
const renameName = ref('')
const detailItem = ref(null)
const authorizeItem = ref(null)
const searchKeyword = ref('')
const currentSharedUser = ref(null) // 当前选中的共享用户

// 下载相关
const downloadingCount = ref(0)
const downloadAnimation = ref({
    show: false,
    style: {}
})

// 加载文件列表 这部分接口非常混乱，每个空间列表和搜索都不一样
const loadFileList = async () => {
    // console.log('加载文件列表，空间类型:', props.spaceType, '当前文件夹:', currentFolder.value, '搜索关键词:', searchKeyword.value)
    loading.value = true
    try {
        const params = {
            pageNum: 1,
            pageSize: 1000,
        }

        let result
        
        // 群空间使用专用接口
        if (props.spaceType === 4) {
            // 群空间需要有 groupId
            if (!props.groupId) {
                fileList.value = []
                loading.value = false
                return
            }
            if (searchKeyword.value.trim()) {
                // 搜索群文件
                params.groupId = props.groupId
                params.fileName = searchKeyword.value.trim()
               
                result = await useAsyncData('searchGroupSharedFileNamePage', params)
                resetBreadcrumbList()
                resetParentFolder()
            }else if(currentFolder.value?.id){
                params.groupId = props.groupId
                if (currentFolder.value?.id) {
                    params.parentId = currentFolder.value.id
                }
                result = await useAsyncData('querySharedFileChildPage', params)
            } else {
                // 查询群文件列表
                params.groupId = props.groupId
                result = await useAsyncData('queryGroupFilePage', params)
            }
        }
        // 分享空间使用不同的接口
        else if (props.spaceType === 3) {
            // 分享空间需要有选中的用户
            if (!currentSharedUser.value?.userId) {
                fileList.value = []
                loading.value = false
                return
            }
            
            if (searchKeyword.value.trim()) {
                // 搜索共享文件
                params.fileName = searchKeyword.value.trim()
                result = await useAsyncData('searchSharedFileNamePage', params)
                // 重置面包屑到根目录
                resetBreadcrumbList()
                resetParentFolder()
            } else if (currentFolder.value?.id) {
                // 查询子级共享文件
                params.parentId = currentFolder.value.id
                result = await useAsyncData('querySharedFileChildPage', params)
            } else {
                // 查询根级共享文件
                params.userId = currentSharedUser.value.userId
                result = await useAsyncData('querySharedFilePage', params)
            }
        } else {
            // 个人空间和隐藏空间使用原有接口
            params.spaceType = props.spaceType
            
            if (searchKeyword.value.trim()) {
                // 有搜索关键词，调用文件名搜索接口
                params.fileName = searchKeyword.value.trim()
                result = await useAsyncData('searchFileNamePage', params)
                // 重置面包屑到根目录
                resetBreadcrumbList()
                resetParentFolder()
            } else {
                // 没有搜索关键词，调用常规文件列表接口
                // 如果在子文件夹中，添加 parentId
                if (currentFolder.value && currentFolder.value.id) {
                    params.parentId = currentFolder.value.id
                }
                result = await useAsyncData('searchCloudStorageFile', params)
            }
        }

        if (result && result.resultCode === '200' && result.content?.page?.list) {
            // 处理返回的数据，映射到组件需要的格式
            fileList.value = result.content.page.list.map(item => ({
                ...item,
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
                fileCategory: item.fileCategory,
                nodeType: item.nodeType
            }))
        } else if (result && result.resultCode === 'ER668') {
            // 隐藏空间需要先设置密码和问答
            setupHiddenSpaceDialogVisible.value = true
            fileList.value = []
        } else if (result && result.resultCode === 'ER666') {
            // 隐藏空间需要验证密码
            verifyHiddenSpaceDialogVisible.value = true
            fileList.value = []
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
const resetBreadcrumbList = () => {
    // 重置面包屑到根目录
    breadcrumbList.value = [
        { id: 'root', name: getI18nPath('cloudDrive'), path: '/' }
    ]
}
const resetParentFolder = () => {
    currentFolder.value = null
}

// 根据文件信息判断文件夹类型
const getNodeType = () => {
    
    // 根据 spaceType 和 sharedOutFlag 判断
    if (props.spaceType === 3) {
        return 'shared' // 已分享的文件夹
    }
    
    if (props.spaceType === 2) {
        return 'hidden' // 隐藏空间的文件夹
    }
    
    return 'normal' // 普通文件夹
}

// 处理上传
const handleUpload = () => {
    uploadDialogVisible.value = true
}

// 处理上传确认（上传完成后刷新列表）
const handleUploadConfirm = () => {
    loadFileList()
}

// 处理创建文件夹
const handleCreateFolder = () => {
    createFolderDialogVisible.value = true
}

// 确认创建文件夹
const confirmCreateFolder = async (folderName) => {
    if (!folderName.trim()) {
        createMessage(getI18nPath('enterFolderName'))
        return
    }
    
    try {
        const params = {
            spaceType:props.spaceType,
            fileName: folderName.trim(),
            fileSize: 0,
            nodeType:2 // 文件夹
        }
        // 如果在子文件夹中，添加 parentId
        if (currentFolder.value && currentFolder.value.id) {
            params.parentId = currentFolder.value.id
        }
        if(props.spaceType ===4 && props.groupId){
            params.groupId = props.groupId
        }

        // 调用 API 创建文件夹
        const result = await useAsyncData('saveFileInfo', params)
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
    if (!searchKeyword.value.trim()) {
        loadFileList()
        return
    }
    loadFileList()
}

// 清除搜索
const handleSearchClear = () => {
    searchKeyword.value = ''
    loadFileList()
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
    // 清空搜索关键词，以便调用带parentId的原始接口
    searchKeyword.value = ''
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
    console.log('打开文件:', file)
    // 暂时不支持预览，注释掉
    // previewFile.value = file
    // filePreviewDialogVisible.value = true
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

    // 如果右键点击的项没有被选中，清除其他选中项并选中当前项
    if (!selectedIds.value.has(item.id)) {
        selectedIds.value.clear()
        selectedIds.value.add(item.id)
    }

    currentContextItem.value = item
    contextMenuRef.value?.show(event, item)
}

// 关闭右键菜单
const closeContextMenu = () => {
    // currentContextItem.value = null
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
            handleDownload(item, event)
            break
        case 'authorize':
            // 授权访问
            authorizeItem.value = item
            authorizeDialogVisible.value = true
            break
        case 'cancelShare':
            // 解除分享
            await handleCancelShare(item)
            break
        case 'moveTo':
            // 移动到
            moveToItem.value = item
            moveToDialogVisible.value = true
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
            currentContextItem.value = item // 保存当前选中项供重命名使用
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
const confirmRename = async (newName) => {
    if (!newName.trim()) {
        createMessage(getI18nPath('enterNewName'))
        return
    }
    if (!currentContextItem.value) {
        createMessage(getI18nPath('renameError'))
        return
    }

    try {
        // 调用 API 重命名文件
        const result = await useAsyncData('renameFile', { 
            id: currentContextItem.value.id,
            fileName: newName.trim()
        })
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('renameSuccess'))
            renameDialogVisible.value = false
            loadFileList()
        } else {
            createMessage(result?.resultDesc || getI18nPath('renameError'))
        }
    } catch (error) {
        console.error('重命名失败:', error)
        createMessage(getI18nPath('renameError'))
    }
}

// 处理解除分享
const handleCancelShare = async (item) => {
    try {
        await ElMessageBox.confirm(
            getI18nPath('cancelShareConfirm', { name: item.name }),
            getI18nPath('warning'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning'
            }
        )

        // 调用 API 取消分享
        const result = await useAsyncData('cancelShareFile', { id: item.id })
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('cancelShareSuccess'))
            loadFileList()
        } else {
            createMessage(result?.resultDesc || getI18nPath('cancelShareFailed'))
        }
    } catch (error) {
        if (error !== 'cancel') {
            console.error('解除分享失败:', error)
            createMessage('解除分享失败')
        }
    }
}

// 处理删除
const handleDelete = async (item) => {
    try {
        await ElMessageBox.confirm(
            getI18nPath('deleteConfirm', { name: `【${item.name}】` }),
            getI18nPath('warning'),
            {
                confirmButtonText: getI18nPath('confirm'),
                cancelButtonText: getI18nPath('cancel'),
                type: 'warning'
            }
        )

        // 调用 API 删除文件
        const result = await useAsyncData('deleteFile', { id: item.id })
        
        if (result && result.resultCode === '200') {
            createMessage(getI18nPath('deleteSuccess'))
            loadFileList()
        } else {
            createMessage(result?.resultDesc || getI18nPath('deleteError'))
        }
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
    loadFileList()
}

// 处理隐藏空间设置成功
const handleSetupHiddenSpaceSuccess = () => {
    // 设置成功后重新加载文件列表
    loadFileList()
}

// 处理密码验证成功
const handleVerifySuccess = () => {
    // 验证成功后重新加载文件列表
    loadFileList()
}

// 处理隐藏空间对话框取消
const handleHiddenSpaceCancel = () => {
    // 切换回个人空间
    emit('update:spaceType', 1)
}

// 处理下载
const handleDownload = async (item, event) => {
    if (!item || item.isFolder) {
        createMessage(getI18nPath('cannotDownloadFolder'))
        return
    }

    // 触发下载动效
    if (event) {
        playDownloadAnimation(event)
    }

    // 添加到下载列表
    const downloadId = downloadDrawerRef.value?.addDownload(item)
    if (downloadId) {
        downloadingCount.value++
        createMessage(getI18nPath('addedToDownloadList'))
    }
}

// 播放下载动效
const playDownloadAnimation = (event) => {
    const startX = event.clientX
    const startY = event.clientY
    
    // 获取下载按钮的位置（右上角）
    const downloadBtn = document.querySelector('.download-badge-fixed')
    if (!downloadBtn) return
    
    const rect = downloadBtn.getBoundingClientRect()
    const endX = rect.left + rect.width / 2
    const endY = rect.top + rect.height / 2

    // 设置动画起始位置
    downloadAnimation.value = {
        show: true,
        style: {
            left: `${startX}px`,
            top: `${startY}px`,
            transform: 'translate(-50%, -50%)',
            transition: 'none'
        }
    }

    // 下一帧开始动画
    requestAnimationFrame(() => {
        downloadAnimation.value.style = {
            left: `${endX}px`,
            top: `${endY}px`,
            transform: 'translate(-50%, -50%) scale(0.3)',
            opacity: '0',
            transition: 'all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        }
    })

    // 动画结束后隐藏
    setTimeout(() => {
        downloadAnimation.value.show = false
    }, 600)
}

// 更新下载数量
const updateDownloadCount = async () => {
    const { getUserState } = await import('@/store/userStore')
    const list = await getUserState('cloudStorageDownloads')
    if (list && Array.isArray(list)) {
        downloadingCount.value = list.filter(item => 
            item.status === 'downloading' || item.status === 'waiting'
        ).length
    }
}

// 处理修改密码
const handleUpdatePassword = () => {
    updatePasswordDialogVisible.value = true
}

// 处理修改问答
const handleUpdateQuestion = () => {
    updateQuestionDialogVisible.value = true
}

// 处理移除隐藏空间
const handleRemoveFromHidden = async () => {
    if (selectedIds.value.size === 0) {
        createMessage(getI18nPath('pleaseSelectFiles'))
        return
    }
    
    // 获取选中的文件信息
    const selectedItems = fileList.value.filter(item => selectedIds.value.has(item.id))
    selectedFiles.value = selectedItems
    
    // TODO: 获取当前隐藏空间ID，这里先使用空字符串
    // 实际应用中需要从后台获取或从路由参数中获取
    currentHiddenSpaceId.value = selectedItems[0]?.id || ''
    
    // 打开选择目标文件夹的对话框
    removeFromHiddenDialogVisible.value = true
}

// 确认移除隐藏空间
const handleRemoveFromHiddenConfirm = () => {
    // 移除成功后重新加载列表
    selectedIds.value.clear()
    loadFileList()
}

// 确认移动文件
const handleMoveToConfirm = () => {
    // 移动成功后重新加载列表
    loadFileList()
}

// 处理用户选择（分享空间）
const handleUserSelect = async (user) => {
    // console.log('选中用户:', user)
    if (!user || !user.userId) {
        return
    }
    
    // 保存当前选中的用户
    currentSharedUser.value = user
    
    // 重置文件夹导航状态
    currentFolder.value = null
    breadcrumbList.value = [
        { id: 'root', name: getI18nPath('cloudDrive'), path: '/' }
    ]
    searchKeyword.value = ''
    selectedIds.value.clear()
    
    // 加载该用户的共享文件
    await loadFileList()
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
    // 分享空间不调用查询列表接口
    if (props.spaceType !== 3) {
        loadFileList()
    }
    updateDownloadCount()
    
    // 定期更新下载数量
    const timer = setInterval(updateDownloadCount, 3000)
    onBeforeUnmount(() => {
        clearInterval(timer)
    })
})

// 监听空间类型变化
watch(() => props.spaceType, () => {
    // 切换空间时重置状态
    fileList.value = []
    currentFolder.value = null
    currentSharedUser.value = null
    breadcrumbList.value = [
        { id: 'root', name: getI18nPath('cloudDrive'), path: '/' }
    ]
    selectedIds.value.clear()
    searchKeyword.value = ''
    // 分享空间不调用查询列表接口
    if (props.spaceType !== 3) {
        loadFileList()
    }
})
</script>

<style lang="less" scoped>
::-webkit-scrollbar {
	width: 8px; /* 滚动条宽度 */
}
.cloud-storage {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: #f5f5f5;

    .content-layout {
        flex: 1;
        display: flex;
        overflow: hidden;
        padding-right:4px;
    }

    .breadcrumb-container {
        width: 100%;
        min-width: 0;
        overflow: hidden;
        flex-shrink: 0;
    }

    .storage-header {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: 100%;
        min-width: 0;
        overflow: hidden;
        flex-shrink: 0;

        .download-badge-fixed {
            -webkit-app-region: no-drag;
            position: absolute;
            top: 28px;
            right: 10px;
            z-index: 10;
        }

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
            .group-name{
                font-size: 14px;
                color: #666;
                margin-left: 8px;
            }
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

        .empty-state {
            grid-column: 1 / -1;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 300px;
        }
    }

    .download-animation {
        position: fixed;
        width: 40px;
        height: 40px;
        background-color: #409eff;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 24px;
        pointer-events: none;
        z-index: 9999;
        box-shadow: 0 2px 12px rgba(64, 158, 255, 0.5);
    }
}

</style>

