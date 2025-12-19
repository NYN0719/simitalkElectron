/**
 * 自动化测试常量
 */

// 测试用户
export const TEST_USERS = {
  // 测试环境 QA 用户
  QA: '测试环境QA'
};

// 测试等待时间（毫秒）
export const WAIT_TIMES = {
  // 短等待
  SHORT: 500,
  // 中等等待
  MEDIUM: 1500,
  // 长等待
  LONG: 3000,
  // 页面加载
  PAGE_LOAD: 5000,
  // 编辑器初始化
  EDITOR_INIT: 2500,
  // 对话框等待
  DIALOG_WAIT: 2000
};

// DOM 选择器
export const SELECTORS = {
  // 编辑器相关
  EDITOR: {
    MAIN_BOX: '.main-box-content',
    EDITOR_CONTAINER: '#editorContain',
    EDITOR_MAIN: '.editormain[contenteditable="true"]',
  },
  // 搜索相关
  SEARCH: {
    SIDEBAR_SEARCH: '.sidebar-top-search input',
    CONTACT_ITEM: '.nickname'
  },
  // 弹框相关
  DIALOG: {
    FILE_DIALOG: '.send-file-dialog',
    SEND_BTN: '.btn-send'
  },
  // 聊天相关
  CHAT: {
    CHAT_ITEM: '.chat-item',
    MESSAGE_ITEM: '.message-item, .chat-item'
  },
  // 转发相关
  FORWARD: {
    CONTEXT_MENU: '.context-menu',
    MENU_ITEM: '.menu-item',
    FORWARD_DIALOG: '.forward-session-dialog, .forward-dialog',
    CONTACT_LIST: '.forward-contact-list, .session-list',
    CONTACT_ITEM: '.session-item, .contact-item',
    CONFIRM_BTN: '.forward-confirm-btn, .btn-confirm, button',
    MERGED_FORWARD_MSG: '.merged-forward-message, .hebing-message'
  }
};

// 文件资源
export const TEST_RESOURCES = {
  IMAGE: 'img.png',
  VIDEO: 'video.mp4',
  FILE: 'json.json'
};

/**
 * 测试执行配置
 * 定义了测试文件的执行顺序和是否启用
 */
export const TEST_CONFIG = {
  // 测试文件列表（按执行顺序）
  TEST_FILES: [
    {
      name: 'login.test.ts',
      enabled: true,
      description: '登录测试'
    },
    {
      name: 'friend.test.ts',
      enabled: true,
      description: '好友测试'
    },
    {
      name: 'message.test.ts',
      enabled: false,
      description: '消息测试（文本、图片、视频、文件）'
    }
  ]
};
