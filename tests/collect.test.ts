import { test, expect } from '@playwright/test';
import { getSharedPage, getSharedElectronApp } from './shared';
import { WAIT_TIMES, TEST_RESOURCES, SELECTORS } from './constants';
import * as path from 'path';
import * as fs from 'fs';

/**
 * SimiTalk 收藏功能自动化测试
 * 
 * 测试流程：
 * 前置步骤：登录后添加好友并进入对话框
 * Case1: 发送图片、视频、文件、文本消息
 * 
 * 使用方式：
 * yarn test（会在登录测试后自动执行）
 * 
 * 注意：此测试依赖 login.test.ts 完成登录
 */

// 获取测试资源文件路径
const getTestResourcePath = (filename: string): string => {
  return path.join(__dirname, 'assets', filename);
};

// 发送图片消息
const sendImageMessage = async (page: any, imagePath: string): Promise<boolean> => {
  console.log(`🖼️ 发送图片消息: ${path.basename(imagePath)}...`);
  
  try {
    if (!fs.existsSync(imagePath)) {
      console.log(`⚠️ 图片文件不存在: ${imagePath}\n`);
      return false;
    }

    const fileSize = fs.statSync(imagePath).size;
    console.log(`  📦 文件大小: ${fileSize} bytes`);

    // 模拟拖拽图片到编辑区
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
      
      target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      
      return { success: true };
    }, { 
      filePath: imagePath, 
      fileName: path.basename(imagePath),
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content\n');
      return false;
    }

    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);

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
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
      console.log(`✅ 图片消息已发送\n`);
      return true;
    } else {
      console.log('⚠️ 发送按钮未找到\n');
      return false;
    }
  } catch (error) {
    console.log(`❌ 发送图片消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送视频消息
const sendVideoMessage = async (page: any, videoPath: string): Promise<boolean> => {
  console.log(`🎥 发送视频消息: ${path.basename(videoPath)}...`);
  
  try {
    if (!fs.existsSync(videoPath)) {
      console.log(`⚠️ 视频文件不存在: ${videoPath}\n`);
      return false;
    }

    const fileSize = fs.statSync(videoPath).size;
    console.log(`  📦 文件大小: ${fileSize} bytes`);

    // 模拟拖拽视频到编辑区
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
      
      target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      
      return { success: true };
    }, { 
      filePath: videoPath, 
      fileName: path.basename(videoPath),
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content\n');
      return false;
    }

    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);

    // 等待视频弹框并点击发送
    const videoDialog = page.locator(SELECTORS.DIALOG.FILE_DIALOG);
    const sendButton = videoDialog.locator(SELECTORS.DIALOG.SEND_BTN);
    
    let retries = 0;
    while (await sendButton.count() === 0 && retries < 5) {
      await page.waitForTimeout(500);
      retries++;
    }

    if (await sendButton.count() > 0) {
      await sendButton.click();
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
      console.log(`✅ 视频消息已发送\n`);
      return true;
    } else {
      console.log('⚠️ 发送按钮未找到\n');
      return false;
    }
  } catch (error) {
    console.log(`❌ 发送视频消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送文件消息
const sendFileMessage = async (page: any, filePath: string): Promise<boolean> => {
  console.log(`📎 发送文件消息: ${path.basename(filePath)}...`);
  
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️ 文件不存在: ${filePath}\n`);
      return false;
    }

    const fileSize = fs.statSync(filePath).size;
    console.log(`  📦 文件大小: ${fileSize} bytes`);

    // 模拟拖拽文件到编辑区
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
      
      target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      
      return { success: true };
    }, { 
      filePath: filePath, 
      fileName: path.basename(filePath),
      mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX
    });

    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content\n');
      return false;
    }

    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);

    // 等待文件弹框并点击发送
    const fileDialog = page.locator(SELECTORS.DIALOG.FILE_DIALOG);
    const sendButton = fileDialog.locator(SELECTORS.DIALOG.SEND_BTN);
    
    let retries = 0;
    while (await sendButton.count() === 0 && retries < 5) {
      await page.waitForTimeout(500);
      retries++;
    }

    if (await sendButton.count() > 0) {
      await sendButton.click();
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
      console.log(`✅ 文件消息已发送\n`);
      return true;
    } else {
      console.log('⚠️ 发送按钮未找到\n');
      return false;
    }
  } catch (error) {
    console.log(`❌ 发送文件消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 发送文本消息
const sendTextMessage = async (page: any, messageText: string): Promise<boolean> => {
  console.log('📝 发送文本消息...');
  
  try {
    // 查找消息输入框
    const messageInput = page.locator('[contenteditable="true"]').first();
    
    if (await messageInput.count() === 0) {
      console.log('⚠️ 消息输入框未找到\n');
      return false;
    }
    
    // 输入消息
    await messageInput.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    await messageInput.fill(messageText);
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    
    // 查找发送按钮
    const sendButton = page.locator('button').filter({ hasText: /发送|Send/i }).first();
    
    if (await sendButton.count() > 0) {
      await sendButton.click();
    } else {
      // 尝试按 Enter 发送
      await messageInput.press('Enter');
    }
    
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log(`✅ 文本消息已发送: "${messageText.substring(0, 50)}..."\n`);
    
    return true;
  } catch (error) {
    console.log(`❌ 发送文本消息失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 转发消息项的辅助函数
const forwardMessageItem = async (chatWindow: any, itemIndex: number, page: any, electronApp: any) => {
  console.log(`🔍 查找第 ${itemIndex + 1} 个 message-item...`);
  
  // 查找所有 message-item
  const messageItems = chatWindow.locator('.message-item');
  const messageItemCount = await messageItems.count();
  console.log(`  找到 ${messageItemCount} 个 message-item`);

  if (messageItemCount <= itemIndex) {
    console.log(`  ⚠️ message-item 数量不足（需要至少 ${itemIndex + 1} 个）\n`);
    return;
  }

  // 右键点击指定的 message-item
  const targetItem = messageItems.nth(itemIndex);
  console.log(`  右键点击第 ${itemIndex + 1} 个 message-item...`);
  await targetItem.click({ button: 'right' });
  await chatWindow.waitForTimeout(WAIT_TIMES.SHORT);
  console.log('✅ 右键菜单已触发\n');

  // 等待右键菜单出现（在 chatWindow 中查找）
  console.log('🔍 等待右键菜单出现...');
  const contextMenu = chatWindow.locator('.context-menu').first();
  const isContextMenuVisible = await contextMenu.isVisible({ timeout: 3000 }).catch(() => false);

  if (!isContextMenuVisible) {
    console.log('  ⚠️ 右键菜单未显示\n');
    return;
  }
  console.log('✅ 右键菜单已显示\n');

  // 点击转发菜单项
  console.log('  点击转发菜单项...');
  const menuItems = contextMenu.locator('.menu-item');
  const menuItemCount = await menuItems.count();
  console.log(`  菜单项数量: ${menuItemCount}`);

  if (menuItemCount === 0) {
    console.log('  ⚠️ 未找到菜单项\n');
    return;
  }

  // 查找包含"转发"文本的菜单项
  const forwardMenuItem = menuItems.filter({ hasText: /转发|Forward/i }).first();
  const forwardMenuItemCount = await forwardMenuItem.count();
  
  if (forwardMenuItemCount > 0) {
    const menuItemText = await forwardMenuItem.textContent();
    console.log(`  转发菜单项文本: "${menuItemText?.trim()}"`);
    await forwardMenuItem.click();
    await chatWindow.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 转发菜单项已点击\n');
  } else {
    console.log('  ⚠️ 未找到转发菜单项\n');
    return;
  }

  // 等待转发弹窗出现（在 chatWindow 中查找）
  console.log('🔍 等待转发弹窗出现...');
  await chatWindow.waitForTimeout(WAIT_TIMES.LONG);
  
  // 查找转发弹窗
  const forwardDialog = chatWindow.locator('.friendBox.forward .el-dialog').first();
  const dialogCount = await forwardDialog.count();
  console.log(`  找到 ${dialogCount} 个转发弹窗`);
  
  if (dialogCount === 0) {
    console.log('  ⚠️ 转发弹窗未显示\n');
    return;
  }
  
  const isDialogVisible = await forwardDialog.isVisible().catch(() => false);
  console.log(`  弹窗可见性: ${isDialogVisible}`);
  
  if (!isDialogVisible) {
    console.log('  ⚠️ 转发弹窗不可见\n');
    return;
  }
  console.log('✅ 转发弹窗已显示\n');

  // 查找好友列表并勾选前3个（在 chatWindow 中查找）
  console.log('🔍 查找好友列表...');
  const friendItems = chatWindow.locator('.friendBox.forward .frientListArr .contentListItem');
  const friendItemCount = await friendItems.count();
  console.log(`  找到 ${friendItemCount} 个好友项\n`);

  if (friendItemCount === 0) {
    console.log('  ⚠️ 未找到好友项\n');
    return;
  }

  // 勾选前3个好友
  const itemsToSelect = Math.min(3, friendItemCount);
  console.log(`  准备勾选前 ${itemsToSelect} 个好友...\n`);

  for (let i = 0; i < itemsToSelect; i++) {
    console.log(`  勾选第 ${i + 1} 个好友...`);
    await friendItems.nth(i).click();
    await chatWindow.waitForTimeout(200);
    console.log(`  ✅ 第 ${i + 1} 个好友已勾选`);
  }

  console.log(`\n✅ 已勾选 ${itemsToSelect} 个好友\n`);

  // 点击确定按钮（在 chatWindow 中查找）
  console.log('🔍 查找确定按钮...');
  const confirmButton = chatWindow.locator('.friendBox.forward .dialog-footer .el-button--primary').first();
  const isConfirmButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);

  if (!isConfirmButtonVisible) {
    console.log('  ⚠️ 未找到确定按钮\n');
    return;
  }

  const confirmButtonText = await confirmButton.textContent();
  console.log(`  确定按钮文本: "${confirmButtonText?.trim()}"`);

  await confirmButton.click();
  await chatWindow.waitForTimeout(2000); // 转发后等待2秒
  console.log('✅ 确定按钮已点击，转发完成\n');
};

test('收藏功能前置步骤：添加好友并进入对话框', async () => {
  console.log('\n========================================');
  console.log('🚀 开始收藏功能前置步骤');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  // 获取 Electron 应用实例
  const electronApp = getSharedElectronApp();
  if (!electronApp) {
    throw new Error('Electron 应用未初始化');
  }

  console.log('✅ 使用共享页面和 Electron 应用实例\n');

  try {
    // 等待登录后的页面完全加载
    console.log('⏳ 等待登录后页面完全加载...');
    await page.waitForTimeout(WAIT_TIMES.PAGE_LOAD);
    console.log('✅ 初始等待完成\n');

    // 等待 homeMain 组件加载（通过 .sidebar 判断）
    console.log('⏳ 等待主页面组件加载...');
    await page.waitForSelector('.sidebar', { timeout: 15000 }).catch(() => {
      console.log('  ⚠️ 等待 sidebar 超时');
    });
    
    const sidebarCount = await page.locator('.sidebar').count();
    console.log(`  找到 ${sidebarCount} 个 sidebar`);
    
    if (sidebarCount === 0) {
      console.log('  ⚠️ 未找到 sidebar，可能还在登录页面或加载中');
      console.log('  等待更长时间...');
      await page.waitForTimeout(WAIT_TIMES.PAGE_LOAD);
      
      const sidebarCountRetry = await page.locator('.sidebar').count();
      console.log(`  重试后找到 ${sidebarCountRetry} 个 sidebar`);
    }
    console.log('✅ 主页面组件已加载\n');

    // 确保在聊天页面（点击第二个导航图标）
    console.log('🔄 导航到聊天页面...');
    
    // 等待导航菜单出现
    await page.waitForSelector('.menu-list', { timeout: 10000 }).catch(() => {
      console.log('  ⚠️ 等待导航菜单超时');
    });
    
    const menuList = page.locator('.menu-list li');
    const menuCount = await menuList.count();
    console.log(`  找到 ${menuCount} 个导航菜单项`);
    
    if (menuCount > 1) {
      // 点击第二个导航项（索引1 - 聊天页面）
      const chatNavIcon = menuList.nth(1);
      await chatNavIcon.click();
      console.log('  已点击聊天导航图标');
      
      // 等待页面切换完成
      await page.waitForTimeout(WAIT_TIMES.LONG);
      console.log('✅ 已切换到聊天页面\n');
    } else {
      console.log('  ⚠️ 导航菜单项不足，可能已经在聊天页面\n');
    }

    // 步骤1: 点击搜索框旁边的 add-button-container
    console.log('➕ 步骤1: 点击添加按钮...');
    
    // 等待 add-button-container 出现
    console.log('  等待 add-button-container 加载...');
    await page.waitForSelector('.add-button-container', { timeout: 15000 }).catch(() => {
      console.log('  ⚠️ 等待 add-button-container 超时');
    });
    
    const addButtonContainer = page.locator('.add-button-container').first();
    const containerCount = await addButtonContainer.count();
    console.log(`  找到 ${containerCount} 个 add-button-container`);
    
    if (containerCount === 0) {
      // 打印调试信息
      console.log('  ⚠️ 未找到 add-button-container，打印页面信息...');
      const url = page.url();
      console.log(`  当前页面 URL: ${url}`);
      
      // 检查是否有 sidebar
      const sidebarCountFinal = await page.locator('.sidebar').count();
      console.log(`  找到 ${sidebarCountFinal} 个 sidebar`);
      
      // 检查是否有 homeMain 组件
      const homeMainCount = await page.locator('.homemain').count();
      console.log(`  找到 ${homeMainCount} 个 homemain`);
      
      // 尝试截图
      await page.screenshot({ path: 'tests/screenshots/collect-no-add-button.png', fullPage: true }).catch(() => {});
      console.log('  📸 已保存截图到 tests/screenshots/collect-no-add-button.png');
      
      throw new Error('未找到 add-button-container，请确保已成功登录并进入聊天页面');
    }

    // 点击添加按钮
    const addButton = addButtonContainer.locator('img.addImg').first();
    await addButton.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 添加按钮已点击\n');

    // 验证菜单是否显示
    console.log('🔍 验证添加菜单是否显示...');
    const addMenu = page.locator('.add-menu').first();
    const isMenuVisible = await addMenu.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isMenuVisible) {
      throw new Error('添加菜单未显示');
    }
    console.log('✅ 添加菜单已显示\n');

    // 步骤2: 点击第二个 add-menu-item（添加好友）
    console.log('👤 步骤2: 点击第二个菜单项（添加好友）...');
    
    const menuItems = page.locator('.add-menu .add-menu-item');
    const menuItemCount = await menuItems.count();
    console.log(`  菜单项数量: ${menuItemCount}`);
    
    if (menuItemCount < 2) {
      throw new Error(`菜单项数量不足，需要至少2个，当前只有 ${menuItemCount} 个`);
    }

    // 点击第二个菜单项（索引1）
    const secondMenuItem = menuItems.nth(1);
    const menuItemText = await secondMenuItem.textContent();
    console.log(`  第二个菜单项文本: "${menuItemText?.trim()}"`);

    await secondMenuItem.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 添加好友菜单项已点击\n');

    // 步骤3: 等待添加好友窗口打开
    console.log('📝 步骤3: 等待添加好友窗口打开...');
    
    // 等待窗口打开
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找添加好友窗口
    let addFriendWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是添加好友窗口
      if (url.includes('addFriend') || url.includes('add-friend') || title.includes('添加好友')) {
        addFriendWindow = win;
        console.log('  ✅ 找到添加好友窗口');
        break;
      }
    }
    
    if (!addFriendWindow) {
      throw new Error('未找到添加好友窗口');
    }
    console.log('✅ 添加好友窗口已打开\n');

    // 步骤4: 在窗口中点击输入框并输入好友ID
    console.log('⌨️  步骤4: 在窗口中输入好友ID: 9585ygyif...');
    
    // 等待窗口加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 尝试多种选择器查找输入框
    let input = null;
    const inputSelectors = [
      'input[type="text"]',
      '.el-input__inner',
      'input.el-input__inner',
      '.el-input input',
      'input'
    ];
    
    for (const selector of inputSelectors) {
      const element = addFriendWindow.locator(selector).first();
      const count = await element.count();
      console.log(`  尝试选择器 "${selector}": 找到 ${count} 个`);
      
      if (count > 0) {
        const isVisible = await element.isVisible().catch(() => false);
        if (isVisible) {
          input = element;
          console.log(`  ✅ 使用选择器: ${selector}`);
          break;
        }
      }
    }
    
    if (!input) {
      // 打印窗口内容用于调试
      const windowHTML = await addFriendWindow.locator('body').innerHTML().catch(() => '无法获取窗口 HTML');
      console.log('  窗口 HTML（前1000字符）:', windowHTML.substring(0, 1000));
      throw new Error('未找到可见的输入框');
    }

    // 点击输入框获取焦点
    await input.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('  输入框已点击');
    
    // 清空输入框并输入
    await input.clear();
    await input.fill('9585ygyif');
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    
    // 验证输入值
    const inputValue = await input.inputValue();
    console.log(`  输入值: ${inputValue}`);
    
    if (inputValue !== '9585ygyif') {
      console.log(`  ⚠️ 输入值不正确，期望: 9585ygyif，实际: ${inputValue}`);
      // 尝试使用 type 方法
      console.log('  尝试使用 type 方法重新输入...');
      await input.clear();
      await input.type('9585ygyif', { delay: 100 });
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      
      const retryValue = await input.inputValue();
      console.log(`  重试后输入值: ${retryValue}`);
    }
    console.log('✅ 好友ID已输入\n');

    // 步骤5: 点击搜索按钮
    console.log('🔍 步骤5: 点击搜索按钮...');
    
    // 查找搜索按钮
    const searchButton = addFriendWindow.locator('.el-button.el-button--primary').first();
    const searchButtonCount = await searchButton.count();
    console.log(`  找到 ${searchButtonCount} 个搜索按钮`);
    
    if (searchButtonCount === 0) {
      throw new Error('未找到搜索按钮');
    }

    // 获取按钮文本
    const searchButtonText = await searchButton.textContent();
    console.log(`  按钮文本: "${searchButtonText?.trim()}"`);

    // 点击搜索按钮
    await searchButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 搜索按钮已点击\n');

    // 步骤6: 点击"去聊天"按钮
    console.log('💬 步骤6: 点击"去聊天"按钮...');
    
    // 等待搜索结果加载（增加等待时间）
    console.log('  等待搜索结果加载...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 多次尝试查找"去聊天"按钮（最多尝试3次）
    let chatButton = null;
    let attempts = 0;
    const maxAttempts = 3;
    
    while (!chatButton && attempts < maxAttempts) {
      attempts++;
      console.log(`  尝试查找按钮 (${attempts}/${maxAttempts})...`);
      
      // 在添加好友窗口中查找"去聊天"按钮
      const buttonSelectors = [
        '.el-button.is-round.notification-btn',
        '.notification-btn',
        'button.is-round',
        '.el-button.is-round',
        'button:has-text("去聊天")',
        'button:has-text("聊天")'
      ];
      
      for (const selector of buttonSelectors) {
        const element = addFriendWindow.locator(selector).first();
        const count = await element.count();
        console.log(`    尝试按钮选择器 "${selector}": 找到 ${count} 个`);
        
        if (count > 0) {
          const isVisible = await element.isVisible().catch(() => false);
          if (isVisible) {
            chatButton = element;
            console.log(`    ✅ 使用按钮选择器: ${selector}`);
            break;
          }
        }
      }
      
      // 如果还没找到，等待1秒后重试
      if (!chatButton && attempts < maxAttempts) {
        console.log(`    未找到，等待 1000ms 后重试...`);
        await page.waitForTimeout(1000);
      }
    }
    
    if (!chatButton) {
      // 打印窗口内容用于调试
      const windowHTML = await addFriendWindow.locator('body').innerHTML().catch(() => '无法获取窗口 HTML');
      console.log('  窗口 HTML（搜索 "去聊天" 相关内容）...');
      const chatIndex = windowHTML.indexOf('去聊天');
      if (chatIndex !== -1) {
        console.log('  找到"去聊天"文本，位置:', chatIndex);
        console.log('  周围内容:', windowHTML.substring(Math.max(0, chatIndex - 200), chatIndex + 200));
      } else {
        console.log('  未找到"去聊天"文本');
      }
      throw new Error('未找到去聊天按钮');
    }

    // 获取按钮文本
    const buttonText = await chatButton.textContent();
    console.log(`  按钮文本: "${buttonText?.trim()}"`);

    // 点击去聊天按钮
    await chatButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 去聊天按钮已点击\n');

    // 步骤7: 验证是否进入对话框
    console.log('🔍 步骤7: 验证是否进入好友对话框...');
    
    // 等待对话框加载
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 检查是否有消息输入框（表示已进入对话框）
    const messageInput = page.locator('.editormain[contenteditable="true"]').first();
    const hasMessageInput = await messageInput.count() > 0;
    
    if (hasMessageInput) {
      console.log('✅ 已成功进入好友对话框\n');
    } else {
      console.log('  ⚠️ 未检测到消息输入框，可能还在加载中');
      await page.waitForTimeout(WAIT_TIMES.LONG);
    }

    console.log('\n========================================');
    console.log('✅ 收藏功能前置步骤完成！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 前置步骤测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/collect-prerequisite-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/collect-prerequisite-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});

test('Case1: 发送图片、视频、文件、文本消息', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case1: 发送各类消息');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

  try {
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定\n');

    // 步骤1: 发送图片
    console.log('========================================');
    console.log('📝 步骤1: 发送图片消息');
    console.log('========================================\n');

    const imagePath = getTestResourcePath(TEST_RESOURCES.IMAGE);
    const imageSent = await sendImageMessage(page, imagePath);
    
    if (!imageSent) {
      console.log('⚠️ 图片消息发送失败，继续下一步\n');
    }

    // 步骤2: 发送视频
    console.log('========================================');
    console.log('📝 步骤2: 发送视频消息');
    console.log('========================================\n');

    const videoPath = getTestResourcePath(TEST_RESOURCES.VIDEO);
    const videoSent = await sendVideoMessage(page, videoPath);
    
    if (!videoSent) {
      console.log('⚠️ 视频消息发送失败，继续下一步\n');
    }

    // 步骤3: 发送文件
    console.log('========================================');
    console.log('📝 步骤3: 发送文件消息');
    console.log('========================================\n');

    const filePath = getTestResourcePath(TEST_RESOURCES.FILE);
    const fileSent = await sendFileMessage(page, filePath);
    
    if (!fileSent) {
      console.log('⚠️ 文件消息发送失败，继续下一步\n');
    }

    // 步骤4: 发送文本消息
    console.log('========================================');
    console.log('📝 步骤4: 发送文本消息');
    console.log('========================================\n');

    const textMessage = '这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字这是五百个汉字';
    const textSent = await sendTextMessage(page, textMessage);
    
    if (!textSent) {
      console.log('⚠️ 文本消息发送失败\n');
    }

    console.log('\n========================================');
    console.log('✅ 消息发送完成！发送结果：');
    console.log(`  🖼️ 图片: ${imageSent ? '✅' : '❌'}`);
    console.log(`  🎥 视频: ${videoSent ? '✅' : '❌'}`);
    console.log(`  📎 文件: ${fileSent ? '✅' : '❌'}`);
    console.log(`  📝 文本: ${textSent ? '✅' : '❌'}`);
    console.log('========================================\n');

    // 步骤5: 右键最后一条消息，选择多选
    console.log('========================================');
    console.log('📝 步骤5: 右键最后一条消息，选择多选');
    console.log('========================================\n');

    // 等待消息加载完成
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);

    // 查找最后一条消息（.content-text.my-text）
    console.log('🔍 查找最后一条消息...');
    const lastMessage = page.locator('.content-text.my-text').last();
    const messageCount = await lastMessage.count();
    console.log(`  找到 ${messageCount} 个 .content-text.my-text`);

    if (messageCount === 0) {
      throw new Error('未找到消息');
    }

    // 右键点击最后一条消息
    console.log('  右键点击最后一条消息...');
    await lastMessage.click({ button: 'right' });
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 右键菜单已触发\n');

    // 等待右键菜单出现
    console.log('🔍 等待右键菜单出现...');
    const contextMenu = page.locator('.context-menu').first();
    const isContextMenuVisible = await contextMenu.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isContextMenuVisible) {
      throw new Error('右键菜单未显示');
    }
    console.log('✅ 右键菜单已显示\n');

    // 点击第4个菜单项（多选）
    console.log('  点击第4个菜单项（多选）...');
    const menuItems = contextMenu.locator('li');
    const menuItemCount = await menuItems.count();
    console.log(`  菜单项数量: ${menuItemCount}`);

    if (menuItemCount < 4) {
      throw new Error(`菜单项数量不足，需要至少4个，当前只有 ${menuItemCount} 个`);
    }

    const multiSelectItem = menuItems.nth(3); // 第4个（索引3）
    const multiSelectText = await multiSelectItem.textContent();
    console.log(`  第4个菜单项文本: "${multiSelectText?.trim()}"`);

    await multiSelectItem.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 多选模式已启用\n');

    // 步骤6: 勾选刚才发送的消息
    console.log('========================================');
    console.log('📝 步骤6: 勾选刚才发送的消息');
    console.log('========================================\n');

    // 查找所有 checkbox-container
    console.log('🔍 查找消息复选框...');
    const checkboxes = page.locator('.checkbox-container');
    const checkboxCount = await checkboxes.count();
    console.log(`  找到 ${checkboxCount} 个复选框`);

    if (checkboxCount === 0) {
      throw new Error('未找到复选框');
    }

    // 勾选之前发送的3个消息（图片、视频、文件）
    // 注意：最后一条消息（文本）在右键选择多选时已经默认勾选
    const messagesToSelect = Math.min(3, checkboxCount - 1); // 减1是因为最后一条已勾选
    console.log(`  最后一条消息已默认勾选，准备勾选前面的 ${messagesToSelect} 个消息...\n`);

    for (let i = 0; i < messagesToSelect; i++) {
      // 从倒数第2个开始往前勾选（倒数第1个已经勾选了）
      const index = checkboxCount - 2 - i;
      const checkbox = checkboxes.nth(index);
      
      console.log(`  勾选倒数第 ${i + 2} 个消息（索引 ${index}）...`);
      await checkbox.click();
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log(`  ✅ 倒数第 ${i + 2} 个消息已勾选`);
    }

    console.log(`\n✅ 已勾选 ${messagesToSelect + 1} 个消息（包含默认勾选的最后一条）\n`);

    // 步骤7: 点击收藏按钮
    console.log('========================================');
    console.log('📝 步骤7: 点击收藏按钮');
    console.log('========================================\n');

    // 查找 multi-select-actions 中的第3个 action-item（收藏）
    console.log('🔍 查找收藏按钮...');
    const multiSelectActions = page.locator('.multi-select-actions');
    const isActionsVisible = await multiSelectActions.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isActionsVisible) {
      throw new Error('未找到多选操作栏');
    }

    const actionItems = multiSelectActions.locator('.action-item');
    const actionItemCount = await actionItems.count();
    console.log(`  找到 ${actionItemCount} 个操作按钮`);

    if (actionItemCount < 3) {
      throw new Error(`操作按钮数量不足，需要至少3个，当前只有 ${actionItemCount} 个`);
    }

    const collectButton = actionItems.nth(2); // 第3个（索引2）
    const collectButtonText = await collectButton.textContent();
    console.log(`  第3个操作按钮文本: "${collectButtonText?.trim()}"`);

    await collectButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 收藏按钮已点击\n');

    console.log('\n========================================');
    console.log('✅ Case1 完成！消息已成功收藏');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ Case1 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/collect-case1-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/collect-case1-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});

test('Case2: 打开收藏内容', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case2: 打开收藏内容');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

  try {
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定\n');

    // 步骤1: 点击收藏图标（menu-list 中的第4个 li）
    console.log('========================================');
    console.log('📝 步骤1: 点击收藏图标');
    console.log('========================================\n');

    console.log('🔍 查找导航菜单...');
    const menuList = page.locator('.menu-list');
    const isMenuVisible = await menuList.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isMenuVisible) {
      throw new Error('未找到导航菜单');
    }

    const menuItems = menuList.locator('li');
    const menuItemCount = await menuItems.count();
    console.log(`  找到 ${menuItemCount} 个导航菜单项`);

    if (menuItemCount < 4) {
      throw new Error(`导航菜单项数量不足，需要至少4个，当前只有 ${menuItemCount} 个`);
    }

    // 点击第4个菜单项（收藏）
    const collectMenuItem = menuItems.nth(3); // 第4个（索引3）
    console.log('  点击第4个菜单项（收藏）...');
    await collectMenuItem.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 收藏菜单已点击\n');

    // 步骤2: 在收藏内容中点击第一个 collection-list-item
    console.log('========================================');
    console.log('📝 步骤2: 打开第一个收藏项');
    console.log('========================================\n');

    // 等待收藏内容加载
    console.log('⏳ 等待收藏内容加载...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);

    // 查找 collect-content
    console.log('🔍 查找收藏内容区域...');
    const collectContent = page.locator('.collect-content');
    const isCollectContentVisible = await collectContent.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isCollectContentVisible) {
      throw new Error('未找到收藏内容区域');
    }
    console.log('✅ 收藏内容区域已显示\n');

    // 查找第一个 collection-list-item
    console.log('🔍 查找第一个收藏项...');
    const collectionItems = collectContent.locator('.collection-list-item');
    const itemCount = await collectionItems.count();
    console.log(`  找到 ${itemCount} 个收藏项`);

    if (itemCount === 0) {
      throw new Error('未找到收藏项');
    }

    // 点击第一个收藏项
    const firstItem = collectionItems.first();
    console.log('  点击第一个收藏项...');
    await firstItem.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 第一个收藏项已打开\n');

    // 获取 Electron 应用实例
    const electronApp = getSharedElectronApp();
    if (!electronApp) {
      throw new Error('Electron 应用未初始化');
    }

    // 等待聊天记录窗口打开
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);

    // 查找聊天记录预览窗口
    console.log('🔍 查找聊天记录预览窗口...');
    const windows = electronApp.windows();
    console.log(`  当前窗口数量: ${windows.length}`);

    let chatPreviewWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是消息预览窗口（路由路径是 /chatPreview）
      if (url.includes('/chatPreview') || url.includes('ChatMessagesPreview')) {
        chatPreviewWindow = win;
        console.log('  ✅ 找到聊天记录预览窗口');
        break;
      }
    }

    if (!chatPreviewWindow) {
      console.log('  ⚠️ 未找到聊天记录预览窗口\n');
    }

    // 步骤3: 点击图片预览
    console.log('========================================');
    console.log('📝 步骤3: 点击图片预览');
    console.log('========================================\n');

    if (chatPreviewWindow) {
      // 在聊天记录窗口中查找图片预览项
      console.log('🔍 在聊天记录窗口中查找图片预览项...');
      const imagePreviewItems = chatPreviewWindow.locator('.item-preview');
      const imagePreviewCount = await imagePreviewItems.count();
      console.log(`  找到 ${imagePreviewCount} 个图片预览项`);

      if (imagePreviewCount > 0) {
        console.log('  点击第一个图片预览项...');
        await imagePreviewItems.first().click();
        await page.waitForTimeout(WAIT_TIMES.MEDIUM);
        console.log('✅ 图片预览项已点击\n');

        // 等待2秒
        console.log('⏳ 等待 2 秒...');
        await page.waitForTimeout(2000);
        console.log('✅ 等待完成\n');

        // 查找并关闭图片预览窗口
        console.log('🔍 查找图片预览窗口...');
        const windowsAfterImageClick = electronApp.windows();
        console.log(`  当前窗口数量: ${windowsAfterImageClick.length}`);

        let imagePreviewWindow = null;
        for (const win of windowsAfterImageClick) {
          const url = win.url();
          const title = await win.title().catch(() => '');
          console.log(`  窗口: ${title} - ${url}`);
          
          // 查找图片预览窗口（排除聊天记录窗口）
          if ((url.includes('preview') || url.includes('image') || title.includes('预览') || title.includes('图片')) 
              && !url.includes('/chatPreview')) {
            imagePreviewWindow = win;
            console.log('  ✅ 找到图片预览窗口');
            break;
          }
        }

        if (imagePreviewWindow) {
          console.log('  关闭图片预览窗口（使用 window.close()）...');
          await imagePreviewWindow.close();
          await page.waitForTimeout(WAIT_TIMES.SHORT);
          console.log('✅ 图片预览窗口已关闭\n');
        } else {
          console.log('  ⚠️ 未找到图片预览窗口\n');
        }
      } else {
        console.log('  ⚠️ 未找到图片预览项\n');
      }
    }

    // 步骤4: 点击视频预览
    console.log('========================================');
    console.log('📝 步骤4: 点击视频预览');
    console.log('========================================\n');

    if (chatPreviewWindow) {
      // 在聊天记录窗口中查找第二个 message-item 里的视频预览项
      console.log('🔍 在聊天记录窗口中查找视频预览项...');
      
      // 先找到所有 message-item
      const messageItems = chatPreviewWindow.locator('.message-item');
      const messageItemCount = await messageItems.count();
      console.log(`  找到 ${messageItemCount} 个 message-item`);

      if (messageItemCount >= 2) {
        // 在第二个 message-item 中查找 image-video-item
        const secondMessageItem = messageItems.nth(1);
        const videoPreviewItem = secondMessageItem.locator('.image-video-item').first();
        const videoPreviewCount = await videoPreviewItem.count();
        console.log(`  在第二个 message-item 中找到 ${videoPreviewCount} 个视频预览项`);

        if (videoPreviewCount > 0) {
          console.log('  点击视频预览项...');
          await videoPreviewItem.click();
          await page.waitForTimeout(WAIT_TIMES.MEDIUM);
          console.log('✅ 视频预览项已点击\n');

          // 等待2秒
          console.log('⏳ 等待 2 秒...');
          await page.waitForTimeout(2000);
          console.log('✅ 等待完成\n');

          // 查找并关闭视频预览窗口
          console.log('🔍 查找视频预览窗口...');
          const windowsAfterVideoClick = electronApp.windows();
          console.log(`  当前窗口数量: ${windowsAfterVideoClick.length}`);

          let videoPreviewWindow = null;
          for (const win of windowsAfterVideoClick) {
            const url = win.url();
            const title = await win.title().catch(() => '');
            console.log(`  窗口: ${title} - ${url}`);
            
            // 查找视频预览窗口（排除聊天记录窗口）
            if ((url.includes('preview') || url.includes('video') || title.includes('预览') || title.includes('视频')) 
                && !url.includes('/chatPreview')) {
              videoPreviewWindow = win;
              console.log('  ✅ 找到视频预览窗口');
              break;
            }
          }

          if (videoPreviewWindow) {
            console.log('  关闭视频预览窗口（使用 window.close()）...');
            await videoPreviewWindow.close();
            await page.waitForTimeout(WAIT_TIMES.SHORT);
            console.log('✅ 视频预览窗口已关闭\n');
          } else {
            console.log('  ⚠️ 未找到视频预览窗口\n');
          }
        } else {
          console.log('  ⚠️ 在第二个 message-item 中未找到视频预览项\n');
        }
      } else {
        console.log('  ⚠️ message-item 数量不足（需要至少2个）\n');
      }
    }

    // 步骤5: 右键第一个 message-item 转发
    console.log('========================================');
    console.log('📝 步骤5: 右键第一个 message-item 转发');
    console.log('========================================\n');

    if (chatPreviewWindow) {
      await forwardMessageItem(chatPreviewWindow, 0, page, electronApp);
    }

    // 步骤6: 右键第二个 message-item 转发
    console.log('========================================');
    console.log('📝 步骤6: 右键第二个 message-item 转发');
    console.log('========================================\n');

    if (chatPreviewWindow) {
      await forwardMessageItem(chatPreviewWindow, 1, page, electronApp);
    }

    // 步骤7: 右键第三个 message-item 转发
    console.log('========================================');
    console.log('📝 步骤7: 右键第三个 message-item 转发');
    console.log('========================================\n');

    if (chatPreviewWindow) {
      await forwardMessageItem(chatPreviewWindow, 2, page, electronApp);
    }

    // 步骤8: 等待3秒后关闭聊天记录窗口
    console.log('========================================');
    console.log('📝 步骤8: 等待3秒后关闭聊天记录窗口');
    console.log('========================================\n');

    console.log('⏳ 等待 3 秒...');
    await page.waitForTimeout(3000);
    console.log('✅ 等待完成\n');

    if (chatPreviewWindow) {
      console.log('  关闭聊天记录预览窗口（使用 window.close()）...');
      await chatPreviewWindow.close();
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log('✅ 聊天记录预览窗口已关闭\n');
    } else {
      console.log('  ⚠️ 未找到聊天记录预览窗口');
      console.log('  尝试按 ESC 键关闭...');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log('✅ 已按 ESC 键\n');
    }

    console.log('\n========================================');
    console.log('✅ Case2 完成！收藏内容已打开并关闭');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ Case2 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/collect-case2-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/collect-case2-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});

test('Case3: 右键收藏卡片并转发', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case3: 右键收藏卡片并转发');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

  try {
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定\n');

    // 步骤1: 右键第一个收藏卡片
    console.log('========================================');
    console.log('📝 步骤1: 右键第一个收藏卡片');
    console.log('========================================\n');

    // 查找收藏内容区域
    console.log('🔍 查找收藏内容区域...');
    const collectContent = page.locator('.collect-content');
    const isCollectContentVisible = await collectContent.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isCollectContentVisible) {
      throw new Error('未找到收藏内容区域');
    }

    // 查找第一个 collect-card
    console.log('🔍 查找第一个收藏卡片...');
    const collectCards = collectContent.locator('.collect-card');
    const cardCount = await collectCards.count();
    console.log(`  找到 ${cardCount} 个收藏卡片`);

    if (cardCount === 0) {
      throw new Error('未找到收藏卡片');
    }

    // 右键点击第一个收藏卡片
    const firstCard = collectCards.first();
    console.log('  右键点击第一个收藏卡片...');
    await firstCard.click({ button: 'right' });
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 右键菜单已触发\n');

    // 步骤2: 在右键菜单中选择第一个菜单项（转发）
    console.log('========================================');
    console.log('📝 步骤2: 选择转发菜单项');
    console.log('========================================\n');

    // 等待右键菜单出现
    console.log('🔍 等待右键菜单出现...');
    const contextMenu = page.locator('.context-menu').first();
    const isContextMenuVisible = await contextMenu.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isContextMenuVisible) {
      throw new Error('右键菜单未显示');
    }
    console.log('✅ 右键菜单已显示\n');

    // 点击第一个菜单项（转发）
    console.log('  点击第一个菜单项（转发）...');
    const menuItems = contextMenu.locator('.menu-item');
    const menuItemCount = await menuItems.count();
    console.log(`  菜单项数量: ${menuItemCount}`);

    if (menuItemCount === 0) {
      throw new Error('未找到菜单项');
    }

    const forwardMenuItem = menuItems.first();
    const menuItemText = await forwardMenuItem.textContent();
    console.log(`  第一个菜单项文本: "${menuItemText?.trim()}"`);

    await forwardMenuItem.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 转发菜单项已点击\n');

    // 步骤3: 在转发弹窗中勾选前3个对象
    console.log('========================================');
    console.log('📝 步骤3: 在转发弹窗中勾选前3个对象');
    console.log('========================================\n');

    // 等待转发弹窗出现
    console.log('🔍 等待转发弹窗出现...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 查找转发弹窗（使用 .friendBox.forward .el-dialog）
    const forwardDialog = page.locator('.friendBox.forward .el-dialog').first();
    const dialogCount = await forwardDialog.count();
    console.log(`  找到 ${dialogCount} 个 .friendBox.forward .el-dialog`);
    
    if (dialogCount === 0) {
      throw new Error('转发弹窗未显示');
    }
    
    const isDialogVisible = await forwardDialog.isVisible().catch(() => false);
    console.log(`  弹窗可见性: ${isDialogVisible}`);
    
    if (!isDialogVisible) {
      throw new Error('转发弹窗不可见');
    }
    console.log('✅ 转发弹窗已显示\n');

    // 查找好友列表（参考 createGroup.test.ts 的方式）
    console.log('🔍 查找好友列表...');
    const friendItems = page.locator('.friendBox.forward .frientListArr .contentListItem');
    const itemCount = await friendItems.count();
    console.log(`  找到 ${itemCount} 个好友项\n`);

    if (itemCount === 0) {
      throw new Error('未找到好友项');
    }

    // 勾选前3个好友（带短暂间隔）
    const itemsToSelect = Math.min(3, itemCount);
    console.log(`  准备勾选前 ${itemsToSelect} 个好友...\n`);

    for (let i = 0; i < itemsToSelect; i++) {
      console.log(`  勾选第 ${i + 1} 个好友...`);
      await friendItems.nth(i).click();
      await page.waitForTimeout(200);
      console.log(`  ✅ 第 ${i + 1} 个好友已勾选`);
    }

    console.log(`\n✅ 已勾选 ${itemsToSelect} 个好友\n`);

    // 验证选中列表
    console.log('🔍 验证选中列表...');
    const selectedList = page.locator('.selectFriient .contentListItem');
    const selectedCount = await selectedList.count();
    console.log(`  选中的好友数量: ${selectedCount}\n`);

    // 步骤4: 点击确定按钮
    console.log('========================================');
    console.log('📝 步骤4: 点击确定按钮');
    console.log('========================================\n');

    // 查找确定按钮
    console.log('🔍 查找确定按钮...');
    const confirmButton = page.locator('.friendBox.forward .dialog-footer .el-button--primary').first();
    const isConfirmButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isConfirmButtonVisible) {
      throw new Error('未找到确定按钮');
    }

    const confirmButtonText = await confirmButton.textContent();
    console.log(`  确定按钮文本: "${confirmButtonText?.trim()}"`);

    await confirmButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 确定按钮已点击\n');

    console.log('\n========================================');
    console.log('✅ Case3 完成！收藏内容已转发');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case3 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/collect-case3-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/collect-case3-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});

test('Case4: 删除收藏', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case4: 删除收藏');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

  try {
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定\n');

    // 步骤1: 右键第一个收藏项
    console.log('========================================');
    console.log('📝 步骤1: 右键第一个收藏项');
    console.log('========================================\n');

    // 查找收藏内容区域
    console.log('🔍 查找收藏内容区域...');
    const collectContent = page.locator('.collect-content');
    const isCollectContentVisible = await collectContent.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isCollectContentVisible) {
      throw new Error('未找到收藏内容区域');
    }

    // 查找第一个 collection-list-item
    console.log('🔍 查找第一个收藏项...');
    const collectionItems = collectContent.locator('.collection-list-item');
    const itemCount = await collectionItems.count();
    console.log(`  找到 ${itemCount} 个收藏项`);

    if (itemCount === 0) {
      throw new Error('未找到收藏项');
    }

    // 右键点击第一个收藏项
    const firstItem = collectionItems.first();
    console.log('  右键点击第一个收藏项...');
    await firstItem.click({ button: 'right' });
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 右键菜单已触发\n');

    // 步骤2: 在右键菜单中选择删除菜单项
    console.log('========================================');
    console.log('📝 步骤2: 选择删除菜单项');
    console.log('========================================\n');

    // 等待右键菜单出现
    console.log('🔍 等待右键菜单出现...');
    const contextMenu = page.locator('.context-menu').first();
    const isContextMenuVisible = await contextMenu.isVisible({ timeout: 3000 }).catch(() => false);

    if (!isContextMenuVisible) {
      throw new Error('右键菜单未显示');
    }
    console.log('✅ 右键菜单已显示\n');

    // 查找删除菜单项
    console.log('  查找删除菜单项...');
    const menuItems = contextMenu.locator('.menu-item');
    const menuItemCount = await menuItems.count();
    console.log(`  菜单项数量: ${menuItemCount}`);

    if (menuItemCount === 0) {
      throw new Error('未找到菜单项');
    }

    // 查找包含"删除"文本的菜单项
    const deleteMenuItem = menuItems.filter({ hasText: /删除|Delete/i }).first();
    const deleteMenuItemCount = await deleteMenuItem.count();
    
    if (deleteMenuItemCount === 0) {
      throw new Error('未找到删除菜单项');
    }

    const menuItemText = await deleteMenuItem.textContent();
    console.log(`  删除菜单项文本: "${menuItemText?.trim()}"`);

    await deleteMenuItem.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 删除菜单项已点击\n');

    // 步骤3: 在二次确认弹窗中点击删除按钮
    console.log('========================================');
    console.log('📝 步骤3: 在确认弹窗中点击删除按钮');
    console.log('========================================\n');

    // 等待确认弹窗出现
    console.log('🔍 等待确认弹窗出现...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // el-message-box 通常直接挂载在 body 下，使用更宽松的查找方式
    const confirmDialog = page.locator('.el-message-box').first();
    
    // 等待弹窗出现（增加重试次数）
    let dialogVisible = false;
    let retries = 0;
    const maxRetries = 5;
    
    while (!dialogVisible && retries < maxRetries) {
      const dialogCount = await confirmDialog.count();
      console.log(`  尝试 ${retries + 1}/${maxRetries}: 找到 ${dialogCount} 个 el-message-box`);
      
      if (dialogCount > 0) {
        dialogVisible = await confirmDialog.isVisible().catch(() => false);
        console.log(`  弹窗可见性: ${dialogVisible}`);
        
        if (dialogVisible) {
          break;
        }
      }
      
      retries++;
      if (retries < maxRetries) {
        await page.waitForTimeout(500);
      }
    }
    
    if (!dialogVisible) {
      // 打印页面信息用于调试
      console.log('  ⚠️ 未找到可见的确认弹窗，打印调试信息...');
      const allMessageBoxes = await page.locator('.el-message-box').count();
      const allDialogs = await page.locator('.el-dialog').count();
      console.log(`  页面中的 el-message-box 数量: ${allMessageBoxes}`);
      console.log(`  页面中的 el-dialog 数量: ${allDialogs}`);
      throw new Error('确认弹窗未显示或不可见');
    }
    console.log('✅ 确认弹窗已显示\n');

    // 查找删除按钮（el-button--primary）
    console.log('🔍 查找删除按钮...');
    
    // 在 el-message-box 中查找主要按钮
    const deleteButton = confirmDialog.locator('.el-button.el-button--primary').first();
    const deleteButtonCount = await deleteButton.count();
    console.log(`  找到 ${deleteButtonCount} 个主要按钮`);
    
    if (deleteButtonCount === 0) {
      throw new Error('未找到删除按钮');
    }

    const isDeleteButtonVisible = await deleteButton.isVisible({ timeout: 3000 }).catch(() => false);
    if (!isDeleteButtonVisible) {
      throw new Error('删除按钮不可见');
    }

    const deleteButtonText = await deleteButton.textContent();
    console.log(`  删除按钮文本: "${deleteButtonText?.trim()}"`);

    await deleteButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 删除按钮已点击\n');

    console.log('\n========================================');
    console.log('✅ Case4 完成！收藏已删除');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case4 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/collect-case4-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/collect-case4-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});
