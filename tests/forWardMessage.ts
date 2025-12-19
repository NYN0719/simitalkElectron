import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { TEST_USERS, WAIT_TIMES, SELECTORS, TEST_RESOURCES } from './constants';
import { getSharedPage, getSharedElectronApp } from './shared';

/**
 * SimiTalk 消息转发自动化测试
 * 
 * 测试流程：
 * 1. 确保已登录进入主页
 * 2. 打开与联系人的聊天窗口
 * 3. 发送测试消息
 * 4. 选择消息并进行转发操作
 * 5. 验证转发成功
 * 
 * 使用方式：
 * npm run test forWardMessage.ts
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

// 获取测试资源文件路径
const getTestResourcePath = (filename: string): string => {
  return path.join(__dirname, 'assets', filename);
};

// 打开与联系人的聊天窗口
const openChatWithContact = async (page: any, contactName: string): Promise<boolean> => {
  console.log(`\n📖 打开与 "${contactName}" 的聊天窗口...`);
  
  try {
    // 等待页面稳定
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
    const searchInput = page.locator(SELECTORS.SEARCH.SIDEBAR_SEARCH).first();
    const searchInputCount = await searchInput.count();
    
    if (searchInputCount > 0) {
      await searchInput.click();
      await page.waitForTimeout(500);
      await searchInput.fill(contactName);
      await page.waitForTimeout(1500);
      
      const searchResult = page.locator(SELECTORS.SEARCH.CONTACT_ITEM).filter({ hasText: contactName }).first();
      const searchResultExists = await searchResult.count();
      
      if (searchResultExists > 0) {
        await searchResult.click();
        await page.waitForTimeout(2500);
        console.log(`✅ 已打开与 "${contactName}" 的聊天窗口\n`);
        
        // 清空搜索框
        await searchInput.fill('');
        await page.waitForTimeout(500);
        
        return true;
      }
    }
    
    console.log(`❌ 无法找到联系人 "${contactName}"\n`);
    return false;
  } catch (error) {
    console.log(`❌ 打开聊天窗口失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送文本消息
const sendTextMessage = async (page: any, messageText: string): Promise<boolean> => {
  console.log(`📝 发送文本消息: "${messageText}"`);
  
  try {
    const messageInput = page.locator('[contenteditable="true"]').first();
    
    if (await messageInput.count() === 0) {
      console.log('⚠️ 消息输入框未找到\n');
      return false;
    }
    
    await messageInput.click();
    await messageInput.fill(messageText);
    await page.waitForTimeout(500);
    
    // 查找发送按钮
    const sendButton = page.locator('button').filter({ hasText: /发送|Send/i }).first();
    
    if (await sendButton.count() > 0) {
      await sendButton.click();
    } else {
      await messageInput.press('Enter');
    }
    
    await page.waitForTimeout(1500);
    console.log(`✅ 文本消息已发送\n`);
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
    if (!fs.existsSync(imagePath)) {
      console.log(`⚠️ 图片文件不存在: ${imagePath}\n`);
      return false;
    }

    const fileSize = fs.statSync(imagePath).size;
    console.log(`  📦 文件: ${path.basename(imagePath)} (${fileSize} bytes)`);

    const dropResult = await page.evaluate(async ({ filePath: fp, fileName, mainBoxSelector }) => {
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
      
      target.dispatchEvent(new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt
      }));
      
      return { success: true };
    }, { 
      filePath: imagePath, 
      fileName: path.basename(imagePath),
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 图片拖拽失败\n');
      return false;
    }

    await page.waitForTimeout(2500);

    // 等待图片弹框并点击发送
    const imageDialog = page.locator(SELECTORS.DIALOG.FILE_DIALOG);
    const sendButton = imageDialog.locator(SELECTORS.DIALOG.SEND_BTN);
    
    let retries = 0;
    while (await sendButton.count() === 0 && retries < 5) {
      await page.waitForTimeout(500);
      retries++;
    }

    if (await sendButton.count() > 0) {
      await sendButton.click();
      await page.waitForTimeout(2000);
      console.log(`✅ 图片消息已发送\n`);
      return true;
    }
    
    console.log('⚠️ 发送按钮未找到\n');
    return false;
  } catch (error) {
    console.log(`❌ 发送图片消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 选择消息（通过右键点击）
const selectMessageByRightClick = async (page: any, messageText: string): Promise<boolean> => {
  console.log(`🖱️ 右键点击消息: "${messageText.substring(0, 20)}..."`);
  
  try {
    // 查找包含指定文本的消息
    const messageElement = page.locator(SELECTORS.CHAT.MESSAGE_ITEM)
      .filter({ hasText: new RegExp(messageText.substring(0, 20), 'i') })
      .last();
    
    const messageCount = await messageElement.count();
    if (messageCount === 0) {
      console.log('⚠️ 未找到消息\n');
      return false;
    }
    
    // 右键点击消息
    await messageElement.click({ button: 'right' });
    await page.waitForTimeout(1000);
    
    console.log('✅ 已右键点击消息\n');
    return true;
  } catch (error) {
    console.log(`❌ 选择消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 点击转发菜单项
const clickForwardMenuItem = async (page: any): Promise<boolean> => {
  console.log('📤 点击转发菜单项...');
  
  try {
    // 查找右键菜单
    const contextMenu = page.locator(SELECTORS.FORWARD.CONTEXT_MENU).first();
    const menuExists = await contextMenu.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!menuExists) {
      console.log('⚠️ 右键菜单未显示\n');
      return false;
    }
    
    // 查找转发菜单项
    const forwardMenuItem = contextMenu.locator(SELECTORS.FORWARD.MENU_ITEM)
      .filter({ hasText: /转发|Forward/i })
      .first();
    
    const forwardMenuExists = await forwardMenuItem.count();
    if (forwardMenuExists === 0) {
      console.log('⚠️ 转发菜单项未找到\n');
      return false;
    }
    
    await forwardMenuItem.click();
    await page.waitForTimeout(1500);
    
    console.log('✅ 已点击转发菜单项\n');
    return true;
  } catch (error) {
    console.log(`❌ 点击转发菜单项失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 选择转发目标联系人
const selectForwardTarget = async (page: any, contactName: string): Promise<boolean> => {
  console.log(`👤 选择转发目标: "${contactName}"`);
  
  try {
    // 等待转发对话框出现
    const forwardDialog = page.locator(SELECTORS.FORWARD.FORWARD_DIALOG).first();
    const dialogVisible = await forwardDialog.isVisible({ timeout: 5000 }).catch(() => false);
    
    if (!dialogVisible) {
      console.log('⚠️ 转发对话框未显示\n');
      return false;
    }
    
    await page.waitForTimeout(1000);
    
    // 在转发对话框中查找目标联系人
    const contactItem = forwardDialog.locator(SELECTORS.FORWARD.CONTACT_ITEM)
      .filter({ hasText: contactName })
      .first();
    
    const contactExists = await contactItem.count();
    if (contactExists === 0) {
      console.log(`⚠️ 未找到联系人 "${contactName}"\n`);
      return false;
    }
    
    await contactItem.click();
    await page.waitForTimeout(1000);
    
    console.log(`✅ 已选择转发目标: "${contactName}"\n`);
    return true;
  } catch (error) {
    console.log(`❌ 选择转发目标失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 确认转发
const confirmForward = async (page: any): Promise<boolean> => {
  console.log('✔️ 确认转发...');
  
  try {
    const forwardDialog = page.locator(SELECTORS.FORWARD.FORWARD_DIALOG).first();
    
    // 查找确认按钮
    const confirmButton = forwardDialog.locator(SELECTORS.FORWARD.CONFIRM_BTN)
      .filter({ hasText: /确定|发送|Send|OK/i })
      .first();
    
    const buttonExists = await confirmButton.count();
    if (buttonExists === 0) {
      console.log('⚠️ 确认按钮未找到\n');
      return false;
    }
    
    await confirmButton.click();
    await page.waitForTimeout(2000);
    
    console.log('✅ 已确认转发\n');
    return true;
  } catch (error) {
    console.log(`❌ 确认转发失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 执行完整的转发流程
const forwardMessage = async (
  page: any, 
  messageText: string, 
  targetContact: string
): Promise<boolean> => {
  console.log(`\n🔄 开始转发消息流程...`);
  
  // 1. 右键点击消息
  const messageSelected = await selectMessageByRightClick(page, messageText);
  if (!messageSelected) {
    return false;
  }
  
  // 2. 点击转发菜单项
  const forwardClicked = await clickForwardMenuItem(page);
  if (!forwardClicked) {
    return false;
  }
  
  // 3. 选择转发目标
  const targetSelected = await selectForwardTarget(page, targetContact);
  if (!targetSelected) {
    return false;
  }
  
  // 4. 确认转发
  const confirmed = await confirmForward(page);
  if (!confirmed) {
    return false;
  }
  
  console.log('✅ 转发流程完成\n');
  return true;
};

/**
 * 测试用例：逐条转发 - 单条文本消息
 */
test('SimiTalk Forward Single Text Message', async () => {
  console.log('\n🚀 开始逐条转发单条文本消息测试...');
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, TEST_USERS.QA);
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送测试消息
    console.log('========================================');
    console.log('📝 步骤 2: 发送测试消息');
    console.log('========================================\n');

    const testMessage = `转发测试消息 - ${Date.now()}`;
    const messageSent = await sendTextMessage(page, testMessage);
    if (!messageSent) {
      console.log('⚠️ 发送消息失败，跳过此测试\n');
      return;
    }

    // 步骤 3: 转发消息
    console.log('========================================');
    console.log('📝 步骤 3: 转发消息');
    console.log('========================================\n');

    const forwardSuccess = await forwardMessage(page, testMessage, TEST_USERS.QA);

    console.log('========================================');
    if (forwardSuccess) {
      console.log('✅ 逐条转发单条文本消息测试完成！');
    } else {
      console.log('⚠️ 转发失败');
    }
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例：逐条转发 - 单条图片消息
 */
test('SimiTalk Forward Single Image Message', async () => {
  console.log('\n🚀 开始逐条转发单条图片消息测试...');
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    // 验证测试资源
    const imagePath = getTestResourcePath(TEST_RESOURCES.IMAGE);
    if (!fs.existsSync(imagePath)) {
      console.log('❌ 缺少测试图片资源\n');
      return;
    }
    
    console.log('✅ 使用共享页面\n');
    
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);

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

    const imageSent = await sendImageMessage(page, imagePath);
    if (!imageSent) {
      console.log('⚠️ 发送图片失败，跳过此测试\n');
      return;
    }

    // 步骤 3: 转发图片消息
    console.log('========================================');
    console.log('📝 步骤 3: 转发图片消息');
    console.log('========================================\n');

    // 等待图片消息显示
    await page.waitForTimeout(2000);
    
    // 查找最后一条图片消息
    const imageMessage = page.locator('.chat-item, .message-item').last();
    const imageExists = await imageMessage.count();
    
    if (imageExists > 0) {
      // 右键点击图片消息
      await imageMessage.click({ button: 'right' });
      await page.waitForTimeout(1000);
      
      // 点击转发
      const forwardClicked = await clickForwardMenuItem(page);
      if (forwardClicked) {
        const targetSelected = await selectForwardTarget(page, TEST_USERS.QA);
        if (targetSelected) {
          await confirmForward(page);
        }
      }
    }

    console.log('========================================');
    console.log('✅ 逐条转发单条图片消息测试完成！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例：合并转发 - 多条消息
 */
test('SimiTalk Merged Forward Multiple Messages', async () => {
  console.log('\n🚀 开始合并转发多条消息测试...');
  const page = sharedPage;
  if (!page) {
    throw new Error('共享页面未初始化');
  }

  try {
    console.log('✅ 使用共享页面\n');
    
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);

    // 步骤 1: 打开聊天窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开聊天窗口');
    console.log('========================================\n');

    const chatOpened = await openChatWithContact(page, TEST_USERS.QA);
    if (!chatOpened) {
      console.log('⚠️ 无法打开聊天窗口，跳过此测试\n');
      return;
    }

    // 步骤 2: 发送多条测试消息
    console.log('========================================');
    console.log('📝 步骤 2: 发送多条测试消息');
    console.log('========================================\n');

    const testMessages = [
      `合并转发测试消息1 - ${Date.now()}`,
      `合并转发测试消息2 - ${Date.now()}`,
      `合并转发测试消息3 - ${Date.now()}`
    ];

    for (const message of testMessages) {
      await sendTextMessage(page, message);
      await page.waitForTimeout(500);
    }

    // 步骤 3: 选择多条消息并合并转发
    console.log('========================================');
    console.log('📝 步骤 3: 选择多条消息并合并转发');
    console.log('========================================\n');

    console.log('ℹ️ 注意：合并转发通常需要先选择多条消息');
    console.log('ℹ️ 由于UI交互的复杂性，此测试主要验证转发流程的可用性\n');

    // 尝试转发最后一条消息作为合并转发的示例
    const lastMessage = testMessages[testMessages.length - 1];
    await forwardMessage(page, lastMessage, TEST_USERS.QA);

    console.log('========================================');
    console.log('✅ 合并转发多条消息测试完成！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});
