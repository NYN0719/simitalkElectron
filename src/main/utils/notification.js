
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

            // 检查应用窗口是否不可见（最小化或关闭），只有不可见时才显示系统通知
            if (!this.isMainWindowMinimized()) {
                console.log('应用窗口可见，不显示系统通知');
                return;
            }

            // 检查消息免打扰设置
            if (await this.isMessageDoNotDisturb(message)) {
                console.log('消息免打扰已开启，不显示系统通知');
                return;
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

            // 根据通知详情设置确定通知内容
            const notificationContent = await this.formatNotificationContent(message, senderName, sessionName, formattedContent);
            console.log('formatNotificationContent返回的结果:', notificationContent);
            
            const { title, body } = notificationContent;

            console.log('准备显示通知:');
            console.log(`- 标题: "${title}"`);
            console.log(`- 内容: "${body}"`);
            console.log(`- 发送者: "${senderName}"`);
            console.log(`- 会话: "${sessionName}"`);

            // 显示通知，传递消息信息用于点击跳转
            return this.show(title, body, {
                onClick: (notification) => {
                    this.handleNotificationClick(message, senderName, sessionName);
                }
            });

        } catch (error) {
            console.error('处理消息通知失败:', error);
        }
    }

    /**
     * 检查主窗口是否不可见（最小化或关闭）
     * @returns {boolean} 窗口是否不可见
     */
    isMainWindowMinimized() {
        try {
            const { BrowserWindow } = require('electron');
            const mainWindow = BrowserWindow.getAllWindows().find(win => 
                win.webContents.getURL().includes('home') || 
                win.webContents.getURL().includes('start') ||
                !win.webContents.getURL().includes('preview') &&
                !win.webContents.getURL().includes('setup') &&
                !win.webContents.getURL().includes('tray')
            );
            
            // 返回窗口是否不可见（最小化或关闭），不可见时返回 true（需要推送通知）
            return mainWindow ? (mainWindow.isMinimized() || !mainWindow.isVisible()) : true;
        } catch (error) {
            console.error('检查窗口可见性状态失败:', error);
            return true; // 出错时默认推送通知
        }
    }

    /**
     * 检查消息是否开启了免打扰
     * @param {Object} message - 消息对象
     * @returns {boolean} 是否开启了免打扰
     */
    async isMessageDoNotDisturb(message) {
        try {
            const { store } = await import('../ele-store');
            const userSessionSettings = store.get('userSessionSettiongs');
            
            console.log('检查免打扰设置 - 消息对象:', message);
            console.log('检查免打扰设置 - 用户会话设置:', userSessionSettings);
            
            if (!userSessionSettings || !userSessionSettings.disturbSetting) {
                console.log('没有找到免打扰设置，默认不开启免打扰');
                return false; // 如果没有设置，默认不开启免打扰
            }

            const { disturbSetting } = userSessionSettings;
            const isGroup = message.chartType === 1;
            
            console.log('消息类型:', isGroup ? '群聊' : '私聊');
            console.log('免打扰设置:', disturbSetting);
            
            if (isGroup) {
                // 群聊消息
                const groupId = message.groupId;
                console.log('群组ID:', groupId);
                console.log('群组免打扰列表:', disturbSetting.openDisturbGroups);
                
                if (groupId && disturbSetting.openDisturbGroups) {
                    const isInDisturbList = disturbSetting.openDisturbGroups.includes(Number(groupId));
                    console.log(`群组 ${groupId} 是否在免打扰列表中:`, isInDisturbList);
                    return isInDisturbList;
                }
            } else {
                // 私聊消息
                const friendId = message.sendUserId || message.clientTableId || message.friendUserId;
                console.log('好友ID:', friendId);
                console.log('好友免打扰列表:', disturbSetting.openDisturbFriends);
                
                if (friendId && disturbSetting.openDisturbFriends) {
                    const isInDisturbList = disturbSetting.openDisturbFriends.includes(Number(friendId));
                    console.log(`好友 ${friendId} 是否在免打扰列表中:`, isInDisturbList);
                    return isInDisturbList;
                }
            }
            
            console.log('未找到匹配的免打扰设置，默认不开启免打扰');
            return false;
        } catch (error) {
            console.error('检查消息免打扰设置失败:', error);
            return false; // 出错时默认不开启免打扰
        }
    }

    /**
     * 根据通知详情设置格式化通知内容
     * @param {Object} message - 消息对象
     * @param {string} senderName - 发送者名称
     * @param {string} sessionName - 会话名称
     * @param {string} formattedContent - 格式化后的消息内容
     * @returns {Object} 包含标题和内容的通知对象
     */
    async formatNotificationContent(message, senderName, sessionName, formattedContent) {
        try {
            // 获取通知详情设置
            const { getState } = await import('../ele-store');
            const state = getState('state');
            const notificationDetail = state?.notificationDetail || 1;

            console.log('通知详情设置:', notificationDetail);
            console.log('当前状态:', state);
            console.log('senderName:', senderName);
            console.log('sessionName:', sessionName);

            let title = sessionName || senderName || "SimiTalk";
            let body = "";
            switch (notificationDetail) {
                case 1:
                    // 仅显示「你收到了一条消息」
                    body = "你收到了一条消息";
                    console.log('使用级别1，设置body为:', body);
                    break;
                case 2:
                    // 显示发送者和消息类型
                    if (message.chartType === 1) {
                        // 群聊
                        body = ''
                    } else {
                        // 私聊
                        body = ''
                    }
                    console.log('使用级别2，设置body为:', body);
                    break;
                case 3:
                    // 显示完整消息内容
                    if (message.chartType === 1) {
                        // 群聊：显示"发送者: 消息内容"
                        body = formattedContent
                    } else {
                        // 私聊：直接显示消息内容
                        body = formattedContent;
                    }
                    console.log('使用级别3，设置body为:', body);
                    break;
                default:
                    body = "你收到了一条消息";
                    console.log('使用默认级别，设置body为:', body);
            }

            return { title, body };
        } catch (error) {
            return {
                title: sessionName || senderName || "SimiTalk",
                body: "你收到了一条消息"
            };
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
            console.log(`通知标题: "${notificationOptions.title}"`);
            console.log(`通知内容: "${notificationOptions.body}"`);
            if (options.onShow) options.onShow(notification);
        });

        notification.on('click', () => {
            console.log(`通知被点击: ${id}`);
            console.log('通知选项:', options);
            console.log('是否有onClick回调:', !!options.onClick);
            
            if (options.onClick) {
                console.log('执行自定义onClick回调');
                options.onClick(notification);
            } else {
                console.log('执行默认行为：激活主窗口');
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
     * 处理通知点击事件
     * @param {Object} message - 消息对象
     * @param {string} senderName - 发送者名称
     * @param {string} sessionName - 会话名称
     */
    handleNotificationClick(message, senderName, sessionName) {
        try {
            console.log('=== 开始处理通知点击 ===');
            console.log('消息对象:', message);
            console.log('发送者名称:', senderName);
            console.log('会话名称:', sessionName);
            console.log('消息类型 (chatType):', message);
            console.log('消息类型 (chartType):', message.chartType);
            
            // 激活主窗口
            console.log('激活主窗口...');
            this.focusMainWindow();
            
            // 根据消息类型跳转到对应会话
            // chartType: 1=群聊, 2=私聊 (使用chartType字段)
            if (message.chartType === 1) {
                // 群聊消息 - 使用 thirdID 作为群组ID
                console.log('处理群聊消息跳转 (chartType=1)');
                console.log('群组ID (thirdID):', message.thirdID);
                console.log('原 groupId:', message.groupId);
                this.navigateToGroupChat(message.groupId, sessionName);
            } else if (message.chartType === 0) {
                // 私聊消息 - 需要确定正确的好友ID
                console.log('处理私聊消息跳转');
                console.log('消息对象完整信息:', message);
                console.log('thirdID:', message.thirdID);
                console.log('sendUserId:', message.sendUserId);
                console.log('clientTableId:', message.clientTableId);
                console.log('friendUserId:', message.friendUserId);
                
                // 尝试多个可能的ID字段
                const friendId = message.sendUserId 
                console.log('最终使用的好友ID:', friendId);
                
                this.navigateToPrivateChat(friendId, senderName);
            }
            
            console.log('=== 通知点击处理完成 ===');
        } catch (error) {
            console.error('处理通知点击失败:', error);
            // 如果出错，至少激活主窗口
            this.focusMainWindow();
        }
    }

    /**
     * 跳转到群聊
     * @param {string|number} groupId - 群组ID
     * @param {string} sessionName - 会话名称
     */
    navigateToGroupChat(groupId, sessionName) {
        try {
            console.log(`=== 跳转到群聊 ===`);
            console.log(`群组ID: ${groupId} (类型: ${typeof groupId})`);
            console.log(`会话名称: ${sessionName}`);
            
            // 确保ID是字符串格式
            const normalizedId = String(groupId);
            
            const data = {
                type: 'group',
                id: normalizedId,
                name: sessionName || '群聊'
            };
            
            console.log('发送跳转数据:', data);
            
            // 通知渲染进程跳转到群聊
            notifyRenderer('navigate-to-session', data);
            
            console.log('群聊跳转通知已发送');
        } catch (error) {
            console.error('跳转到群聊失败:', error);
        }
    }

    /**
     * 跳转到私聊
     * @param {string|number} friendId - 好友ID
     * @param {string} senderName - 发送者名称
     */
    navigateToPrivateChat(friendId, senderName) {
        try {
            console.log(`=== 跳转到私聊 ===`);
            console.log(`好友ID: ${friendId} (类型: ${typeof friendId})`);
            console.log(`发送者名称: ${senderName}`);
            
            // 检查ID是否有效
            if (!friendId || friendId === 'undefined' || friendId === undefined) {
                console.error('好友ID无效，无法跳转到私聊');
                return;
            }
            
            // 确保ID是字符串格式
            const normalizedId = String(friendId);
            
            const data = {
                type: 'private',
                id: normalizedId,
                name: senderName || '私聊'
            };
            
            console.log('发送跳转数据:', data);
            
            // 通知渲染进程跳转到私聊
            notifyRenderer('navigate-to-session', data);
            
            console.log('私聊跳转通知已发送');
        } catch (error) {
            console.error('跳转到私聊失败:', error);
        }
    }

    /**
     * 激活主窗口
     */
    focusMainWindow() {
        try {
            const { BrowserWindow } = require('electron');
            const mainWindow = BrowserWindow.getAllWindows().find(win => 
                win.webContents.getURL().includes('home') || 
                win.webContents.getURL().includes('start') ||
                !win.webContents.getURL().includes('preview') &&
                !win.webContents.getURL().includes('setup') &&
                !win.webContents.getURL().includes('tray')
            );
            
            if (mainWindow && !mainWindow.isDestroyed()) {
                // 如果窗口最小化，先恢复
                if (mainWindow.isMinimized()) {
                    mainWindow.restore();
                }
                
                // 显示窗口
                if (!mainWindow.isVisible()) {
                    mainWindow.show();
                }
                
                // 聚焦窗口
                mainWindow.focus();
                
                // 在 macOS 上，确保应用程序在 Dock 中激活
                if (process.platform === 'darwin') {
                    const { app } = require('electron');
                    app.focus();
                }
                
                console.log('主窗口已激活');
            } else {
                console.warn('未找到主窗口');
            }
            
            // 同时通知渲染进程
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