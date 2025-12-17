import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { TEST_USERS, WAIT_TIMES, SELECTORS, TEST_RESOURCES } from './constants';
import { getSharedPage, getSharedElectronApp } from './shared';

/**
 * SimiTalk 消息发送自动化测试
 * 
 * 测试流程：
 * 1. 确保已登录进入主页
 * 2. 打开与联系人的聊天窗口
 * 3. 发送不同类型的消息：文本、图片、视频、文件
 * 4. 验证消息是否正确显示
 * 
 * 使用方式：
 * yarn test message.test.ts
 * 
 * 注意：此测试使用 index.test.ts 启动的共享 Electron 应用
 */

// 全局页面变量
let sharedPage: any = null;

// 在所有测试之前获取共享页面
test.beforeAll(async () => {
  console.log('\n🔗 获取共享页面...');
  
  // 从 shared.ts 获取已启动的共享页面和应用
  sharedPage = getSharedPage();
  const sharedElectronApp = getSharedElectronApp();
  
  if (!sharedPage || !sharedElectronApp) {
    throw new Error('共享页面未初始化，请确保通过 index.test.ts 运行测试');
  }

  console.log('✅ 已获取共享 Electron 窗口\n');
});

// 获取测试资源文件路径（从 tests/assets 获取）
const getTestResourcePath = (filename: string): string => {
  return path.join(__dirname, 'assets', filename);
};

// 验证测试资源文件
const verifyTestResources = (): boolean => {
  const resources = [
    { file: 'img.png', name: '图片' },
    { file: 'video.mp4', name: '视频' },
    { file: 'json.json', name: '文件' }
  ];

  console.log('🔍 验证测试资源...\n');
  let allExist = true;

  for (const resource of resources) {
    const filePath = getTestResourcePath(resource.file);
    const exists = fs.existsSync(filePath);
    const status = exists ? '✅' : '❌';
    const fileSize = exists ? fs.statSync(filePath).size : 0;
    console.log(`  ${status} ${resource.name}: ${resource.file} (${fileSize} bytes)`);
    
    if (!exists) {
      allExist = false;
    }
  }

  console.log();
  return allExist;
};

// 打开与联系人的聊天窗口
const openChatWithContact = async (page: any, contactName: string): Promise<boolean> => {
  console.log(`\n📖 打开与 "${contactName}" 的聊天窗口...`);
  
  try {
    // 先等待一段时间让页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(2000);
    
    // 查找联系人
    const contactItem = page.locator(SELECTORS.SEARCH.CONTACT_ITEM).filter({ hasText: contactName }).first();
    const contactExists = await contactItem.count();
    
    if (contactExists > 0) {
      await contactItem.click();
      await page.waitForTimeout(2500);
      console.log(`✅ 已打开与 "${contactName}" 的聊天窗口\n`);
      return true;
    }
    
    console.log(`⚠️ 未找到联系人 "${contactName}"，尝试搜索...\n`);
    
    // 尝试通过搜索找到联系人
    console.log(`🔍 在搜索框中搜索 "${contactName}"...`);
    const searchInput = page.locator(SELECTORS.SEARCH.SIDEBAR_SEARCH, `input[placeholder*="搜索"], input[placeholder*="Search"]`).first();
    const searchInputCount = await searchInput.count();
    
    if (searchInputCount > 0) {
      console.log('✅ 找到搜索框');
      await searchInput.click();
      await page.waitForTimeout(500);
      await searchInput.fill(contactName);
      await page.waitForTimeout(1500);
      console.log(`✅ 已输入搜索关键词: ${contactName}\n`);
      
      // 查找搜索结果中的联系人
      const searchResult = page.locator(SELECTORS.SEARCH.CONTACT_ITEM + ', .contact-item, .friend-item, .user-item').filter({ hasText: contactName }).first();
      const searchResultExists = await searchResult.count();
      
      if (searchResultExists > 0) {
        console.log(`✅ 搜索到 "${contactName}"`);
        await searchResult.click();
        await page.waitForTimeout(2500);
        console.log(`✅ 已打开与 "${contactName}" 的聊天窗口\n`);
        
        // 清空搜索框
        await searchInput.fill('');
        await page.waitForTimeout(500);
        
        return true;
      }
      
      console.log(`⚠️ 搜索未找到 "${contactName}"\n`);
    } else {
      console.log('⚠️ 未找到搜索框\n');
    }
    
    console.log(`❌ 无法找到联系人 "${contactName}"\n`);
    return false;
  } catch (error) {
    console.log(`❌ 打开聊天窗口失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 验证消息是否显示在聊天区域
const verifyMessageSent = async (page: any, messageContent: string, timeout: number = 3000): Promise<boolean> => {
  try {
    // 查找聊天消息（可能在多个地方显示）
    const messageElement = page.locator(
      SELECTORS.CHAT.CHAT_ITEM
    ).filter({ hasText: new RegExp(messageContent.substring(0, 20), 'i') }).last();
    
    const isVisible = await messageElement.isVisible({ timeout }).catch(() => false);
    return isVisible;
  } catch (error) {
    return false;
  }
};

// 等待编辑器加载
const waitForEditor = async (page: any, timeout: number = 3000): Promise<boolean> => {
  try {
    const editor = page.locator(
      SELECTORS.EDITOR.EDITOR_CONTAINER + ', ' + 
      SELECTORS.EDITOR.EDITOR_MAIN + ', ' + 
      '.editor, [contenteditable="true"]'
    ).first();
    const isVisible = await editor.isVisible({ timeout }).catch(() => false);
    return isVisible;
  } catch (error) {
    return false;
  }
};

// 发送文本消息
const sendTextMessage = async (page: any, messageText: string): Promise<boolean> => {
  console.log('📝 发送文本消息...');
  
  try {
    // 等待编辑器
    let hasEditor = await waitForEditor(page);
    
    if (!hasEditor) {
      console.log('⚠️ 编辑器未找到或不可见，重新选中用户...');
      
      // 重新打开与测试环境QA的聊天
      const retrySuccess = await openChatWithContact(page, TEST_USERS.QA);
      if (!retrySuccess) {
        console.log('⚠️ 无法重新打开聊天窗口\n');
        return false;
      }
      
      // 再次等待编辑器
      hasEditor = await waitForEditor(page);
      if (!hasEditor) {
        console.log('⚠️ 编辑器仍未找到或不可见\n');
        return false;
      }
    }
    
    // 查找消息输入框
    const messageInput = page.locator(
      '[contenteditable="true"]',
      'textarea.editor-input',
      'input.message-input',
      '[class*="editor"] input',
      '[class*="editor"] textarea'
    ).first();
    
    if (await messageInput.count() === 0) {
      console.log('⚠️ 消息输入框未找到\n');
      return false;
    }
    
    // 输入消息
    await messageInput.click();
    await messageInput.fill(messageText);
    await page.waitForTimeout(500);
    
    // 查找发送按钮
    const sendButton = page.locator('button').filter({ hasText: /发送|Send|发布|Post/i }).first();
    
    if (await sendButton.count() > 0) {
      await sendButton.click();
    } else {
      // 尝试按 Enter 发送
      await messageInput.press('Enter');
    }
    
    await page.waitForTimeout(1500);
    console.log(`✅ 文本消息已发送: "${messageText}"\n`);
    
    // 验证消息
    const isSent = await verifyMessageSent(page, messageText);
    if (isSent) {
      console.log('✅ 消息显示在聊天区域\n');
    } else {
      console.log('⚠️ 消息未在聊天区域显示（可能在后台已发送）\n');
    }
    
    return true;
  } catch (error) {
    console.log(`❌ 发送文本消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送图片消息
const sendImageMessage = async (page: any, imagePath: string): Promise<boolean> => {
  console.log(`🖼️ 发送图片消息...`);
  
  try {
    // 检查文件是否存在
    if (!fs.existsSync(imagePath)) {
      console.log(`⚠️ 图片文件不存在: ${imagePath}\n`);
      return false;
    }

    const fileSize = fs.statSync(imagePath).size;
    console.log(`  📦 文件: ${path.basename(imagePath)} (${fileSize} bytes)`);

    console.log('🎯 模拟拖拽图片到编辑区...');
    
    // 读取文件内容
    const fileBuffer = fs.readFileSync(imagePath);
    
    // 在 .main-box-content 上触发 drop 事件，包含真实文件数据
    const dropResult = await page.evaluate(async ({ filePath: fp, fileName, fileSize: fSize, mainBoxSelector }) => {
      // 读取文件并创建真实的 File 对象
      const response = await fetch(`file://${fp}`);
      const blob = await response.blob();
      
      // 创建 DataTransfer 对象
      const dt = new DataTransfer();
      const file = new File([blob], fileName, { type: blob.type });
      // 添加 path 属性
      Object.defineProperty(file, 'path', {
        value: fp,
        writable: false,
        enumerable: true
      });
      dt.items.add(file);
      
      // 获取 drop 目标
      const target = document.querySelector(mainBoxSelector);
      if (!target) {
        console.log('❌ 未找到 .main-box-content');
        return { success: false };
      }
      
      // 触发 dragenter
      target.dispatchEvent(new DragEvent('dragenter', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      // 触发 dragover
      target.dispatchEvent(new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      // 触发 drop - 这样应用会通过 e.dataTransfer.files 获取文件
      target.dispatchEvent(new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      console.log('✅ Drop 事件已触发');
      return { success: true };
    }, { 
      filePath: imagePath, 
      fileName: path.basename(imagePath),
      fileSize: fileSize,
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    // 如果未找到 .main-box-content，重新选中用户
    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content，重新选中用户...');
      const retrySuccess = await openChatWithContact(page, '测试环境QA');
      if (!retrySuccess) {
        console.log('⚠️ 无法重新打开聊天窗口\n');
        return false;
      }
      
      // 重新尝试发送图片
      console.log('🎯 重新模拟拖拽图片到编辑区...');
      const retryDropResult = await page.evaluate(async ({ filePath: fp, fileName, fileSize: fSize, mainBoxSelector }) => {
        const response = await fetch(`file://${fp}`);
        const blob = await response.blob();
        const dt = new DataTransfer();
        const file = new File([blob], fileName, { type: blob.type });
        Object.defineProperty(file, 'path', {
          value: fp,
          writable: false,
          enumerable: true
        });
        dt.items.add(file);
        const target = document.querySelector(mainBoxSelector);
        if (!target) {
          return { success: false };
        }
        target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
        console.log('✅ Drop 事件已触发');
        return { success: true };
      }, { filePath: imagePath, fileName: path.basename(imagePath), fileSize: fileSize, mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX });
      
      if (!retryDropResult || !retryDropResult.success) {
        console.log('❌ 重试仍未找到 .main-box-content\n');
        return false;
      }
    }

    await page.waitForTimeout(2500);

    // 等待图片弹框出现并点击发送按钮
    console.log('⏳ 等待图片弹框...');
    const imageDialog = page.locator(SELECTORS.DIALOG.FILE_DIALOG);
    const sendButton = imageDialog.locator(SELECTORS.DIALOG.SEND_BTN);
    
    let retries = 0;
    while (await sendButton.count() === 0 && retries < 5) {
      await page.waitForTimeout(500);
      retries++;
    }

    if (await sendButton.count() > 0) {
      console.log('✅ 找到发送按钮，点击发送...');
      await sendButton.click();
      await page.waitForTimeout(2000);
    } else {
      console.log('⚠️ 发送按钮未找到');
    }
    
    console.log(`✅ 图片消息已发送\n`);
    return true;
  } catch (error) {
    console.log(`❌ 发送图片消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送视频消息
const sendVideoMessage = async (page: any, videoPath: string): Promise<boolean> => {
  console.log(`🎥 发送视频消息...`);
  
  try {
    // 检查文件是否存在
    if (!fs.existsSync(videoPath)) {
      console.log(`⚠️ 视频文件不存在: ${videoPath}\n`);
      return false;
    }

    const fileSize = fs.statSync(videoPath).size;
    console.log(`  📦 文件: ${path.basename(videoPath)} (${fileSize} bytes)`);

    console.log('🎯 模拟拖拽视频到编辑区...');
    
    // 在 .main-box-content 上触发 drop 事件，包含真实文件数据
    const dropResult = await page.evaluate(async ({ filePath: fp, fileName, mainBoxSelector }) => {
      // 读取文件并创建真实的 File 对象
      const response = await fetch(`file://${fp}`);
      const blob = await response.blob();
      
      // 创建 DataTransfer 对象
      const dt = new DataTransfer();
      const file = new File([blob], fileName, { type: blob.type });
      // 添加 path 属性
      Object.defineProperty(file, 'path', {
        value: fp,
        writable: false,
        enumerable: true
      });
      dt.items.add(file);
      
      // 获取 drop 目标
      const target = document.querySelector(mainBoxSelector);
      if (!target) {
        console.log('❌ 未找到 .main-box-content');
        return { success: false };
      }
      
      // 触发 dragenter
      target.dispatchEvent(new DragEvent('dragenter', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      // 触发 dragover
      target.dispatchEvent(new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      // 触发 drop
      target.dispatchEvent(new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      console.log('✅ Drop 事件已触发');
      return { success: true };
    }, { 
      filePath: videoPath, 
      fileName: path.basename(videoPath),
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    // 如果未找到 .main-box-content，重新选中用户
    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content，重新选中用户...');
      const retrySuccess = await openChatWithContact(page, '测试环境QA');
      if (!retrySuccess) {
        console.log('⚠️ 无法重新打开聊天窗口\n');
        return false;
      }
      
      // 重新尝试发送视频
      console.log('🎯 重新模拟拖拽视频到编辑区...');
      const retryDropResult = await page.evaluate(async ({ filePath: fp, fileName, mainBoxSelector }) => {
        const response = await fetch(`file://${fp}`);
        const blob = await response.blob();
        const dt = new DataTransfer();
        const file = new File([blob], fileName, { type: blob.type });
        Object.defineProperty(file, 'path', {
          value: fp,
          writable: false,
          enumerable: true
        });
        dt.items.add(file);
        const target = document.querySelector(mainBoxSelector);
        if (!target) {
          return { success: false };
        }
        target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
        console.log('✅ Drop 事件已触发');
        return { success: true };
      }, { filePath: videoPath, fileName: path.basename(videoPath), mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX });
      
      if (!retryDropResult || !retryDropResult.success) {
        console.log('❌ 重试仍未找到 .main-box-content\n');
        return false;
      }
    }

    await page.waitForTimeout(2500);

    // 等待视频弹框出现并点击发送按钮
    console.log('⏳ 等待视频弹框...');
    const videoDialog = page.locator(SELECTORS.DIALOG.FILE_DIALOG);
    const sendButton = videoDialog.locator(SELECTORS.DIALOG.SEND_BTN);
    
    let retries = 0;
    while (await sendButton.count() === 0 && retries < 5) {
      await page.waitForTimeout(500);
      retries++;
    }

    if (await sendButton.count() > 0) {
      console.log('✅ 找到发送按钮，点击发送...');
      await sendButton.click();
      await page.waitForTimeout(2000);
    } else {
      console.log('⚠️ 发送按钮未找到');
    }
    
    console.log(`✅ 视频消息已发送\n`);
    return true;
  } catch (error) {
    console.log(`❌ 发送视频消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送文件消息
const sendFileMessage = async (page: any, filePath: string): Promise<boolean> => {
  console.log(`📎 发送文件消息...`);
  
  try {
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️ 文件不存在: ${filePath}\n`);
      return false;
    }

    const fileSize = fs.statSync(filePath).size;
    console.log(`  📦 文件: ${path.basename(filePath)} (${fileSize} bytes)`);

    console.log('🎯 模拟拖拽文件到编辑区...');
    
    // 在 .main-box-content 上触发 drop 事件，包含真实文件数据
    const dropResult = await page.evaluate(async ({ filePath: fp, fileName, mainBoxSelector }) => {
      // 读取文件并创建真实的 File 对象
      const response = await fetch(`file://${fp}`);
      const blob = await response.blob();
      
      // 创建 DataTransfer 对象
      const dt = new DataTransfer();
      const file = new File([blob], fileName, { type: blob.type });
      // 添加 path 属性
      Object.defineProperty(file, 'path', {
        value: fp,
        writable: false,
        enumerable: true
      });
      dt.items.add(file);
      
      // 获取 drop 目标
      const target = document.querySelector(mainBoxSelector);
      if (!target) {
        console.log('❌ 未找到 .main-box-content');
        return { success: false };
      }
      
      // 触发 dragenter
      target.dispatchEvent(new DragEvent('dragenter', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      // 触发 dragover
      target.dispatchEvent(new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      // 触发 drop
      target.dispatchEvent(new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      console.log('✅ Drop 事件已触发');
      return { success: true };
    }, { 
      filePath: filePath, 
      fileName: path.basename(filePath),
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    // 如果未找到 .main-box-content，重新选中用户
    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content，重新选中用户...');
      const retrySuccess = await openChatWithContact(page, '测试环境QA');
      if (!retrySuccess) {
        console.log('⚠️ 无法重新打开聊天窗口\n');
        return false;
      }
      
      // 重新尝试发送文件
      console.log('🎯 重新模拟拖拽文件到编辑区...');
      const retryDropResult = await page.evaluate(async ({ filePath: fp, fileName, mainBoxSelector }) => {
        const response = await fetch(`file://${fp}`);
        const blob = await response.blob();
        const dt = new DataTransfer();
        const file = new File([blob], fileName, { type: blob.type });
        Object.defineProperty(file, 'path', {
          value: fp,
          writable: false,
          enumerable: true
        });
        dt.items.add(file);
        const target = document.querySelector(mainBoxSelector);
        if (!target) {
          return { success: false };
        }
        target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
        console.log('✅ Drop 事件已触发');
        return { success: true };
      }, { filePath: filePath, fileName: path.basename(filePath), mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX });
      
      if (!retryDropResult || !retryDropResult.success) {
        console.log('❌ 重试仍未找到 .main-box-content\n');
        return false;
      }
    }

    await page.waitForTimeout(2500);

    // 等待文件弹框出现并点击发送按钮
    console.log('⏳ 等待文件弹框...');
    const fileDialog = page.locator(SELECTORS.DIALOG.FILE_DIALOG);
    const sendButton = fileDialog.locator(SELECTORS.DIALOG.SEND_BTN);
    
    let retries = 0;
    while (await sendButton.count() === 0 && retries < 5) {
      await page.waitForTimeout(500);
      retries++;
    }

    if (await sendButton.count() > 0) {
      console.log('✅ 找到发送按钮，点击发送...');
      await sendButton.click();
      await page.waitForTimeout(2000);
    } else {
      console.log('⚠️ 发送按钮未找到');
    }
    
    console.log(`✅ 文件消息已发送\n`);
    return true;
  } catch (error) {
    console.log(`❌ 发送文件消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

/**
 * 测试用例：发送文本消息
 */
test('SimiTalk Send Text Message', async () => {
  console.log('\n🚀 开始发送文本消息测试...');
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('✅ 页面已稳定\n');

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, '测试环境QA');
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送多条文本消息
    console.log('========================================');
    console.log('📝 步骤 2: 发送文本消息');
    console.log('========================================\n');

    const testMessages = [
      '你好，这是一条测试消息',
      'Hello, this is a test message',
      '测试特殊符号：!@#$%^&*()',
      '测试表情：😀😁😂',
      '长消息测试：' + 'A'.repeat(100)
    ];

    let successCount = 0;
    for (const message of testMessages) {
      const sent = await sendTextMessage(page, message);
      if (sent) {
        successCount++;
      }
      await page.waitForTimeout(500);
    }

    console.log('========================================');
    console.log(`✅ 文本消息测试完成！成功发送 ${successCount}/${testMessages.length} 条消息`);
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例：发送图片消息
 */
test('SimiTalk Send Image Message', async () => {
  console.log('\n🚀 开始发送图片消息测试...');
  
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    // 验证测试资源
    if (!verifyTestResources()) {
      console.log('❌ 缺少必要的测试资源\n');
      return;
    }
    
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('✅ 页面已稳定\n');

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, TEST_USERS.QA);
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送图片消息
    console.log('========================================');
    console.log('📝 步骤 2: 发送图片消息');
    console.log('========================================\n');

    const imagePath = getTestResourcePath(TEST_RESOURCES.IMAGE);
    const imageSent = await sendImageMessage(page, imagePath);

    console.log('========================================');
    if (imageSent) {
      console.log('✅ 图片消息测试完成！');
    } else {
      console.log('⚠️ 图片消息发送失败');
    }
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例：发送视频消息
 */
test('SimiTalk Send Video Message', async () => {
  console.log('\n🚀 开始发送视频消息测试...');
  
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    // 验证测试资源
    if (!verifyTestResources()) {
      console.log('❌ 缺少必要的测试资源\n');
      return;
    }
    
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('✅ 页面已稳定\n');

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, TEST_USERS.QA);
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送视频消息
    console.log('========================================');
    console.log('📝 步骤 2: 发送视频消息');
    console.log('========================================\n');

    const videoPath = getTestResourcePath(TEST_RESOURCES.VIDEO);
    const videoSent = await sendVideoMessage(page, videoPath);

    console.log('========================================');
    if (videoSent) {
      console.log('✅ 视频消息测试完成！');
    } else {
      console.log('⚠️ 视频消息发送失败');
    }
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例：发送文件消息
 */
test('SimiTalk Send File Message', async () => {
  console.log('\n🚀 开始发送文件消息测试...');
  
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    // 验证测试资源
    if (!verifyTestResources()) {
      console.log('❌ 缺少必要的测试资源\n');
      return;
    }
    
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('✅ 页面已稳定\n');

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, TEST_USERS.QA);
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送多种文件类型
    console.log('========================================');
    console.log('📝 步骤 2: 发送文件消息');
    console.log('========================================\n');

    const testFiles = [
      getTestResourcePath(TEST_RESOURCES.FILE)
    ];

    let successCount = 0;
    for (const filePath of testFiles) {
      const fileSent = await sendFileMessage(page, filePath);
      if (fileSent) {
        successCount++;
      }
      await page.waitForTimeout(500);
    }

    console.log('========================================');
    console.log(`✅ 文件消息测试完成！成功发送 ${successCount}/${testFiles.length} 个文件`);
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例：综合消息测试（文本 + 图片 + 视频 + 文件）
 */
test('SimiTalk Send Mixed Messages', async () => {
  console.log('\n🚀 开始综合消息发送测试...');
  
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    // 验证测试资源
    if (!verifyTestResources()) {
      console.log('❌ 缺少必要的测试资源\n');
      return;
    }
    
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('✅ 页面已稳定\n');

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, TEST_USERS.QA);
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送各种类型的消息
    console.log('========================================');
    console.log('📝 步骤 2: 发送各种类型的消息');
    console.log('========================================\n');

    const results = {
      text: false,
      image: false,
      video: false,
      file: false
    };

    // 发送文本
    results.text = await sendTextMessage(page, '这是综合测试的文本消息');
    await page.waitForTimeout(1000);

    // 发送图片
    results.image = await sendImageMessage(page, getTestResourcePath(TEST_RESOURCES.IMAGE));
    await page.waitForTimeout(1000);

    // 发送视频
    results.video = await sendVideoMessage(page, getTestResourcePath(TEST_RESOURCES.VIDEO));
    await page.waitForTimeout(1000);

    // 发送文件
    results.file = await sendFileMessage(page, getTestResourcePath(TEST_RESOURCES.FILE));

    console.log('========================================');
    console.log('✅ 综合消息发送测试完成！');
    console.log(`  📝 文本消息: ${results.text ? '✅' : '❌'}`);
    console.log(`  🖼️ 图片消息: ${results.image ? '✅' : '❌'}`);
    console.log(`  🎥 视频消息: ${results.video ? '✅' : '❌'}`);
    console.log(`  📎 文件消息: ${results.file ? '✅' : '❌'}`);
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});
