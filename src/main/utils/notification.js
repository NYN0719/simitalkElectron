
import { Notification, app, nativeImage,systemPreferences } from "electron";
import path from "path";
import { notifyRenderer } from "../ipcMain/ipcMainEvents";
import { getI18nMainPath } from "./i18n";
import { MESSAGETYPE } from "../constant";
import FriendManager from "../SQLite/friendManager";
import SessionManager from "../SQLite/sessionManager";
import { getSessionContent,aesDecrypt } from "../utils"

/**
 * 系统通知工具类
 * 基于 Electron Notification API 的封装，提供统一的通知管理功能
 */
class SystemNotification {
    constructor() {
        this.notifications = new Map(); // 存储活跃的通知
        this.config = {
            timeout: 5000, // 默认通知显示时间
            sound: true,   // 是否播放声音
            silent: false, // 是否静音
            urgency: 'normal' // 通知紧急程度
        };
        this.queue = []; // 通知队列
        this.isProcessing = false; // 是否正在处理队列
        this.defaultIcon = this.getDefaultIcon();
    }

    /**
     * 获取单例实例
     */
    static getInstance() {
        if (!SystemNotification.instance) {
            SystemNotification.instance = new SystemNotification();
        }
        return SystemNotification.instance;
    }

    /**
     * 获取默认图标路径
     */
    getDefaultIcon() {
        try {
            const iconPath = path.join(__dirname, "../../resources/simitalk.png")
            return nativeImage.createFromPath(iconPath);
        } catch (error) {
            console.warn("获取默认图标失败:", error);
            return null;
        }
    }

    /**
     * 检查通知权限
     */
    async checkPermission() {
        if (!Notification.isSupported()) {
            console.warn("当前系统不支持通知");
            return false;
        }
        return true;

        // 在 macOS 上检查通知权限
        if (process.platform === 'darwin') {
            try {
                const granted = await systemPreferences.askForMediaAccess('notifications');
                return granted;
            } catch (error) {
                console.warn("检查通知权限失败:", error);
                return true; // 默认假设有权限
            }
        }

        return true;
    }

    /**
     * 处理收到的消息并显示通知
     * @param {Object} message - 消息对象
     */
    async processMessage(message) {
        try {
            // 只处理非自己发送的消息
            const { userInfo } = await import('../ele-store').then(module => module.getState());
            const isFromSelf = message.sendUserId === userInfo.id || message.userId === userInfo.id || message.friendUserId === userInfo.id;
            
            if (isFromSelf) {
                return; // 不显示自己发送的消息通知
            }
            console.log(message)
            // 获取会话信息和发送者信息
            const { senderName, sessionName, avatar } = await this.extractMessageInfo(message);
            
            // 格式化消息内容
            let formattedContent = "";
            switch (message.messageType) {
                case MESSAGETYPE.TEXT:
                    formattedContent = aesDecrypt(message.messageBody.clientMessageId, message.messageBody.clientMessageContent[0]);
                    break;
                default:
                    formattedContent = await getSessionContent(message,{});
            }

            // 确定通知标题 - 对于群聊显示群名称，对于私聊显示好友名称
            let notificationTitle = sessionName || senderName || "";
            

            // 确定通知内容
            let notificationBody;
            if (message.chartType === 1) {
                // 群聊：显示"发送者: 消息内容"
                notificationBody = senderName ? `${senderName}: ${formattedContent}` : formattedContent;
            } else {
                // 私聊：直接显示消息内容
                notificationBody = formattedContent;
            }

            // 显示通知
            return this.show(notificationTitle, formattedContent, {});

        } catch (error) {
            console.error('处理消息通知失败:', error);
        }
    }

    /**
     * 从消息中提取发送者和会话信息
     * @param {Object} message - 消息对象
     * @returns {Object} 包含发送者名称、会话名称和头像的对象
     */
    async extractMessageInfo(message) {
        let senderName = '';
        let sessionName = '';

        try {
            const isGroup = message.chartType === 1;
            
            if (isGroup) {
                // 群聊消息
                const session = await SessionManager.getSessionByThirdID(message.groupId);
                if(session[0]) sessionName = session[0].sessionName;
            } else {
                // 私聊消息
                const friendId = message.clientTableId || message.sendUserId || message.friendUserId;
                
                const friend = await FriendManager.getFriendByUserId(friendId);
                
                if (friend) {
                    senderName = friend.markName || friend.userNick || friend.userName;
                    sessionName = senderName; // 私聊时会话名称就是好友名称
                }
            }
        } catch (error) {
            console.error('提取消息信息失败:', error);
        }

        return {
            senderName: senderName ,
            sessionName: sessionName,
        };
    }

    /**
     * 设置全局配置
     * @param {Object} config - 配置对象
     */
    setConfig(config) {
        this.config = { ...this.config, ...config };
    }

    /**
     * 生成唯一ID
     */
    generateId() {
        return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * 显示基础通知
     * @param {string} title - 通知标题
     * @param {string} body - 通知内容
     * @param {Object} options - 选项
     */
    async show(title, body, options = {}) {
        if (!(await this.checkPermission())) {
            console.warn("没有通知权限，无法显示通知");
            return null;
        }

        const id = options.id || this.generateId();
        
        // 防重复：如果已存在相同ID的通知，先关闭它
        if (this.notifications.has(id)) {
            this.notifications.get(id).close();
        }

        const notificationOptions = {
            title: title|| "SimiTalk",
            body: body || "",
            // icon: options.icon || this.defaultIcon,
            silent: options.silent !== undefined ? options.silent : this.config.silent,
            urgency: options.urgency || this.config.urgency,
            timeoutType: options.timeout ? 'default' : 'never',
            ...options
        };
        
        const notification = new Notification(notificationOptions);
        this.notifications.set(id, notification);

        // 设置事件监听
        notification.on('show', () => {
            console.log(`通知已显示:`, notificationOptions);
            if (options.onShow) options.onShow(notification);
        });

        notification.on('click', () => {
            console.log(`通知被点击: ${id}`);
            if (options.onClick) {
                options.onClick(notification);
            } else {
                // 默认行为：激活主窗口
                this.focusMainWindow();
            }
            this.removeNotification(id);
        });

        notification.on('close', () => {
            console.log(`通知已关闭: ${id}`);
            if (options.onClose) options.onClose(notification);
            this.removeNotification(id);
        });

        notification.on('reply', (event, reply) => {
            console.log(`通知回复: ${id}`, reply);
            if (options.onReply) options.onReply(notification, reply);
        });

        notification.on('action', (event, index) => {
            console.log(`通知操作: ${id}`, index);
            if (options.onAction) options.onAction(notification, index);
        });

        // 设置自动关闭
        if (options.timeout || this.config.timeout) {
            setTimeout(() => {
                if (this.notifications.has(id)) {
                    notification.close();
                }
            }, options.timeout || this.config.timeout);
        }

        notification.show();
        return { id, notification };
    }


    /**
     * 激活主窗口
     */
    focusMainWindow() {
        try {
            // 通知渲染进程激活窗口
            notifyRenderer('focus-main-window', {});
        } catch (error) {
            console.warn("激活主窗口失败:", error);
        }
    }

    /**
     * 移除通知记录
     */
    removeNotification(id) {
        this.notifications.delete(id);
    }

    /**
     * 关闭指定通知
     */
    close(id) {
        if (this.notifications.has(id)) {
            this.notifications.get(id).close();
            this.removeNotification(id);
            return true;
        }
        return false;
    }

    /**
     * 关闭所有通知
     */
    closeAll() {
        this.notifications.forEach((notification, id) => {
            notification.close();
        });
        this.notifications.clear();
    }

    /**
     * 添加通知到队列
     */
    addToQueue(notificationData) {
        this.queue.push(notificationData);
        this.processQueue();
    }

    /**
     * 处理通知队列
     */
    async processQueue() {
        if (this.isProcessing || this.queue.length === 0) return;
        
        this.isProcessing = true;
        
        while (this.queue.length > 0) {
            const notificationData = this.queue.shift();
            try {
                await this.show(notificationData.title, notificationData.body, notificationData.options);
                // 在通知之间稍作延迟，避免通知重叠
                await new Promise(resolve => setTimeout(resolve, 200));
            } catch (error) {
                console.error("显示队列通知失败:", error);
            }
        }
        
        this.isProcessing = false;
    }

    /**
     * 清空通知队列
     */
    clearQueue() {
        this.queue = [];
        this.isProcessing = false;
    }

    /**
     * 获取当前活跃通知数量
     */
    getActiveCount() {
        return this.notifications.size;
    }

    /**
     * 获取队列中通知数量
     */
    getQueuedCount() {
        return this.queue.length;
    }

    /**
     * 设置通知频率限制
     * @param {number} maxNotifications - 最大同时通知数
     * @param {number} timeWindow - 时间窗口（毫秒）
     */
    setRateLimit(maxNotifications = 5, timeWindow = 10000) {
        this.rateLimit = {
            max: maxNotifications,
            window: timeWindow,
            notifications: []
        };
    }

    /**
     * 检查是否超出频率限制
     */
    isRateLimited() {
        if (!this.rateLimit) return false;
        
        const now = Date.now();
        // 清理过期的通知记录
        this.rateLimit.notifications = this.rateLimit.notifications.filter(
            time => now - time < this.rateLimit.window
        );
        
        return this.rateLimit.notifications.length >= this.rateLimit.max;
    }

    /**
     * 记录通知发送
     */
    recordNotification() {
        if (this.rateLimit) {
            this.rateLimit.notifications.push(Date.now());
        }
    }

    /**
     * 增强的显示方法，包含频率限制
     */
    async showWithRateLimit(title, body, options = {}) {
        if (this.isRateLimited()) {
            console.warn("通知频率超限，添加到队列");
            this.addToQueue({ title, body, options });
            return null;
        }
        
        this.recordNotification();
        return this.show(title, body, options);
    }
}

// 导出单例实例
export default SystemNotification.getInstance();