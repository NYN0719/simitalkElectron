/**
 * 自动化测试常量
 */

// 测试用户
export const TEST_USERS = {
  // 测试环境 QA 用户
  QA: '风险3'
};
export const TEST_GROUPS = {
  QA_GROUP: '自动化测试群'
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
  SESSION:{
    CURRENT_SESSION: '.main-box-top-title'
  },
  // 转发相关
  FORWARD: {
    CONTEXT_MENU: '.context-menu',
    MENU_ITEM: 'li',
    FORWARD_DIALOG: '#forwardDialog',
    CONTACT_LIST: '.frientListArr',
    CONTACT_ITEM: '.contentListItem',
    CONFIRM_BTN: '#forwardConfirmBtn',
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
 * 
 * 使用方式：
 * 1. 运行所有启用的测试：yarn test
 * 2. 只运行指定测试文件：TEST_FILE=login.test.ts yarn test
 * 3. 只运行指定测试文件：TEST_FILE=friend.test.ts yarn test
 */

// 从环境变量获取要运行的测试文件
const TEST_FILE = process.env.TEST_FILE;

// 默认测试文件配置
const DEFAULT_TEST_FILES = [
  {
    name: 'register.test.ts',
    enabled: false,
    description: '初始化测试'
  },
  {
    name: 'login.test.ts',
    enabled: false,
    description: '登录测试'
  },
  {
    name: 'friend.test.ts',
    enabled: true,
    description: '好友测试'
  },
  {
    name: 'createGroup.test.ts',
    enabled: false,
    description: '创建群组测试'
  },
  {
    name: 'message.test.ts',
    enabled: false,
    description: '消息测试（文本、图片、视频、文件）'
  },
   {
    name: 'groupMessage.test.ts',
    enabled: false,
    description: '消息测试（文本、图片、视频、文件）'
  },
  {
    name: 'forWardMessage.ts',
    enabled: false,
    description: '转发消息测试'
  },
  {
    name:'collect.test.ts',
    enabled: false,
    description: '收藏测试'
  },
];

// 根据环境变量决定启用哪些测试文件
const getTestFiles = () => {
  if (TEST_FILE) {
    // 如果指定了 TEST_FILE，只启用该文件
    return DEFAULT_TEST_FILES.map(file => ({
      ...file,
      enabled: file.name === TEST_FILE
    }));
  }
  // 否则使用默认配置
  return DEFAULT_TEST_FILES;
};

export const TEST_CONFIG = {
  // 测试文件列表（按执行顺序）
  TEST_FILES: getTestFiles()
};
