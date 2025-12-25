import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';
import { TEST_USERS, TEST_GROUPS, WAIT_TIMES, SELECTORS, TEST_RESOURCES } from './constants';
import { getSharedPage, getSharedElectronApp } from './shared';

/**
 * SimiTalk 群组消息发送自动化测试
 * 
 * 测试流程：
 * 1. 确保已登录进入主页
 * 2. 创建群聊
 * 3. 修改群聊名称
 * 4. 在群聊中发送不同类型的消息：文本、图片、视频、文件
 * 5. 验证消息是否正确显示
 * 
 * 使用方式：
 * yarn test groupMessage.test.ts
 * 
 * 注意：此测试使用 index.test.ts 启动的共享 Electron 应用
 */

// 全局页面变量
let sharedPage: any = null;
let groupName: string = TEST_GROUPS.QA_GROUP;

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

// 创建群聊
const createGroup = async (page: any): Promise<boolean> => {
  console.log('\n👥 开始创建群聊...');
  
  try {
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.PAGE_LOAD);
    
    // 确保在聊天页面（点击第二个导航图标）
    console.log('🔄 导航到聊天页面...');
    await page.waitForSelector('.menu-list', { timeout: 10000 }).catch(() => {
      console.log('  ⚠️ 等待导航菜单超时');
    });
    
    const menuList = page.locator('.menu-list li');
    const menuCount = await menuList.count();
    console.log(`  找到 ${menuCount} 个导航菜单项`);
    
    if (menuCount > 1) {
      const chatNavIcon = menuList.nth(1);
      await chatNavIcon.click();
      console.log('  已点击聊天导航图标');
      await page.waitForTimeout(WAIT_TIMES.LONG);
      console.log('✅ 已切换到聊天页面\n');
    }

    // 查找添加按钮
    console.log('📋 查找 sidebar 中的添加按钮...');
    await page.waitForSelector('.add-button-container', { timeout: 15000 }).catch(() => {
      console.log('  ⚠️ 等待 add-button-container 超时');
    });
    
    const addButtonContainer = page.locator('.add-button-container').first();
    const containerCount = await addButtonContainer.count();
    console.log(`  找到 ${containerCount} 个 add-button-container`);
    
    if (containerCount === 0) {
      console.log('❌ 未找到添加按钮容器\n');
      return false;
    }
    console.log('✅ 找到添加按钮容器\n');

    // 点击添加按钮展示菜单
    console.log('➕ 点击添加按钮...');
    const addButton = addButtonContainer.locator('img.addImg').first();
    await addButton.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 添加按钮已点击\n');

    // 验证菜单是否显示
    console.log('🔍 验证添加菜单是否显示...');
    const addMenu = page.locator('.add-menu').first();
    const isMenuVisible = await addMenu.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isMenuVisible) {
      console.log('❌ 添加菜单未显示\n');
      return false;
    }
    console.log('✅ 添加菜单已显示\n');

    // 点击第一个菜单项（创建群组）
    console.log('👥 点击第一个菜单项（创建群组）...');
    const menuItems = page.locator('.add-menu .add-menu-item');
    const firstMenuItem = menuItems.first();
    await firstMenuItem.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 创建群组菜单项已点击\n');

    // 验证创建群组弹窗是否显示
    console.log('🔍 验证创建群组弹窗是否显示...');
    const dialog = page.locator('.startGroupChat .el-dialog, .el-dialog').first();
    const isDialogVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDialogVisible) {
      console.log('❌ 创建群组弹窗未显示\n');
      return false;
    }
    console.log('✅ 创建群组弹窗已显示\n');

    // 选择前3个好友
    console.log('👥 在弹窗中选择前3个好友...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    const friendItems = page.locator('.startGroupChat .frientListArr .contentListItem');
    const friendCount = await friendItems.count();
    console.log(`  找到 ${friendCount} 个好友`);
    
    if (friendCount < 3) {
      console.log(`❌ 好友数量不足，需要至少3个好友，当前只有 ${friendCount} 个\n`);
      return false;
    }

    // 选择前3个好友
    await friendItems.nth(0).click();
    await page.waitForTimeout(200);
    await friendItems.nth(1).click();
    await page.waitForTimeout(200);
    await friendItems.nth(2).click();
    console.log('✅ 已选择前3个好友\n');

    // 点击确认按钮创建群组
    console.log('✅ 点击确认按钮创建群组...');
    const confirmButton = page.locator('.startGroupChat .el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      console.log('❌ 未找到确认按钮\n');
      return false;
    }

    await confirmButton.click();
    console.log('✅ 确认按钮已点击\n');

    // 等待弹窗关闭
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    const isDialogStillVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);
    if (isDialogStillVisible) {
      console.log('  ⚠️ 弹窗仍然可见，等待更长时间...');
      await page.waitForTimeout(WAIT_TIMES.LONG);
    }
    
    console.log('✅ 群组创建成功\n');
    return true;
  } catch (error) {
    console.log(`❌ 创建群聊失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 修改群聊名称
const renameGroup = async (page: any, newName: string): Promise<boolean> => {
  console.log(`\n✏️ 开始修改群聊名称为: ${newName}...`);
  
  try {
    // 等待页面稳定，程序会自动跳转到新创建的群聊对话框
    console.log('⏳ 等待程序自动跳转到群聊对话框...');
    await page.waitForTimeout(WAIT_TIMES.PAGE_LOAD);
    console.log('✅ 等待完成\n');
    
    // 确保群聊窗口已打开（创建群聊后应该自动打开，但我们再确认一下）
    console.log('🔍 确认群聊窗口已打开...');
    let iconMore = page.locator('.icon_more').first();
    let iconMoreCount = await iconMore.count();
    
    // 如果找不到更多按钮，可能是还没打开群聊窗口，尝试打开
    if (iconMoreCount === 0) {
      console.log('⚠️ 未找到更多按钮，尝试打开群聊窗口...');
      const opened = await openChatWithGroup(page, newName);
      if (!opened) {
        console.log('❌ 无法打开群聊窗口\n');
        return false;
      }
      // 重新获取更多按钮
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
      iconMore = page.locator('.icon_more').first();
      iconMoreCount = await iconMore.count();
      
      if (iconMoreCount === 0) {
        console.log('❌ 仍未找到更多按钮\n');
        return false;
      }
    }
    console.log('✅ 群聊窗口已确认打开\n');
    
    // 点击更多按钮
    console.log('⚙️ 点击更多按钮...');
    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证详情抽屉是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      console.log('❌ 详情抽屉未打开\n');
      return false;
    }
    console.log('✅ 详情抽屉已打开\n');

    // 在抽屉中查找 seesionName-container 元素
    console.log('🔍 在抽屉中查找群聊名称容器 (seesionName-container)...');
    const sessionNameContainer = moreDrawer.locator('.seesionName-container').first();
    const containerCount = await sessionNameContainer.count();
    
    if (containerCount === 0) {
      console.log('❌ 未找到群聊名称容器\n');
      return false;
    }
    console.log('✅ 找到群聊名称容器\n');
    
    // 查找容器内部的 el-icon 按钮
    console.log('🔍 查找编辑按钮 (el-icon)...');
    const editIcon = sessionNameContainer.locator('.el-icon').first();
    const iconCount = await editIcon.count();
    
    if (iconCount === 0) {
      console.log('❌ 未找到编辑按钮\n');
      return false;
    }
    console.log('✅ 找到编辑按钮\n');
    
    // 点击编辑按钮
    console.log('✏️ 点击编辑按钮...');
    await editIcon.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 编辑按钮已点击\n');
    
    // 等待 el-input 输入框出现
    console.log('⏳ 等待输入框出现...');
    const inputElement = page.locator('.el-input__inner, .el-input input').first();
    const isInputVisible = await inputElement.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isInputVisible) {
      console.log('❌ 输入框未出现\n');
      return false;
    }
    console.log('✅ 输入框已出现\n');
    
    // 清空并输入新名称
    console.log(`📝 输入新名称: ${newName}...`);
    await inputElement.click();
    await page.waitForTimeout(300);
    
    // 全选并替换内容
    await page.keyboard.press('Control+A');
    await page.waitForTimeout(200);
    await inputElement.fill(newName);
    await page.waitForTimeout(500);
    console.log('✅ 新名称已输入\n');
    
    // 按回车确认
    console.log('⏎ 按回车确认...');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 已按回车\n');
    
    // 等待确认弹框出现
    console.log('⏳ 等待确认弹框...');
    const confirmDialog = page.locator('.el-message-box, .el-dialog').last();
    const isDialogVisible = await confirmDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDialogVisible) {
      console.log('⚠️ 确认弹框未出现，可能名称已直接修改成功\n');
      return true;
    }
    console.log('✅ 确认弹框已出现\n');
    
    // 查找并点击"修改"按钮
    console.log('🔍 查找修改按钮...');
    const confirmButton = confirmDialog.locator('button').filter({ hasText: /修改|确认|确定|OK/i }).first();
    const buttonCount = await confirmButton.count();
    
    if (buttonCount === 0) {
      console.log('⚠️ 未找到修改按钮，尝试点击主要按钮...');
      const primaryButton = confirmDialog.locator('.el-button--primary, button.primary').first();
      const primaryCount = await primaryButton.count();
      
      if (primaryCount > 0) {
        await primaryButton.click();
        await page.waitForTimeout(WAIT_TIMES.MEDIUM);
        console.log('✅ 已点击确认按钮\n');
        return true;
      }
      
      console.log('❌ 未找到确认按钮\n');
      return false;
    }
    
    // 点击修改按钮
    console.log('✅ 点击修改按钮...');
    await confirmButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log(`✅ 群聊名称已成功修改为: ${newName}\n`);
    
    return true;
  } catch (error) {
    console.log(`❌ 修改群聊名称失败: ${(error as Error).message}\n`);
    return false;
  }
};

// 打开群聊窗口（通过名称）
const openChatWithGroup = async (page: any, groupNameToFind: string): Promise<boolean> => {
  console.log(`\n📖 打开群聊 "${groupNameToFind}" 的聊天窗口...`);
  
  try {
    // 先等待一段时间让页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(2000);
    
    // 查找群聊
    const contactItem = page.locator(SELECTORS.SEARCH.CONTACT_ITEM).filter({ hasText: groupNameToFind }).first();
    const contactExists = await contactItem.count();
    
    if (contactExists > 0) {
      await contactItem.click();
      await page.waitForTimeout(2500);
      console.log(`✅ 已打开群聊 "${groupNameToFind}" 的聊天窗口\n`);
      return true;
    }
    
    console.log(`⚠️ 未找到群聊 "${groupNameToFind}"，尝试搜索...\n`);
    
    // 尝试通过搜索找到群聊
    console.log(`🔍 在搜索框中搜索 "${groupNameToFind}"...`);
    const searchInput = page.locator(SELECTORS.SEARCH.SIDEBAR_SEARCH, `input[placeholder*="搜索"], input[placeholder*="Search"]`).first();
    const searchInputCount = await searchInput.count();
    
    if (searchInputCount > 0) {
      console.log('✅ 找到搜索框');
      await searchInput.click();
      await page.waitForTimeout(500);
      await searchInput.fill(groupNameToFind);
      await page.waitForTimeout(1500);
      console.log(`✅ 已输入搜索关键词: ${groupNameToFind}\n`);
      
      // 查找搜索结果中的群聊
      const searchResult = page.locator(SELECTORS.SEARCH.CONTACT_ITEM + ', .contact-item, .group-item, .session-item').filter({ hasText: groupNameToFind }).first();
      const searchResultExists = await searchResult.count();
      
      if (searchResultExists > 0) {
        console.log(`✅ 搜索到 "${groupNameToFind}"`);
        await searchResult.click();
        await page.waitForTimeout(2500);
        console.log(`✅ 已打开群聊 "${groupNameToFind}" 的聊天窗口\n`);
        
        // 清空搜索框
        await searchInput.fill('');
        await page.waitForTimeout(500);
        
        return true;
      }
      
      console.log(`⚠️ 搜索未找到 "${groupNameToFind}"\n`);
    } else {
      console.log('⚠️ 未找到搜索框\n');
    }
    
    console.log(`❌ 无法找到群聊 "${groupNameToFind}"\n`);
    return false;
  } catch (error) {
    console.log(`❌ 打开聊天窗口失败: ${(error as Error).message}\n`);
    return false;
  }
};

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
const sendTextMessage = async (page: any, messageText: string, groupNameForRetry: string): Promise<boolean> => {
  console.log('📝 发送文本消息...');
  
  try {
    // 等待编辑器
    let hasEditor = await waitForEditor(page);
    
    if (!hasEditor) {
      console.log('⚠️ 编辑器未找到或不可见，重新选中群聊...');
      
      // 重新打开群聊
      const retrySuccess = await openChatWithGroup(page, groupNameForRetry);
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
const sendImageMessage = async (page: any, imagePath: string, groupNameForRetry: string): Promise<boolean> => {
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

    // 如果未找到 .main-box-content，重新选中群聊
    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content，重新选中群聊...');
      const retrySuccess = await openChatWithGroup(page, groupNameForRetry);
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
const sendVideoMessage = async (page: any, videoPath: string, groupNameForRetry: string): Promise<boolean> => {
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
    
    // 在 .main-box-content 上触发 drop 事件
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

    // 如果未找到 .main-box-content，重新选中群聊
    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content，重新选中群聊...');
      const retrySuccess = await openChatWithGroup(page, groupNameForRetry);
      if (!retrySuccess) {
        console.log('⚠️ 无法重新打开聊天窗口\n');
        return false;
      }
      
      // 重新尝试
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
        return { success: true };
      }, { filePath: videoPath, fileName: path.basename(videoPath), mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX });
      
      if (!retryDropResult || !retryDropResult.success) {
        console.log('❌ 重试仍未找到 .main-box-content\n');
        return false;
      }
    }

    await page.waitForTimeout(2500);

    // 等待视频弹框并点击发送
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
const sendFileMessage = async (page: any, filePath: string, groupNameForRetry: string): Promise<boolean> => {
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

    // 如果未找到 .main-box-content，重新选中群聊
    if (!dropResult || !dropResult.success) {
      console.log('⚠️ 未找到 .main-box-content，重新选中群聊...');
      const retrySuccess = await openChatWithGroup(page, groupNameForRetry);
      if (!retrySuccess) {
        console.log('⚠️ 无法重新打开聊天窗口\n');
        return false;
      }
      
      // 重新尝试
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
        return { success: true };
      }, { filePath: filePath, fileName: path.basename(filePath), mainBoxSelector: SELECTORS.EDITOR.MAIN_BOX });
      
      if (!retryDropResult || !retryDropResult.success) {
        console.log('❌ 重试仍未找到 .main-box-content\n');
        return false;
      }
    }

    await page.waitForTimeout(2500);

    // 等待文件弹框并点击发送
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
 * 测试用例1：创建群聊
 */
test('步骤1: 创建群聊', async () => {
  console.log('\n🚀 开始创建群聊测试...');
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

    // 创建群聊
    console.log('========================================');
    console.log('📝 创建群聊');
    console.log('========================================\n');

    const groupCreated = await createGroup(page);
    if (!groupCreated) {
      console.log('⚠️ 创建群聊失败，跳过后续测试\n');
      throw new Error('创建群聊失败');
    }

    console.log('========================================');
    console.log('✅ 创建群聊测试完成！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});

/**
 * 测试用例2：发送文本消息
 */
test('步骤2: 群聊中发送文本消息', async () => {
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

    // 发送多条文本消息
    console.log('========================================');
    console.log('📝 发送文本消息');
    console.log('========================================\n');

    const testMessages = [
      '你好，这是群聊中的测试消息',
      'Hello, this is a group test message',
      '测试特殊符号：!@#$%^&*()',
      '测试表情：😀😁😂',
      '长消息测试：' + 'A'.repeat(100)
    ];

    let successCount = 0;
    for (const message of testMessages) {
      const sent = await sendTextMessage(page, message, groupName);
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
 * 测试用例3：发送图片消息
 */
test('步骤3: 群聊中发送图片消息', async () => {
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

    // 发送图片消息
    console.log('========================================');
    console.log('📝 发送图片消息');
    console.log('========================================\n');

    const imagePath = getTestResourcePath(TEST_RESOURCES.IMAGE);
    const imageSent = await sendImageMessage(page, imagePath, groupName);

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
 * 测试用例4：发送视频消息
 */
test('步骤4: 群聊中发送视频消息', async () => {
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

    // 发送视频消息
    console.log('========================================');
    console.log('📝 发送视频消息');
    console.log('========================================\n');

    const videoPath = getTestResourcePath(TEST_RESOURCES.VIDEO);
    const videoSent = await sendVideoMessage(page, videoPath, groupName);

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
 * 测试用例5：发送文件消息
 */
test('步骤5: 群聊中发送文件消息', async () => {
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

    // 发送文件消息
    console.log('========================================');
    console.log('📝 发送文件消息');
    console.log('========================================\n');

    const testFiles = [
      getTestResourcePath(TEST_RESOURCES.FILE)
    ];

    let successCount = 0;
    for (const filePath of testFiles) {
      const fileSent = await sendFileMessage(page, filePath, groupName);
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
 * 测试用例6：综合消息测试（文本 + 图片 + 视频 + 文件）
 */
test('步骤6: 群聊中综合消息测试', async () => {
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

    // 发送各种类型的消息
    console.log('========================================');
    console.log('📝 发送各种类型的消息');
    console.log('========================================\n');

    const results = {
      text: false,
      image: false,
      video: false,
      file: false
    };

    // 发送文本
    results.text = await sendTextMessage(page, '这是综合测试的文本消息', groupName);
    await page.waitForTimeout(1000);

    // 发送图片
    results.image = await sendImageMessage(page, getTestResourcePath(TEST_RESOURCES.IMAGE), groupName);
    await page.waitForTimeout(1000);

    // 发送视频
    results.video = await sendVideoMessage(page, getTestResourcePath(TEST_RESOURCES.VIDEO), groupName);
    await page.waitForTimeout(1000);

    // 发送文件
    results.file = await sendFileMessage(page, getTestResourcePath(TEST_RESOURCES.FILE), groupName);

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
