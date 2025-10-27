<template>
    <div class="pageTitle">
        <div class="title">{{ getI18nPath('title') }}</div>
        <div class="addMessage" @click="handleAddMessage">{{ getI18nPath('addNew') }}</div>
    </div>
    <div class="setting-section">
        <div class="setting-group">
            <div class="setting-item">
                <div class="setting-info">
                    <span class="setting-label">{{ getI18nPath('enableWelcome') }}</span>
                    <span class="setting-desc">{{ getI18nPath('enableWelcomeDesc') }}</span>
                </div>
                <div class="setting-control">
                    <el-switch v-model="switchValue" />
                </div>
            </div>
        </div>
    </div>
    <div class="messageList">

        <!-- 动态渲染消息列表 -->
        <div
            v-for="(item, index) in messageList"
            :key="item.id"
            class="messageItem"
        >
            <div class="title">
                <div class="text">
                    <template v-if="item.type === 'text'">{{ getI18nPath('textMessage', { index: index + 1 }) }}</template>
                    <template v-else-if="item.type === 'image'">{{ getI18nPath('imageMessage', { index: index + 1 }) }}</template>
                    <template v-else-if="item.type === 'video'">{{ getI18nPath('videoMessage', { index: index + 1 }) }}</template>
                </div>
                <div class="operates">
                    <div class="operate-item" @click="moveUp(index)">
                        <img src="@/assets/images/settings/up.png" alt="上" />
                    </div>
                    <div class="operate-item" @click="moveDown(index)">
                        <img src="@/assets/images/settings/down.png" alt="下"/>
                    </div>
                    <div class="operate-item" @click="editMessage(item)">
                        <img src="@/assets/images/settings/edit.png" alt="编辑"/>
                    </div>
                    <div class="operate-item" @click="deleteMessage(index)">
                        <img src="@/assets/images/settings/delete.png" alt="删除"/>
                    </div>
                </div>
            </div>
            <!-- 文本类型 - 编辑模式 -->
            <div v-if="item.type === 'text' && item.isEditing" class="content">
                <textarea
                    v-model="item.content"
                    class="text-input"
                    @blur="saveTextMessage(item)"
                    ref="textInputRef"
                    :placeholder="getI18nPath('inputPlaceholder')"
                ></textarea>
            </div>
            <!-- 文本类型 - 显示模式 -->
            <div v-else-if="item.type === 'text'" class="content">
                {{ item.content }}
            </div>
            <!-- 图片类型 -->
            <div v-else-if="item.type === 'image'" class="content">
                <img :src="item.content" alt="图片" class="preview-image" />
            </div>
            <!-- 视频类型 -->
            <div v-else-if="item.type === 'video'" class="content">
                <video
                    :src="item.content"
                    class="preview-video"
                    controls
                ></video>
            </div>
        </div>

        <!-- 隐藏的文件选择输入框 -->
        <input
            ref="imageInputRef"
            type="file"
            accept="image/*"
            style="display: none"
            @change="handleImageSelect"
        />
        <input
            ref="videoInputRef"
            type="file"
            accept="video/*"
            style="display: none"
            @change="handleVideoSelect"
        />

        <!-- 消息类型选择弹窗 -->
        <div
            v-if="showPopup"
            class="message-type-popup"
            :style="{
                left: popupPosition.x + 'px',
                top: popupPosition.y + 'px',
            }"
            @click.stop
        >
            <div class="popup-item" @click="selectMessageType('text')">
                {{ getI18nPath('text') }}
            </div>
            <div class="popup-item" @click="selectMessageType('image')">
                {{ getI18nPath('image') }}
            </div>
            <div class="popup-item" @click="selectMessageType('video')">
                {{ getI18nPath('video') }}
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import useI18nPath from "@/hook/useI18n";

const { getI18nPath } = useI18nPath("message.renderer.views.newMessageManageWindow");

const switchValue = ref(false);
const messageList = ref([]);
const popupPosition = ref({ x: 0, y: 0 });
const imageInputRef = ref(null);
const videoInputRef = ref(null);
const textInputRef = ref(null);
let messageIdCounter = 0;
const showPopup = ref(false);

// 处理添加消息按钮点击
const handleAddMessage = (event) => {
    event.stopPropagation();

    // 弹窗尺寸（需要与CSS中的样式匹配）
    const popupWidth = 140; // 弹窗宽度
    const popupHeight = 120; // 弹窗高度（3个选项，每个约40px）

    // 获取窗口尺寸
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // 计算初始位置
    let x = event.clientX;
    let y = event.clientY;

    // 检查右边界，如果超出则向左调整
    if (x + popupWidth > windowWidth) {
        x = windowWidth - popupWidth - 10; // 留10px边距
    }

    // 检查底部边界，如果超出则向上调整
    if (y + popupHeight > windowHeight) {
        y = windowHeight - popupHeight - 10; // 留10px边距
    }

    // 检查左边界
    if (x < 10) {
        x = 10;
    }

    // 检查顶部边界
    if (y < 10) {
        y = 10;
    }

    // 设置弹窗位置
    popupPosition.value = { x, y };

    // 显示弹窗
    showPopup.value = true;
};

// 选择消息类型
const selectMessageType = (type) => {
    console.log("选择的消息类型:", type);

    // 根据类型执行不同的操作
    switch (type) {
        case "text":
            // 添加文本消息 - 在列表中新增一个输入框
            addTextMessage();
            break;
        case "image":
            // 打开图片选择器
            imageInputRef.value?.click();
            break;
        case "video":
            // 打开视频选择器
            videoInputRef.value?.click();
            break;
    }

    // 关闭弹窗
    showPopup.value = false;
};

// 添加文本消息
const addTextMessage = () => {
    const newMessage = {
        id: ++messageIdCounter,
        type: "text",
        content: "",
        isEditing: true,
    };
    messageList.value.push(newMessage);

    // 等待DOM更新后自动聚焦输入框
    nextTick(() => {
        if (textInputRef.value) {
            // 如果是数组，获取最后一个元素
            const input = Array.isArray(textInputRef.value)
                ? textInputRef.value[textInputRef.value.length - 1]
                : textInputRef.value;
            input?.focus();
        }
    });
};

// 保存文本消息
const saveTextMessage = (item) => {
    if (item.content.trim()) {
        item.isEditing = false;
        console.log("保存文本消息:", item.content);
        // 这里可以添加保存到后端的逻辑
    } else {
        // 如果内容为空，删除该项
        const index = messageList.value.findIndex((msg) => msg.id === item.id);
        if (index !== -1) {
            messageList.value.splice(index, 1);
        }
    }
};

// 处理图片选择
const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
        // 创建预览URL
        const reader = new FileReader();
        reader.onload = (e) => {
            const newMessage = {
                id: ++messageIdCounter,
                type: "image",
                content: e.target.result,
                file: file,
                isEditing: false,
            };
            messageList.value.push(newMessage);
            console.log("添加图片消息:", file.name);
            // 这里可以添加上传到服务器的逻辑
        };
        reader.readAsDataURL(file);
    }
    // 清空input，允许重复选择同一文件
    event.target.value = "";
};

// 处理视频选择
const handleVideoSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
        // 创建预览URL
        const reader = new FileReader();
        reader.onload = (e) => {
            const newMessage = {
                id: ++messageIdCounter,
                type: "video",
                content: e.target.result,
                file: file,
                isEditing: false,
            };
            messageList.value.push(newMessage);
            console.log("添加视频消息:", file.name);
            // 这里可以添加上传到服务器的逻辑
        };
        reader.readAsDataURL(file);
    }
    // 清空input，允许重复选择同一文件
    event.target.value = "";
};

// 编辑消息
const editMessage = (item) => {
    if (item.type === "text") {
        item.isEditing = true;
        nextTick(() => {
            if (textInputRef.value) {
                const input = Array.isArray(textInputRef.value)
                    ? textInputRef.value.find((el, index) => {
                          const listItem = messageList.value[index];
                          return listItem && listItem.id === item.id;
                      })
                    : textInputRef.value;
                input?.focus();
            }
        });
    }
    // 图片和视频可以重新选择文件
    else if (item.type === "image") {
        imageInputRef.value?.click();
        // 可以选择是更新还是新增
    } else if (item.type === "video") {
        videoInputRef.value?.click();
        // 可以选择是更新还是新增
    }
};

// 删除消息
const deleteMessage = (index) => {
    messageList.value.splice(index, 1);
};

// 上移
const moveUp = (index) => {
    if (index > 0) {
        const temp = messageList.value[index];
        messageList.value[index] = messageList.value[index - 1];
        messageList.value[index - 1] = temp;
    }
};

// 下移
const moveDown = (index) => {
    if (index < messageList.value.length - 1) {
        const temp = messageList.value[index];
        messageList.value[index] = messageList.value[index + 1];
        messageList.value[index + 1] = temp;
    }
};
</script>

<style scoped lang="less">

.pageTitle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding:30px 20px 20px;
    border-bottom: 1px solid #e0e0e0;

    .addMessage {
        background: #409eff;
        border-radius: 5px;
        text-align: center;
        padding: 6px 10px;
        color: #fff;
        cursor: pointer;
        font-size: 12px;
    }
}
// 设置部分样式
.setting-section {
    padding: 20px;
}

.setting-group {
    border-radius: 12px;
    transition: all 0.2s;

    .setting-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        position: relative;
        transition: all 0.2s;

        &::after {
            content: "";
            position: absolute;
            bottom: 0;
            left: 20px;
            right: 20px;
            height: 1px;
            background-color: #F0F0F0;
        }

        &:last-child::after {
            display: none;
        }

        .setting-info {
            flex: 1;
            margin-right: 16px;

            .setting-label {
                display: block;
                font-size: 14px;
                font-weight: 500;
                color: #000;
                margin-bottom: 4px;
            }

            .setting-desc {
                display: block;
                font-size: 12px;
                color: #999;
                line-height: 1.4;
            }
        }

        .setting-control {
            flex-shrink: 0;
        }
    }
}

.messageList {
    padding: 20px;
    height: calc(100vh - 200px);
    overflow-y: auto;
    .setting-title {
        font-size: 16px;
        font-weight: 500;
        color: #000;
        margin-bottom: 10px;
    }
    

    .messageItem {
        position: relative;
        margin-bottom: 15px;
        padding: 15px;
        border-radius: 8px;
        background: #FFF;
        .title{
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 10px;
            .text{
                font-size: 14px;
                color: #000;
            }
        }

        .content {
            margin-bottom: 10px;
            min-height: 40px;
            display: flex;
            align-items: top;

            .text-input {
                width: 100%;
                padding: 5px 10px;
                border: 1px solid #d9d9d9;
                border-radius: 4px;
                font-size: 14px;
                outline: none;
                transition: border-color 0.3s;
                resize: none;
                height: fit-content;

                &:focus {
                    border-color: #409eff;
                }

                &::placeholder {
                    color: #bbb;
                }
            }

            .preview-image {
                max-width: 200px;
                max-height: 150px;
                border-radius: 4px;
                object-fit: contain;
            }

            .preview-video {
                max-width: 300px;
                max-height: 200px;
                border-radius: 4px;
            }
        }

        .operates {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 5px;

            div {
                cursor: pointer;
                font-size: 13px;
                color: #666;
                transition: color 0.2s;

                &:hover {
                    color: #409eff;
                }
            }
            .operate-item {
                cursor: pointer;
                width: 20px;
                height: 20px;
                img {
                    width: 100%;
                    height: 100%;
                }
            }
        }
    }
}

// 消息类型选择弹窗样式
.message-type-popup {
    position: fixed;
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    padding: 4px 0;
    z-index: 9999;
    min-width: 100px;
    animation: popupFadeIn 0.2s ease;

    .popup-item {
        padding: 10px 20px;
        cursor: pointer;
        transition: background-color 0.2s;
        font-size: 14px;
        color: #333;
        text-align: center;
        user-select: none;

        &:hover {
            background-color: #f5f5f5;
        }

        &:active {
            background-color: #e8e8e8;
        }
    }
}
</style>

<style>
body{
    background: #F4F4F4;
}
</style>