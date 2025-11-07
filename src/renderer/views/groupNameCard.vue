<template>
    <div class="group-name-card">
        <!-- 顶部工具栏 -->
        <div class="toolbar">
            <div class="toolbar-center">
                <span class="title">{{ getI18nPath('title') }}</span>
            </div>
        </div>
        <div class="out-container" v-if="isRender">
            <!-- 主内容区域 -->
            <div class="content-container">
                <div class="card-content">
                    <!-- 群信息 -->
                    <div class="group-info">
                        <div class="group-avatar">
                            <!-- 群头像骨架屏 -->
                            <div v-if="!avatarLoaded" class="avatar-skeleton"></div>
                            <img v-show="avatarLoaded" :src="groupInfo.faceURL || defaultAvatar"
                                 @load="onAvatarLoad" @error="onAvatarError" />
                            
                        </div>
                        <div class="group-name">{{ groupInfo.name }} </div>
                    </div>

                    <!-- 群名片区域 -->
                    <div class="name-card-container" ref="nameCardContainer">
                        <!-- 群名片骨架屏 -->
                        <div v-if="!nameCardLoaded && nameCardUrl" class="name-card-skeleton"></div>
                        <!-- 群名片加载中状态 -->
                        <div v-else-if="!nameCardUrl" class="name-card-loading">
                            <el-icon class="loading-icon">
                                <Loading />
                            </el-icon>
                        </div>
                        <!-- 实际群名片 -->
                        <img v-show="nameCardLoaded && nameCardUrl&&nameCardLoadSuccess" :src="nameCardUrl" :class="{ 'whiteMask': groupInfo.groupUserReport == 1 }" 
                            class="name-card-image" @load="onNameCardLoad" @error="onNameCardError" />
                            <div v-if="!nameCardLoadSuccess" class="name-card-error" @click="reloadNameCard">
                                {{ getI18nPath('nameCardLoadError') }}
                            </div>
                            <p v-if="groupInfo.groupUserReport == 1" class="checkTips">{{ getI18nPath('checkTips') }}</p>

                    </div>
                </div>
            </div>
            <p class="tips-text">
                {{ cardType == 'group' ? getI18nPath('tips') : getI18nPath('userTips') }}
            </p>
            <!-- 按钮区域 -->
            <div class="button-container">
                <el-button type="primary" @click="saveNameCard" class="save-button" :disabled="groupInfo.groupUserReport == 1">
                    {{ getI18nPath('saveImage') }}
                </el-button>
                <el-button type="primary" @click="copyUrl">{{ getI18nPath('copyUrl') }}</el-button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { Loading } from '@element-plus/icons-vue'
import { createMessage } from '@/common/plugins/globalMessage'
import useI18nPath from '@/hook/useI18n'

const { getI18nPath } = useI18nPath(__I18N_PATH__)
const ipcRenderer = window.electron.ipcRenderer
const route = useRoute()

// 响应式数据
const nameCardUrl = ref('')
const copyLink = ref('')
const groupInfo = ref({
    name: '',
    groupUserCount: 0,
    faceURL: '',
    qrcodeUrl: '',
    link: '',
    groupUserReport: 0
})
const nameCardContainer = ref(null)
const defaultAvatar = ref(new URL('../assets/def.png', import.meta.url).href)
const avatarLoaded = ref(false)
const nameCardLoaded = ref(false)
const cardType = ref('group')
const isRender = ref(false)
// 初始化数据
const initNameCard = (query) => {
    isRender.value = true
    nameCardLoadSuccess.value = true
    const { name, faceURL, qrcodeUrl, type = 'group',groupUserCount,link,groupUserReport } = query

    groupInfo.value = {
        name: decodeURIComponent(name || ''),
        faceURL: decodeURIComponent(faceURL || ''),
        qrcodeUrl: decodeURIComponent(qrcodeUrl || ''),
        groupUserCount: decodeURIComponent(groupUserCount || ''),
        type: type,
        link: decodeURIComponent(link || ''),
        groupUserReport: decodeURIComponent(groupUserReport || '0')
    }
    cardType.value = type || 'group'
    // 重置加载状态
    avatarLoaded.value = false
    nameCardLoaded.value = false

    // 设置群名片URL
    if (groupInfo.value.qrcodeUrl) {
        nameCardUrl.value = groupInfo.value.qrcodeUrl
    }
    if (groupInfo.value.link) {
        copyLink.value = groupInfo.value.link
    }
}

// 头像加载完成处理
const onAvatarLoad = () => {
    avatarLoaded.value = true
}

// 头像加载错误处理
const onAvatarError = () => {
    avatarLoaded.value = true // 显示默认头像
}

// 群名片加载完成处理
const onNameCardLoad = () => {
    nameCardLoaded.value = true
}

const nameCardLoadSuccess = ref(true)
// 群名片加载错误处理
const onNameCardError = (e) => {
    nameCardLoaded.value = true // 停止显示骨架屏
    nameCardLoadSuccess.value = false
}

// 复制地址
const copyUrl = async () => {
    if (!copyLink.value) {
        createMessage(getI18nPath('nameCardNotLoad'))
        return
    }

    try {
        // 使用Clipboard API复制到剪贴板
        await navigator.clipboard.writeText(copyLink.value)
        createMessage(getI18nPath('copySuccess'))
    } catch (error) {
        console.error('Copy URL error:', error)
        createMessage(getI18nPath('copyFail'))
    }
}

// 保存群名片图片
const saveNameCard = async () => {
    if (!nameCardUrl.value) {
        createMessage(getI18nPath('nameCardNotLoad'))
        return
    }

    try {
        const handleSaveFileResponse = async (_, response) => {
            if (response.success) {
                createMessage(getI18nPath('saveSuccess'))
            } else {
                createMessage(response.error || getI18nPath('saveFail'))
            }
            ipcRenderer.removeListener('save-name-card-response', handleSaveFileResponse)
        }

        ipcRenderer.on('save-name-card-response', handleSaveFileResponse)

        // 获取content-container元素的位置和尺寸
        const contentContainer = document.querySelector('.content-container')
        if (!contentContainer) {
            createMessage(getI18nPath('saveFail'))
            return
        }

        const rect = contentContainer.getBoundingClientRect()

        // 生成文件名
        const fileName = `${groupInfo.value.name || getI18nPath('group')}_${getI18nPath('nameCard')}.png`

        // 发送保存请求，包含截图区域信息
        ipcRenderer.send('save-name-card', {
            fileName: fileName,
            captureArea: {
                x: Math.round(rect.x),
                y: Math.round(rect.y),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
            }
        })
    } catch (error) {
        console.error('Save name card error:', error)
        createMessage(getI18nPath('saveFail'))
    }
}

// 重新加载群名片
const reloadNameCard = () => {
    nameCardLoadSuccess.value = true
    nameCardLoaded.value = false
    const qrcodeUrl = groupInfo.value.qrcodeUrl
    nameCardUrl.value = ''
    nextTick(() => {
        nameCardUrl.value = qrcodeUrl
    })
}

// 组件挂载
onMounted(async () => {
    // 初始化数据
    if (route.query) {
        initNameCard(route.query)
    }

    // 监听窗口URL更新
    ipcRenderer.on('update-window-url', (_, query) => {
        const queryObj = Object.fromEntries(new URLSearchParams(query))
        // 重新渲染组件
        isRender.value = false
        nextTick(() => {
            initNameCard(queryObj)
        })
    })
})

// 组件卸载
onBeforeUnmount(() => {
    // 清理事件监听
    ipcRenderer.removeAllListeners('save-name-card-response')
    ipcRenderer.removeAllListeners('update-window-url')
})
</script>

<style scoped lang="less">
.group-name-card {
    width: 100vw;
    height: 100vh;
    background: #f5f5f5;
    display: flex;
    flex-direction: column;
    position: relative;
    align-items: center;
    overflow: hidden;

    .toolbar {
        height: 40px;
        width: 100%;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        -webkit-app-region: drag;
        background: transparent;
        border-bottom: 1px solid #e5e5e5;

        .toolbar-center {
            display: flex;
            align-items: center;
            justify-content: center;

            .title {
                font-size: 16px;
                font-weight: 500;
                color: #333;
            }
        }
    }

    .out-container {
        overflow: auto;
        flex: 1;

    }

    .content-container {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: 30px;

        .card-content {
            background: #fff;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            text-align: center;
            padding: 25px 50px;

            .group-info {
                display: flex;
                flex-direction: column;
                align-items: center;

                .group-avatar {
                    width: 50px;
                    height: 50px;
                    position: relative;

                    img {
                        width: 100%;
                        height: 100%;
                        object-fit: cover;
                        border-radius: 8px;
                    }

                    .avatar-skeleton {
                        width: 100%;
                        height: 100%;
                        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
                        background-size: 200% 100%;
                        border-radius: 8px;
                        animation: skeleton-loading 1.5s infinite;
                    }
                }

                .group-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1A1A1A;
                    word-break: break-all;
                    text-align: center;
                    user-select: text;
                    line-height: 1.1;
                    padding: 10px 0;
                    width: 200px;
                }
            }

            .name-card-container {
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 200px;
                position: relative;

                .name-card-image {
                    width: 200px;
                    height: 200px;
                    border-radius: 8px;
                    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
                }

                .name-card-skeleton {
                    width: 200px;
                    height: 200px;
                    background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
                    background-size: 200% 100%;
                    border-radius: 8px;
                    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
                    animation: skeleton-loading 1.5s infinite;
                }

                .name-card-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: #999;

                    .loading-icon {
                        font-size: 24px;
                        margin-bottom: 8px;
                        animation: rotate 1s linear infinite;
                    }

                    span {
                        font-size: 14px;
                    }
                }
            }

        }
    }

    .button-container {
        text-align: center;
        display: flex;
        gap: 12px;
        justify-content: center;
        padding: 0 20px;
    }
}

.whiteMask {
    filter: blur(5px) opacity(0.5);
}
.name-card-error {
    width: 200px;
    height: 200px;
    background: #f0f0f0;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 500;
    color: #181818;
    line-height: 1;
    user-select: text;
    cursor: pointer;
}
@keyframes rotate {
    from {
        transform: rotate(0deg);
    }

    to {
        transform: rotate(360deg);
    }
}

@keyframes skeleton-loading {
    0% {
        background-position: -200% 0;
    }

    100% {
        background-position: 200% 0;
    }
}

.tips-text {
    font-size: 13px;
    color: #181818;
    margin: 20px 0;
    line-height: 1;
    user-select: text;
    width: 100%;
    text-align: center;
}
.checkTips {
    position: absolute;
}
</style>
