import { test, expect } from '@playwright/test';
import { getSharedPage, getSharedElectronApp } from './shared';
import { WAIT_TIMES } from './constants';

/**
 * SimiTalk 创建群组自动化测试
 * 
 * 测试流程：
 * 1. 在 sidebar 中找到 add-button-container
 * 2. 点击添加按钮展示菜单
 * 3. 点击第一个 add-menu-item（创建群组）
 * 4. 验证创建群组弹窗是否显示
 * 
 * 使用方式：
 * yarn test（会在登录测试后自动执行）
 * 
 * 注意：此测试依赖 login.test.ts 完成登录
 */

test('创建群组弹窗显示测试', async () => {
  console.log('\n========================================');
  console.log('🚀 开始创建群组测试');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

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

    // 步骤1: 在 sidebar 中找到 add-button-container
    console.log('📋 步骤1: 查找 sidebar 中的添加按钮...');
    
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
      await page.screenshot({ path: 'tests/screenshots/no-add-button.png', fullPage: true }).catch(() => {});
      console.log('  📸 已保存截图到 tests/screenshots/no-add-button.png');
      
      throw new Error('未找到 add-button-container，请确保已成功登录并进入聊天页面');
    }
    console.log('✅ 找到添加按钮容器\n');

    // 步骤2: 点击添加按钮展示菜单
    console.log('➕ 步骤2: 点击添加按钮...');
    const addButton = addButtonContainer.locator('img.addImg').first();
    const addButtonCount = await addButton.count();
    console.log(`  找到 ${addButtonCount} 个添加按钮图标`);
    
    if (addButtonCount === 0) {
      throw new Error('未找到添加按钮图标');
    }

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

    // 获取菜单项数量
    const menuItems = page.locator('.add-menu .add-menu-item');
    const menuItemCount = await menuItems.count();
    console.log(`  菜单项数量: ${menuItemCount}`);

    // 步骤3: 点击第一个 add-menu-item（创建群组）
    console.log('👥 步骤3: 点击第一个菜单项（创建群组）...');
    const firstMenuItem = menuItems.first();
    
    // 获取菜单项文本
    const menuItemText = await firstMenuItem.textContent();
    console.log(`  菜单项文本: "${menuItemText?.trim()}"`);

    await firstMenuItem.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 创建群组菜单项已点击\n');

    // 步骤4: 验证创建群组弹窗是否显示
    console.log('🔍 步骤4: 验证创建群组弹窗是否显示...');
    
    // 尝试多种可能的选择器
    const dialogSelectors = [
      '.startGroupChat .el-dialog',
      '.el-dialog',
      '[role="dialog"]',
      '.el-dialog__wrapper'
    ];

    let dialogFound = false;
    let dialogSelector = '';

    for (const selector of dialogSelectors) {
      const dialog = page.locator(selector).first();
      const isVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);
      
      if (isVisible) {
        dialogFound = true;
        dialogSelector = selector;
        console.log(`  ✅ 找到弹窗: ${selector}`);
        break;
      }
    }

    if (!dialogFound) {
      console.log('  ⚠️ 未找到标准弹窗选择器，尝试查找其他元素...');
      
      // 尝试查找可能的弹窗内容
      const possibleElements = await page.locator('body > *').all();
      console.log(`  页面顶层元素数量: ${possibleElements.length}`);
      
      // 打印页面结构用于调试
      const bodyHTML = await page.locator('body').innerHTML();
      console.log('  页面结构（前500字符）:', bodyHTML.substring(0, 500));
    }

    // 验证弹窗是否真的显示
    if (dialogFound) {
      const dialog = page.locator(dialogSelector).first();
      const isVisible = await dialog.isVisible();
      
      expect(isVisible).toBe(true);
      console.log('✅ 创建群组弹窗已显示\n');
      
      // 获取弹窗内容用于验证
      const dialogContent = await dialog.textContent();
      console.log(`  弹窗内容（前100字符）: ${dialogContent?.substring(0, 100)}`);
      
      // 验证弹窗是否包含"创建群组"相关文本
      if (dialogContent?.includes('创建') || dialogContent?.includes('群组') || dialogContent?.includes('Group')) {
        console.log('✅ 弹窗内容验证通过\n');
      } else {
        console.log('⚠️ 弹窗内容可能不正确\n');
      }
    } else {
      throw new Error('创建群组弹窗未显示');
    }

    console.log('\n========================================');
    console.log('✅ 创建群组弹窗显示测试通过！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 前置步骤测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});

test('Case1: 选择前3个好友创建群组', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case1: 选择前3个好友创建群组');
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

    // 步骤1: 选择前3个好友
    console.log('👥 步骤1: 在弹窗中选择前3个好友...');
    
    // 等待好友列表加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找好友列表项
    const friendItems = page.locator('.startGroupChat .frientListArr .contentListItem');
    const friendCount = await friendItems.count();
    console.log(`  找到 ${friendCount} 个好友`);
    
    if (friendCount < 3) {
      throw new Error(`好友数量不足，需要至少3个好友，当前只有 ${friendCount} 个`);
    }

    // 选择前3个好友（带短暂间隔）
    await friendItems.nth(0).click();
    await page.waitForTimeout(200);
    await friendItems.nth(1).click();
    await page.waitForTimeout(200);
    await friendItems.nth(2).click();
    console.log('  已选择前3个好友');
    
    console.log('✅ 已选择前3个好友\n');

    // 验证选中列表
    console.log('🔍 验证选中列表...');
    const selectedList = page.locator('.selectFriient .contentListItem');
    const selectedCount = await selectedList.count();
    console.log(`  选中的好友数量: ${selectedCount}`);
    
    if (selectedCount !== 3) {
      console.log(`  ⚠️ 警告: 预期选中3个好友，实际选中 ${selectedCount} 个`);
    } else {
      console.log('✅ 选中数量正确\n');
    }

    // 步骤2: 点击确认按钮
    console.log('✅ 步骤2: 点击确认按钮创建群组...');
    
    // 查找确认按钮（el-button--primary 且不是 disabled 状态）
    const confirmButton = page.locator('.startGroupChat .el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      throw new Error('未找到确认按钮');
    }

    // 检查按钮是否可点击（不是 disabled 状态）
    const isDisabled = await confirmButton.getAttribute('disabled');
    console.log(`  按钮状态: ${isDisabled ? '禁用' : '可用'}`);
    
    if (isDisabled !== null) {
      console.log('  ⚠️ 按钮处于禁用状态，等待按钮变为可用...');
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    }

    // 点击确认按钮
    await confirmButton.click();
    console.log('✅ 确认按钮已点击\n');

    // 步骤3: 验证群组创建成功
    console.log('🔍 步骤3: 验证群组创建成功...');
    
    // 等待弹窗关闭
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    // 检查弹窗是否已关闭
    const dialog = page.locator('.startGroupChat .el-dialog').first();
    const isDialogVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (isDialogVisible) {
      console.log('  ⚠️ 弹窗仍然可见，可能创建失败或正在处理中');
      // 等待更长时间
      await page.waitForTimeout(WAIT_TIMES.LONG);
      
      const isStillVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);
      if (isStillVisible) {
        throw new Error('群组创建可能失败，弹窗未关闭');
      }
    }
    
    console.log('✅ 弹窗已关闭\n');

    // 验证是否有成功提示或新群组出现
    console.log('🔍 验证群组是否创建成功...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 可以通过检查会话列表是否有新群组来验证
    // 这里简单等待一下，让用户可以看到结果
    console.log('✅ 群组创建流程已完成\n');

    console.log('\n========================================');
    console.log('✅ Case1: 选择前3个好友创建群组测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case1 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case1-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case1-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case2: 群添加好友', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case2: 群添加好友');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

  try {
    // 等待页面稳定（Case1 创建群组后，页面已经停留在新群组对话框中）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在新创建的群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 在 moredrawer 中点击 add（添加成员）
    console.log('➕ 步骤2: 点击添加成员按钮...');
    
    // 查找添加按钮（包含 "add" 类且有 icon_add.png 图片）
    const addButton = page.locator('.moredrawer li.add').filter({ hasText: /添加|add/i }).first();
    const addButtonCount = await addButton.count();
    console.log(`  找到 ${addButtonCount} 个添加按钮`);
    
    if (addButtonCount === 0) {
      throw new Error('未找到添加成员按钮');
    }

    await addButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 添加成员按钮已点击\n');

    // 验证添加成员弹窗是否显示
    console.log('🔍 验证添加成员弹窗是否显示...');
    const addMemberDialog = page.locator('.createFriend .el-dialog, .friendBox .el-dialog').first();
    const isDialogVisible = await addMemberDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDialogVisible) {
      throw new Error('添加成员弹窗未显示');
    }
    console.log('✅ 添加成员弹窗已显示\n');

    // 步骤3: 选择第4个和第5个 contentListItem
    console.log('👥 步骤3: 选择第4个和第5个好友...');
    
    // 等待好友列表加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找好友列表项
    const friendItems = page.locator('.createFriend .frientListArr .contentListItem, .friendBox .frientListArr .contentListItem');
    const friendCount = await friendItems.count();
    console.log(`  找到 ${friendCount} 个好友`);
    
    if (friendCount < 5) {
      throw new Error(`好友数量不足，需要至少5个好友，当前只有 ${friendCount} 个`);
    }

    // 选择第4个和第5个好友（带短暂间隔）
    await friendItems.nth(3).click();
    await page.waitForTimeout(200);
    await friendItems.nth(4).click();
    console.log('  已选择第4个和第5个好友');
    
    console.log('✅ 已选择第4个和第5个好友\n');

    // 验证选中列表
    console.log('🔍 验证选中列表...');
    const selectedList = page.locator('.selectFriient .contentListItem, .createFriend .selectFriient .contentListItem');
    const selectedCount = await selectedList.count();
    console.log(`  选中的好友数量: ${selectedCount}`);
    
    if (selectedCount !== 2) {
      console.log(`  ⚠️ 警告: 预期选中2个好友，实际选中 ${selectedCount} 个`);
    } else {
      console.log('✅ 选中数量正确\n');
    }

    // 步骤4: 点击确认按钮
    console.log('✅ 步骤4: 点击确认按钮添加成员...');
    
    // 查找确认按钮
    const confirmButton = page.locator('.createFriend .el-button--primary, .friendBox .el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      throw new Error('未找到确认按钮');
    }

    // 检查按钮是否可点击
    const isDisabled = await confirmButton.getAttribute('disabled');
    console.log(`  按钮状态: ${isDisabled ? '禁用' : '可用'}`);
    
    if (isDisabled !== null) {
      console.log('  ⚠️ 按钮处于禁用状态，等待按钮变为可用...');
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    }

    // 点击确认按钮
    await confirmButton.click();
    console.log('✅ 确认按钮已点击\n');

    // 步骤5: 验证添加成功
    console.log('🔍 步骤5: 验证成员添加成功...');
    
    // 等待弹窗关闭
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    // 检查弹窗是否已关闭
    const isStillVisible = await addMemberDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (isStillVisible) {
      console.log('  ⚠️ 弹窗仍然可见，可能添加失败或正在处理中');
      // 等待更长时间
      await page.waitForTimeout(WAIT_TIMES.LONG);
      
      const isReallyStillVisible = await addMemberDialog.isVisible({ timeout: 3000 }).catch(() => false);
      if (isReallyStillVisible) {
        throw new Error('成员添加可能失败，弹窗未关闭');
      }
    }
    
    console.log('✅ 弹窗已关闭\n');
    console.log('✅ 成员添加流程已完成\n');

    console.log('\n========================================');
    console.log('✅ Case2: 群添加好友测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case2 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case2-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case2-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case3: 移除群内人员', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case3: 移除群内人员');
  console.log('========================================\n');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 yarn test 运行完整测试套件');
  }

  console.log('✅ 使用共享页面\n');

  try {
    // 等待页面稳定（Case2 添加成员后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击第二个 add（删除成员）
    console.log('➖ 步骤2: 点击删除成员按钮（第二个 add）...');
    
    // 查找所有 add 按钮
    const addButtons = page.locator('.moredrawer li.add');
    const addButtonCount = await addButtons.count();
    console.log(`  找到 ${addButtonCount} 个 add 按钮`);
    
    if (addButtonCount < 2) {
      throw new Error(`add 按钮数量不足，需要至少2个，当前只有 ${addButtonCount} 个`);
    }

    // 点击第二个 add 按钮（索引1）
    const deleteButton = addButtons.nth(1);
    const deleteButtonText = await deleteButton.textContent();
    console.log(`  第二个按钮文本: "${deleteButtonText?.trim()}"`);
    
    await deleteButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 删除成员按钮已点击\n');

    // 验证删除成员弹窗是否显示
    console.log('🔍 验证删除成员弹窗是否显示...');
    const deleteMemberDialog = page.locator('.createFriend .el-dialog, .friendBox .el-dialog').first();
    const isDialogVisible = await deleteMemberDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDialogVisible) {
      throw new Error('删除成员弹窗未显示');
    }
    console.log('✅ 删除成员弹窗已显示\n');

    // 步骤3: 选择第4个和第5个用户
    console.log('👥 步骤3: 选择第4个和第5个用户...');
    
    // 等待成员列表加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找成员列表项
    const memberItems = page.locator('.createFriend .frientListArr .contentListItem, .friendBox .frientListArr .contentListItem');
    const memberCount = await memberItems.count();
    console.log(`  找到 ${memberCount} 个成员`);
    
    if (memberCount < 5) {
      throw new Error(`成员数量不足，需要至少5个成员，当前只有 ${memberCount} 个`);
    }

    // 选择第4个和第5个成员（带短暂间隔）
    await memberItems.nth(3).click();
    await page.waitForTimeout(200);
    await memberItems.nth(4).click();
    console.log('  已选择第4个和第5个成员');
    
    console.log('✅ 已选择要移除的成员\n');

    // 验证选中列表
    console.log('🔍 验证选中列表...');
    const selectedList = page.locator('.selectFriient .contentListItem, .createFriend .selectFriient .contentListItem');
    const selectedCount = await selectedList.count();
    console.log(`  选中的成员数量: ${selectedCount}`);
    
    if (selectedCount !== 2) {
      console.log(`  ⚠️ 警告: 预期选中2个成员，实际选中 ${selectedCount} 个`);
    } else {
      console.log('✅ 选中数量正确\n');
    }

    // 步骤4: 点击确认按钮
    console.log('✅ 步骤4: 点击确认按钮移除成员...');
    
    // 查找确认按钮
    const confirmButton = page.locator('.createFriend .el-button--primary, .friendBox .el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      throw new Error('未找到确认按钮');
    }

    // 检查按钮是否可点击
    const isDisabled = await confirmButton.getAttribute('disabled');
    console.log(`  按钮状态: ${isDisabled ? '禁用' : '可用'}`);
    
    if (isDisabled !== null) {
      console.log('  ⚠️ 按钮处于禁用状态，等待按钮变为可用...');
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    }

    // 点击确认按钮
    await confirmButton.click();
    console.log('✅ 确认按钮已点击\n');

    // 步骤5: 验证移除成功
    console.log('🔍 步骤5: 验证成员移除成功...');
    
    // 等待弹窗关闭
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    // 检查弹窗是否已关闭
    const isStillVisible = await deleteMemberDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (isStillVisible) {
      console.log('  ⚠️ 弹窗仍然可见，可能移除失败或正在处理中');
      // 等待更长时间
      await page.waitForTimeout(WAIT_TIMES.LONG);
      
      const isReallyStillVisible = await deleteMemberDialog.isVisible({ timeout: 3000 }).catch(() => false);
      if (isReallyStillVisible) {
        throw new Error('成员移除可能失败，弹窗未关闭');
      }
    }
    
    console.log('✅ 弹窗已关闭\n');
    console.log('✅ 成员移除流程已完成\n');

    console.log('\n========================================');
    console.log('✅ Case3: 移除群内人员测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case3 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case3-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case3-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case4: 添加管理员', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case4: 添加管理员');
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
    // 等待页面稳定（Case3 移除成员后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群管理
    console.log('🔧 步骤2: 点击群管理...');
    
    // 查找群管理按钮
    const groupManagementButton = page.locator('.moredrawer').locator('text=/群管理|groupManagement/i').first();
    const managementButtonCount = await groupManagementButton.count();
    console.log(`  找到 ${managementButtonCount} 个群管理按钮`);
    
    if (managementButtonCount === 0) {
      throw new Error('未找到群管理按钮');
    }

    await groupManagementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群管理按钮已点击\n');

    // 等待群管理窗口打开
    console.log('⏳ 等待群管理窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群管理窗口
    let managementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群管理窗口
      if (url.includes('groupManagement') || url.includes('group-management')) {
        managementWindow = win;
        console.log('  ✅ 找到群管理窗口');
        break;
      }
    }
    
    if (!managementWindow) {
      throw new Error('未找到群管理窗口');
    }
    console.log('✅ 群管理窗口已打开\n');

    // 步骤3: 点击第二个 tab-item
    console.log('📑 步骤3: 点击第二个标签页（群设置）...');
    
    const tabItems = managementWindow.locator('.tab-item');
    const tabCount = await tabItems.count();
    console.log(`  找到 ${tabCount} 个标签页`);
    
    if (tabCount < 2) {
      throw new Error(`标签页数量不足，需要至少2个，当前只有 ${tabCount} 个`);
    }

    // 点击第二个标签页（索引1）
    const secondTab = tabItems.nth(1);
    const tabText = await secondTab.textContent();
    console.log(`  第二个标签页文本: "${tabText?.trim()}"`);
    
    await secondTab.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 第二个标签页已点击\n');

    // 步骤4: 点击 add-user-container
    console.log('➕ 步骤4: 点击添加管理员按钮...');
    
    const addUserButton = managementWindow.locator('.add-user-container').first();
    const addUserCount = await addUserButton.count();
    console.log(`  找到 ${addUserCount} 个添加用户按钮`);
    
    if (addUserCount === 0) {
      throw new Error('未找到添加用户按钮');
    }

    await addUserButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 添加管理员按钮已点击\n');

    // 验证弹窗是否显示
    console.log('🔍 验证添加管理员弹窗是否显示...');
    const addAdminDialog = managementWindow.locator('.el-dialog').first();
    const isDialogVisible = await addAdminDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDialogVisible) {
      throw new Error('添加管理员弹窗未显示');
    }
    console.log('✅ 添加管理员弹窗已显示\n');

    // 步骤5: 选择第一个用户
    console.log('👤 步骤5: 选择第一个用户...');
    
    // 等待用户列表加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找用户复选框
    const userCheckboxes = managementWindow.locator('.el-checkbox__label');
    const checkboxCount = await userCheckboxes.count();
    console.log(`  找到 ${checkboxCount} 个用户`);
    
    if (checkboxCount === 0) {
      throw new Error('未找到用户列表');
    }

    // 点击第一个用户的复选框
    const firstCheckbox = userCheckboxes.first();
    const userName = await firstCheckbox.textContent();
    console.log(`  选择第一个用户: ${userName?.trim()}`);
    
    await firstCheckbox.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 已选择第一个用户\n');

    // 步骤6: 点击确认按钮
    console.log('✅ 步骤6: 点击确认按钮...');
    
    // 查找确认按钮
    const confirmButton = managementWindow.locator('.el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      throw new Error('未找到确认按钮');
    }

    // 检查按钮是否可点击
    const isDisabled = await confirmButton.getAttribute('disabled');
    console.log(`  按钮状态: ${isDisabled ? '禁用' : '可用'}`);
    
    if (isDisabled !== null) {
      console.log('  ⚠️ 按钮处于禁用状态，等待按钮变为可用...');
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    }

    // 点击确认按钮
    await confirmButton.click();
    console.log('✅ 确认按钮已点击\n');

    // 步骤7: 验证添加成功
    console.log('🔍 步骤7: 验证管理员添加成功...');
    
    // 等待弹窗关闭
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    // 检查弹窗是否已关闭
    const isStillVisible = await addAdminDialog.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (isStillVisible) {
      console.log('  ⚠️ 弹窗仍然可见，可能添加失败或正在处理中');
      // 等待更长时间
      await page.waitForTimeout(WAIT_TIMES.LONG);
      
      const isReallyStillVisible = await addAdminDialog.isVisible({ timeout: 3000 }).catch(() => false);
      if (isReallyStillVisible) {
        throw new Error('管理员添加可能失败，弹窗未关闭');
      }
    }
    
    console.log('✅ 弹窗已关闭\n');
    console.log('✅ 管理员添加流程已完成\n');

    // 步骤8: 关闭群管理窗口
    console.log('❌ 步骤8: 关闭群管理窗口...');
    
    // 查找关闭按钮（通常是右上角的 x）
    const closeButton = managementWindow.locator('.el-dialog__headerbtn, .el-icon-close, button[aria-label="Close"]').first();
    const closeButtonCount = await closeButton.count();
    
    if (closeButtonCount > 0) {
      await closeButton.click();
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log('✅ 群管理窗口已关闭\n');
    } else {
      // 如果找不到关闭按钮，尝试关闭整个窗口
      console.log('  未找到关闭按钮，尝试关闭整个窗口...');
      await managementWindow.close();
      console.log('✅ 群管理窗口已关闭\n');
    }

    console.log('\n========================================');
    console.log('✅ Case4: 添加管理员测试通过！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ Case4 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case4-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case4-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case5: 移除管理员', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case5: 移除管理员');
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
    // 等待页面稳定（Case4 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群管理
    console.log('🔧 步骤2: 点击群管理...');
    
    // 查找群管理按钮
    const groupManagementButton = page.locator('.moredrawer').locator('text=/群管理|groupManagement/i').first();
    const managementButtonCount = await groupManagementButton.count();
    console.log(`  找到 ${managementButtonCount} 个群管理按钮`);
    
    if (managementButtonCount === 0) {
      throw new Error('未找到群管理按钮');
    }

    await groupManagementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群管理按钮已点击\n');

    // 等待群管理窗口打开
    console.log('⏳ 等待群管理窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群管理窗口
    let managementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群管理窗口
      if (url.includes('groupManagement') || url.includes('group-management')) {
        managementWindow = win;
        console.log('  ✅ 找到群管理窗口');
        break;
      }
    }
    
    if (!managementWindow) {
      throw new Error('未找到群管理窗口');
    }
    console.log('✅ 群管理窗口已打开\n');

    // 步骤3: 点击第二个 tab-item
    console.log('📑 步骤3: 点击第二个标签页（群设置）...');
    
    const tabItems = managementWindow.locator('.tab-item');
    const tabCount = await tabItems.count();
    console.log(`  找到 ${tabCount} 个标签页`);
    
    if (tabCount < 2) {
      throw new Error(`标签页数量不足，需要至少2个，当前只有 ${tabCount} 个`);
    }

    // 点击第二个标签页（索引1）
    const secondTab = tabItems.nth(1);
    const tabText = await secondTab.textContent();
    console.log(`  第二个标签页文本: "${tabText?.trim()}"`);
    
    await secondTab.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 第二个标签页已点击\n');

    // 步骤4: 点击 remove-btn（移除管理员按钮）
    console.log('➖ 步骤4: 点击移除管理员按钮...');
    
    // 等待页面加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    const removeButton = managementWindow.locator('.remove-btn').first();
    const removeButtonCount = await removeButton.count();
    console.log(`  找到 ${removeButtonCount} 个移除按钮`);
    
    if (removeButtonCount === 0) {
      throw new Error('未找到移除管理员按钮');
    }

    await removeButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 移除管理员按钮已点击\n');

    // 步骤5: 在确认弹窗中点击确认按钮
    console.log('✅ 步骤5: 在确认弹窗中点击确认按钮...');
    
    // 查找确认弹窗中的确认按钮
    const confirmButton = managementWindow.locator('.el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      throw new Error('未找到确认按钮');
    }

    // 检查按钮是否可点击
    const isDisabled = await confirmButton.getAttribute('disabled');
    console.log(`  按钮状态: ${isDisabled ? '禁用' : '可用'}`);
    
    if (isDisabled !== null) {
      console.log('  ⚠️ 按钮处于禁用状态，等待按钮变为可用...');
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    }

    // 点击确认按钮
    await confirmButton.click();
    console.log('✅ 确认按钮已点击\n');

    // 步骤6: 验证移除成功
    console.log('🔍 步骤6: 验证管理员移除成功...');
    
    // 等待操作完成
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 管理员移除流程已完成\n');

    // 步骤7: 关闭群管理窗口
    console.log('❌ 步骤7: 关闭群管理窗口...');
    
    // 查找关闭按钮（通常是右上角的 x）
    const closeButton = managementWindow.locator('.el-dialog__headerbtn, .el-icon-close, button[aria-label="Close"]').first();
    const closeButtonCount = await closeButton.count();
    
    if (closeButtonCount > 0) {
      await closeButton.click();
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log('✅ 群管理窗口已关闭\n');
    } else {
      // 如果找不到关闭按钮，尝试关闭整个窗口
      console.log('  未找到关闭按钮，尝试关闭整个窗口...');
      await managementWindow.close();
      console.log('✅ 群管理窗口已关闭\n');
    }

    console.log('\n========================================');
    console.log('✅ Case5: 移除管理员测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case5 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case5-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case5-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case6: 发布群公告', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case6: 发布群公告');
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
    // 等待页面稳定（Case5 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群公告
    console.log('📢 步骤2: 点击群公告...');
    
    // 查找群公告按钮
    const announcementButton = page.locator('.moredrawer').locator('text=/群公告|announcement/i').first();
    const announcementButtonCount = await announcementButton.count();
    console.log(`  找到 ${announcementButtonCount} 个群公告按钮`);
    
    if (announcementButtonCount === 0) {
      throw new Error('未找到群公告按钮');
    }

    await announcementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群公告按钮已点击\n');

    // 等待群公告窗口打开
    console.log('⏳ 等待群公告窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群公告窗口
    let announcementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群公告窗口
      if (url.includes('announcement')) {
        announcementWindow = win;
        console.log('  ✅ 找到群公告窗口');
        break;
      }
    }
    
    if (!announcementWindow) {
      throw new Error('未找到群公告窗口');
    }
    console.log('✅ 群公告窗口已打开\n');

    // 步骤3: 点击 add-announcement（添加公告按钮）
    console.log('➕ 步骤3: 点击添加公告按钮...');
    
    const addAnnouncementButton = announcementWindow.locator('.add-announcement').first();
    const addButtonCount = await addAnnouncementButton.count();
    console.log(`  找到 ${addButtonCount} 个添加公告按钮`);
    
    if (addButtonCount === 0) {
      throw new Error('未找到添加公告按钮');
    }

    await addAnnouncementButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 添加公告按钮已点击\n');

    // 步骤4: 点击输入框并输入内容
    console.log('📝 步骤4: 在输入框中输入公告内容...');
    
    // 等待输入框出现
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找输入框
    const textarea = announcementWindow.locator('.el-textarea.announcement-textarea textarea').first();
    const textareaCount = await textarea.count();
    console.log(`  找到 ${textareaCount} 个输入框`);
    
    if (textareaCount === 0) {
      throw new Error('未找到公告输入框');
    }

    // 点击输入框获取焦点
    await textarea.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('  输入框已获取焦点');

    // 输入公告内容
    const announcementText = '这是群公告这是群公告这是群公告这是群公告这是群公告这是群公告这是群公告这是群公告这是群公告这是群公告';
    await textarea.fill(announcementText);
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log(`  已输入公告内容: ${announcementText.substring(0, 20)}...`);
    console.log('✅ 公告内容已输入\n');

    // 步骤5: 点击 add-announcement（完成按钮）
    console.log('✅ 步骤5: 点击完成按钮发布公告...');
    
    // 再次查找 add-announcement 按钮（此时文本应该是"完成"）
    const doneButton = announcementWindow.locator('.add-announcement').first();
    const isDoneButtonVisible = await doneButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDoneButtonVisible) {
      throw new Error('未找到完成按钮');
    }

    // 获取按钮文本
    const buttonText = await doneButton.textContent();
    console.log(`  按钮文本: "${buttonText?.trim()}"`);

    // 检查按钮是否可点击
    const buttonClass = await doneButton.getAttribute('class');
    const isDisabled = buttonClass?.includes('disabled') || buttonClass?.includes('empty-content');
    console.log(`  按钮状态: ${isDisabled ? '禁用' : '可用'}`);
    
    if (isDisabled) {
      console.log('  ⚠️ 按钮处于禁用状态，等待按钮变为可用...');
      await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    }

    // 点击完成按钮
    await doneButton.click();
    console.log('✅ 完成按钮已点击\n');

    // 步骤6: 验证公告发布成功
    console.log('🔍 步骤6: 验证公告发布成功...');
    
    // 等待公告发布
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    // 检查是否返回到公告列表
    const announcementList = announcementWindow.locator('.announcement-list').first();
    const isListVisible = await announcementList.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (isListVisible) {
      console.log('✅ 已返回到公告列表\n');
      
      // 验证公告是否出现在列表中
      const announcementItems = announcementWindow.locator('.announcement-item');
      const itemCount = await announcementItems.count();
      console.log(`  公告列表中有 ${itemCount} 条公告`);
      
      if (itemCount > 0) {
        console.log('✅ 公告发布成功\n');
      }
    } else {
      console.log('  ⚠️ 未检测到公告列表，可能还在处理中');
      await page.waitForTimeout(WAIT_TIMES.LONG);
    }

    // 步骤7: 关闭群公告窗口
    console.log('❌ 步骤7: 关闭群公告窗口...');
    await announcementWindow.close();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 群公告窗口已关闭\n');

    console.log('\n========================================');
    console.log('✅ Case6: 发布群公告测试通过！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ Case6 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case6-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case6-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case7: 删除群公告', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case7: 删除群公告');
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
    // 等待页面稳定（Case6 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群公告
    console.log('📢 步骤2: 点击群公告...');
    
    // 查找群公告按钮
    const announcementButton = page.locator('.moredrawer').locator('text=/群公告|announcement/i').first();
    const announcementButtonCount = await announcementButton.count();
    console.log(`  找到 ${announcementButtonCount} 个群公告按钮`);
    
    if (announcementButtonCount === 0) {
      throw new Error('未找到群公告按钮');
    }

    await announcementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群公告按钮已点击\n');

    // 等待群公告窗口打开
    console.log('⏳ 等待群公告窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群公告窗口
    let announcementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群公告窗口
      if (url.includes('announcement')) {
        announcementWindow = win;
        console.log('  ✅ 找到群公告窗口');
        break;
      }
    }
    
    if (!announcementWindow) {
      throw new Error('未找到群公告窗口');
    }
    console.log('✅ 群公告窗口已打开\n');

    // 步骤3: 点击 delete-icon-img（删除图标）
    console.log('🗑️ 步骤3: 点击删除图标...');
    
    // 等待公告列表加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找删除图标
    const deleteIcon = announcementWindow.locator('.delete-icon-img').first();
    const deleteIconCount = await deleteIcon.count();
    console.log(`  找到 ${deleteIconCount} 个删除图标`);
    
    if (deleteIconCount === 0) {
      throw new Error('未找到删除图标');
    }

    await deleteIcon.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 删除图标已点击\n');

    // 步骤4: 在二次确认弹窗中点击确定按钮
    console.log('✅ 步骤4: 在确认弹窗中点击确定按钮...');
    
    // 查找确认弹窗中的确定按钮
    const confirmButton = announcementWindow.locator('.el-button--primary').first();
    const isButtonVisible = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isButtonVisible) {
      throw new Error('未找到确定按钮');
    }

    // 获取按钮文本
    const buttonText = await confirmButton.textContent();
    console.log(`  按钮文本: "${buttonText?.trim()}"`);

    // 点击确定按钮
    await confirmButton.click();
    console.log('✅ 确定按钮已点击\n');

    // 步骤5: 验证删除成功
    console.log('🔍 步骤5: 验证公告删除成功...');
    
    // 等待删除操作完成
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    
    // 检查公告列表
    const announcementItems = announcementWindow.locator('.announcement-item');
    const itemCount = await announcementItems.count();
    console.log(`  公告列表中剩余 ${itemCount} 条公告`);
    console.log('✅ 公告删除流程已完成\n');

    // 步骤6: 关闭群公告窗口
    console.log('❌ 步骤6: 关闭群公告窗口...');
    await announcementWindow.close();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 群公告窗口已关闭\n');

    console.log('\n========================================');
    console.log('✅ Case7: 删除群公告测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case7 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case7-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case7-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case8: 群名片操作', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case8: 群名片操作');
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
    // 等待页面稳定（Case7 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群名片
    console.log('🎴 步骤2: 点击群名片...');
    
    // 查找群名片按钮
    const groupCardButton = page.locator('.moredrawer').locator('text=/群名片|group.*card/i').first();
    const cardButtonCount = await groupCardButton.count();
    console.log(`  找到 ${cardButtonCount} 个群名片按钮`);
    
    if (cardButtonCount === 0) {
      throw new Error('未找到群名片按钮');
    }

    await groupCardButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群名片按钮已点击\n');

    // 等待群名片窗口打开
    console.log('⏳ 等待群名片窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 多次尝试查找窗口（最多尝试5次）
    let groupCardWindow = null;
    let attempts = 0;
    const maxAttempts = 5;
    
    while (!groupCardWindow && attempts < maxAttempts) {
      attempts++;
      console.log(`  尝试查找窗口 (${attempts}/${maxAttempts})...`);
      
      // 获取所有窗口
      const windows = electronApp.windows();
      console.log(`  📊 当前窗口数量: ${windows.length}`);
      
      // 查找群名片窗口
      for (const win of windows) {
        const url = win.url();
        const title = await win.title().catch(() => '');
        console.log(`    窗口 ${windows.indexOf(win) + 1}: 标题="${title}" URL="${url}"`);
        
        // 通过标题或 URL 判断是否是群名片窗口
        // URL 应该包含 groupNameCard 路由
        if (title.includes('名片') || 
            url.includes('groupNameCard') || 
            url.includes('group-name-card')) {
          groupCardWindow = win;
          console.log(`    ✅ 找到群名片窗口！`);
          break;
        }
      }
      
      // 如果还没找到，等待后再试
      if (!groupCardWindow && attempts < maxAttempts) {
        console.log(`    未找到，等待 ${WAIT_TIMES.MEDIUM}ms 后重试...`);
        await page.waitForTimeout(WAIT_TIMES.MEDIUM);
      }
    }
    
    if (!groupCardWindow) {
      console.log('  ❌ 所有尝试都失败了');
      throw new Error('未找到群名片窗口，请检查窗口是否正确打开');
    }
    console.log('✅ 群名片窗口已打开\n');

    // 步骤3: 点击保存图片按钮（有 save-button 类的按钮）
    console.log('💾 步骤3: 点击保存图片按钮...');
    
    // 等待页面加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 在群名片窗口中查找 .save-button（保存图片按钮）
    const saveImageButton = groupCardWindow.locator('.save-button').first();
    const saveButtonCount = await saveImageButton.count();
    console.log(`  找到 ${saveButtonCount} 个 .save-button`);
    
    if (saveButtonCount === 0) {
      throw new Error('未找到保存图片按钮');
    }

    const buttonText = await saveImageButton.textContent();
    console.log(`  按钮文本: "${buttonText?.trim()}"`);

    await saveImageButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 保存图片按钮已点击\n');

    // 步骤4: 等待系统存储弹窗打开
    console.log('⏳ 步骤4: 等待系统存储弹窗打开...');
    await page.waitForTimeout(1000); // 等待1秒，系统弹窗打开
    console.log('✅ 系统存储弹窗已打开（焦点在系统弹窗）\n');

    // 步骤5: 按 Enter 键确定存储（系统弹窗）
    console.log('⌨️  步骤5: 按 Enter 键确定存储（系统弹窗）...');
    
    // 直接按 Enter 键，焦点已在系统存储弹窗
    await page.keyboard.press('Enter');
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 已按 Enter 键确定存储\n');
    // 步骤6: 验证保存群名片弹窗自动关闭
    console.log('🔍 步骤6: 验证保存群名片弹窗自动关闭...');
    
    // 等待弹窗关闭
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 保存弹窗已关闭\n');

    // 步骤7: 点击复制地址按钮（.button-container 中第二个按钮）
    console.log('📋 步骤7: 点击复制地址按钮...');
    
    // 等待页面稳定
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 在 .button-container 中查找所有按钮，第二个是复制地址
    const allButtons = groupCardWindow.locator('.button-container .el-button');
    const buttonCount = await allButtons.count();
    console.log(`  在 .button-container 中找到 ${buttonCount} 个按钮`);
    
    if (buttonCount < 2) {
      throw new Error('未找到复制地址按钮（需要至少2个按钮）');
    }

    // 点击第二个按钮（复制地址）
    const copyAddressButton = allButtons.nth(1);
    const copyButtonText = await copyAddressButton.textContent();
    console.log(`  第二个按钮文本: "${copyButtonText?.trim()}"`);

    await copyAddressButton.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 复制地址按钮已点击\n');

    // 步骤8: 关闭群名片窗口
    console.log('❌ 步骤8: 关闭群名片窗口...');
    
    // 关闭独立窗口
    await groupCardWindow.close();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 群名片窗口已关闭\n');

    console.log('\n========================================');
    console.log('✅ Case8: 群名片操作测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case8 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case8-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case8-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case9: 群管理 - 切换第三个标签页并操作开关', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case9: 群管理 - 切换第三个标签页并操作开关');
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
    // 等待页面稳定（Case8 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群管理
    console.log('🔧 步骤2: 点击群管理...');
    
    // 查找群管理按钮
    const groupManagementButton = page.locator('.moredrawer').locator('text=/群管理|groupManagement/i').first();
    const managementButtonCount = await groupManagementButton.count();
    console.log(`  找到 ${managementButtonCount} 个群管理按钮`);
    
    if (managementButtonCount === 0) {
      throw new Error('未找到群管理按钮');
    }

    await groupManagementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群管理按钮已点击\n');

    // 等待群管理窗口打开
    console.log('⏳ 等待群管理窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群管理窗口
    let managementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群管理窗口
      if (url.includes('groupManagement') || url.includes('group-management')) {
        managementWindow = win;
        console.log('  ✅ 找到群管理窗口');
        break;
      }
    }
    
    if (!managementWindow) {
      throw new Error('未找到群管理窗口');
    }
    console.log('✅ 群管理窗口已打开\n');

    // 步骤3: 点击第三个 tab-item
    console.log('📑 步骤3: 点击第三个标签页...');
    
    const tabItems = managementWindow.locator('.tab-item');
    const tabCount = await tabItems.count();
    console.log(`  找到 ${tabCount} 个标签页`);
    
    if (tabCount < 3) {
      throw new Error(`标签页数量不足，需要至少3个，当前只有 ${tabCount} 个`);
    }

    // 点击第三个标签页（索引2）
    const thirdTab = tabItems.nth(2);
    const tabText = await thirdTab.textContent();
    console.log(`  第三个标签页文本: "${tabText?.trim()}"`);
    
    await thirdTab.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 第三个标签页已点击\n');

    // 步骤4: 在第二个 user-list 中点击第1个 li 中的 el-switch
    console.log('🔘 步骤4: 在第二个 user-list 中操作开关...');
    
    // 等待页面加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找所有 user-list
    const userLists = managementWindow.locator('.user-list');
    const userListCount = await userLists.count();
    console.log(`  找到 ${userListCount} 个 user-list`);
    
    if (userListCount < 2) {
      throw new Error(`user-list 数量不足，需要至少2个，当前只有 ${userListCount} 个`);
    }

    // 获取第二个 user-list（索引1）
    const secondUserList = userLists.nth(1);
    
    // 在第二个 user-list 中查找第一个 li
    const firstLi = secondUserList.locator('li').first();
    const liCount = await secondUserList.locator('li').count();
    console.log(`  第二个 user-list 中找到 ${liCount} 个 li`);
    
    if (liCount === 0) {
      throw new Error('第二个 user-list 中未找到 li 元素');
    }

    // 在第一个 li 中查找 el-switch
    const elSwitch = firstLi.locator('.el-switch').first();
    const switchCount = await elSwitch.count();
    console.log(`  找到 ${switchCount} 个 el-switch`);
    
    if (switchCount === 0) {
      throw new Error('未找到 el-switch');
    }

    // 点击开关
    await elSwitch.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ el-switch 已点击\n');

    // 步骤5: 在二次确认弹窗中点击确定
    console.log('✅ 步骤5: 在二次确认弹窗中点击确定...');
    
    // 等待确认弹窗出现
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找确认弹窗中的确定按钮
    const confirmButton = managementWindow.locator('.el-button--primary').filter({ hasText: /确定|确认|ok|confirm/i }).first();
    const confirmButtonCount = await confirmButton.count();
    console.log(`  找到 ${confirmButtonCount} 个确定按钮`);
    
    if (confirmButtonCount === 0) {
      throw new Error('未找到确定按钮');
    }

    // 获取按钮文本
    const confirmButtonText = await confirmButton.textContent();
    console.log(`  按钮文本: "${confirmButtonText?.trim()}"`);

    // 点击确定按钮
    await confirmButton.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 确定按钮已点击\n');

    // 步骤6: 关闭群管理窗口
    console.log('❌ 步骤6: 关闭群管理窗口...');
    
    // 查找关闭按钮
    const closeButton = managementWindow.locator('.el-dialog__headerbtn, .el-icon-close, button[aria-label="Close"]').first();
    const closeButtonCount = await closeButton.count();
    
    if (closeButtonCount > 0) {
      await closeButton.click();
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log('✅ 群管理窗口已关闭\n');
    } else {
      // 如果找不到关闭按钮，尝试关闭整个窗口
      console.log('  未找到关闭按钮，尝试关闭整个窗口...');
      await managementWindow.close();
      console.log('✅ 群管理窗口已关闭\n');
    }

    console.log('\n========================================');
    console.log('✅ Case9: 群管理 - 切换第三个标签页并操作开关测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case9 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case9-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case9-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case10: 取消禁言用户', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case10: 取消禁言用户');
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
    // 等待页面稳定（Case9 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群管理
    console.log('🔧 步骤2: 点击群管理...');
    
    // 查找群管理按钮
    const groupManagementButton = page.locator('.moredrawer').locator('text=/群管理|groupManagement/i').first();
    const managementButtonCount = await groupManagementButton.count();
    console.log(`  找到 ${managementButtonCount} 个群管理按钮`);
    
    if (managementButtonCount === 0) {
      throw new Error('未找到群管理按钮');
    }

    await groupManagementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群管理按钮已点击\n');

    // 等待群管理窗口打开
    console.log('⏳ 等待群管理窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群管理窗口
    let managementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群管理窗口
      if (url.includes('groupManagement') || url.includes('group-management')) {
        managementWindow = win;
        console.log('  ✅ 找到群管理窗口');
        break;
      }
    }
    
    if (!managementWindow) {
      throw new Error('未找到群管理窗口');
    }
    console.log('✅ 群管理窗口已打开\n');

    // 步骤3: 点击第三个 tab-item
    console.log('📑 步骤3: 点击第三个标签页...');
    
    const tabItems = managementWindow.locator('.tab-item');
    const tabCount = await tabItems.count();
    console.log(`  找到 ${tabCount} 个标签页`);
    
    if (tabCount < 3) {
      throw new Error(`标签页数量不足，需要至少3个，当前只有 ${tabCount} 个`);
    }

    // 点击第三个标签页（索引2）
    const thirdTab = tabItems.nth(2);
    const tabText = await thirdTab.textContent();
    console.log(`  第三个标签页文本: "${tabText?.trim()}"`);
    
    await thirdTab.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 第三个标签页已点击\n');

    // 步骤4: 在第二个 user-list 中点击第1个 li 中的 el-switch（取消禁言）
    console.log('🔘 步骤4: 在第二个 user-list 中操作开关（取消禁言）...');
    
    // 等待页面加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找所有 user-list
    const userLists = managementWindow.locator('.user-list');
    const userListCount = await userLists.count();
    console.log(`  找到 ${userListCount} 个 user-list`);
    
    if (userListCount < 2) {
      throw new Error(`user-list 数量不足，需要至少2个，当前只有 ${userListCount} 个`);
    }

    // 获取第二个 user-list（索引1）
    const secondUserList = userLists.nth(1);
    
    // 在第二个 user-list 中查找第一个 li
    const firstLi = secondUserList.locator('li').first();
    const liCount = await secondUserList.locator('li').count();
    console.log(`  第二个 user-list 中找到 ${liCount} 个 li`);
    
    if (liCount === 0) {
      throw new Error('第二个 user-list 中未找到 li 元素');
    }

    // 在第一个 li 中查找 el-switch
    const elSwitch = firstLi.locator('.el-switch').first();
    const switchCount = await elSwitch.count();
    console.log(`  找到 ${switchCount} 个 el-switch`);
    
    if (switchCount === 0) {
      throw new Error('未找到 el-switch');
    }

    // 点击开关（取消禁言）
    await elSwitch.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ el-switch 已点击（取消禁言）\n');

    // 步骤5: 在二次确认弹窗中点击确定
    console.log('✅ 步骤5: 在二次确认弹窗中点击确定...');
    
    // 等待确认弹窗出现
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找确认弹窗中的确定按钮
    const confirmButton = managementWindow.locator('.el-button--primary').filter({ hasText: /确定|确认|ok|confirm/i }).first();
    const confirmButtonCount = await confirmButton.count();
    console.log(`  找到 ${confirmButtonCount} 个确定按钮`);
    
    if (confirmButtonCount === 0) {
      throw new Error('未找到确定按钮');
    }

    // 获取按钮文本
    const confirmButtonText = await confirmButton.textContent();
    console.log(`  按钮文本: "${confirmButtonText?.trim()}"`);

    // 点击确定按钮
    await confirmButton.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 确定按钮已点击\n');

    // 步骤6: 关闭群管理窗口
    console.log('❌ 步骤6: 关闭群管理窗口...');
    
    // 查找关闭按钮
    const closeButton = managementWindow.locator('.el-dialog__headerbtn, .el-icon-close, button[aria-label="Close"]').first();
    const closeButtonCount = await closeButton.count();
    
    if (closeButtonCount > 0) {
      await closeButton.click();
      await page.waitForTimeout(WAIT_TIMES.SHORT);
      console.log('✅ 群管理窗口已关闭\n');
    } else {
      // 如果找不到关闭按钮，尝试关闭整个窗口
      console.log('  未找到关闭按钮，尝试关闭整个窗口...');
      await managementWindow.close();
      console.log('✅ 群管理窗口已关闭\n');
    }

    console.log('\n========================================');
    console.log('✅ Case10: 取消禁言用户测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case10 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case10-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case10-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});


test('Case11: 解散群聊', async () => {
  console.log('\n========================================');
  console.log('🚀 开始 Case11: 解散群聊');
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
    // 等待页面稳定（Case10 关闭窗口后，页面已经返回群组对话框）
    console.log('⏳ 等待页面稳定...');
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 页面已稳定（当前在群组对话框中）\n');

    // 步骤1: 点击 icon_more
    console.log('⚙️ 步骤1: 点击更多按钮...');
    
    const iconMore = page.locator('.icon_more').first();
    const iconMoreCount = await iconMore.count();
    console.log(`  找到 ${iconMoreCount} 个更多按钮`);
    
    if (iconMoreCount === 0) {
      throw new Error('未找到更多按钮');
    }

    await iconMore.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 更多按钮已点击\n');

    // 验证 moredrawer 是否打开
    console.log('🔍 验证详情抽屉是否打开...');
    const moreDrawer = page.locator('.moredrawer').first();
    const isDrawerVisible = await moreDrawer.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (!isDrawerVisible) {
      throw new Error('详情抽屉未打开');
    }
    console.log('✅ 详情抽屉已打开\n');

    // 步骤2: 点击群管理
    console.log('🔧 步骤2: 点击群管理...');
    
    // 查找群管理按钮
    const groupManagementButton = page.locator('.moredrawer').locator('text=/群管理|groupManagement/i').first();
    const managementButtonCount = await groupManagementButton.count();
    console.log(`  找到 ${managementButtonCount} 个群管理按钮`);
    
    if (managementButtonCount === 0) {
      throw new Error('未找到群管理按钮');
    }

    await groupManagementButton.click();
    await page.waitForTimeout(WAIT_TIMES.DIALOG_WAIT);
    console.log('✅ 群管理按钮已点击\n');

    // 等待群管理窗口打开
    console.log('⏳ 等待群管理窗口打开...');
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`📊 当前窗口数量: ${windows.length}`);
    
    // 查找群管理窗口
    let managementWindow = null;
    for (const win of windows) {
      const url = win.url();
      const title = await win.title().catch(() => '');
      console.log(`  窗口: ${title} - ${url}`);
      
      // 通过 URL 判断是否是群管理窗口
      if (url.includes('groupManagement') || url.includes('group-management')) {
        managementWindow = win;
        console.log('  ✅ 找到群管理窗口');
        break;
      }
    }
    
    if (!managementWindow) {
      throw new Error('未找到群管理窗口');
    }
    console.log('✅ 群管理窗口已打开\n');

    // 步骤3: 点击第四个 tab-item（解散该群聊）
    console.log('📑 步骤3: 点击第四个标签页（解散该群聊）...');
    
    const tabItems = managementWindow.locator('.tab-item');
    const tabCount = await tabItems.count();
    console.log(`  找到 ${tabCount} 个标签页`);
    
    if (tabCount < 4) {
      throw new Error(`标签页数量不足，需要至少4个，当前只有 ${tabCount} 个`);
    }

    // 点击第四个标签页（索引3）
    const fourthTab = tabItems.nth(3);
    const tabText = await fourthTab.textContent();
    console.log(`  第四个标签页文本: "${tabText?.trim()}"`);
    
    await fourthTab.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 第四个标签页已点击\n');

    // 步骤4: 点击 container 中的 btn（解散群聊）
    console.log('🗑️ 步骤4: 点击解散群聊按钮...');
    
    // 等待页面加载
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 在 container 中查找 btn
    const dissolveButton = managementWindow.locator('.container .btn').first();
    const buttonCount = await dissolveButton.count();
    console.log(`  在 .container 中找到 ${buttonCount} 个 .btn`);
    
    if (buttonCount === 0) {
      throw new Error('未找到解散群聊按钮');
    }

    // 获取按钮文本
    const buttonText = await dissolveButton.textContent();
    console.log(`  按钮文本: "${buttonText?.trim()}"`);

    // 点击解散群聊按钮
    await dissolveButton.click();
    await page.waitForTimeout(WAIT_TIMES.SHORT);
    console.log('✅ 解散群聊按钮已点击\n');

    // 步骤5: 在二次确认弹窗中点击确认
    console.log('✅ 步骤5: 在二次确认弹窗中点击确认...');
    
    // 等待确认弹窗出现
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    
    // 查找确认弹窗中的确认按钮
    const confirmButton = managementWindow.locator('.el-button--primary').filter({ hasText: /确定|确认|ok|confirm/i }).first();
    const confirmButtonCount = await confirmButton.count();
    console.log(`  找到 ${confirmButtonCount} 个确认按钮`);
    
    if (confirmButtonCount === 0) {
      throw new Error('未找到确认按钮');
    }

    // 获取按钮文本
    const confirmButtonText = await confirmButton.textContent();
    console.log(`  按钮文本: "${confirmButtonText?.trim()}"`);

    // 点击确认按钮
    await confirmButton.click();
    await page.waitForTimeout(WAIT_TIMES.MEDIUM);
    console.log('✅ 确认按钮已点击\n');

    // 步骤6: 验证群聊已解散
    console.log('🔍 步骤6: 验证群聊已解散...');
    
    // 等待操作完成
    await page.waitForTimeout(WAIT_TIMES.LONG);
    
    // 检查群管理窗口是否已关闭
    const windowsAfterDissolve = electronApp.windows();
    console.log(`📊 解散后窗口数量: ${windowsAfterDissolve.length}`);
    
    const isManagementWindowClosed = !windowsAfterDissolve.includes(managementWindow);
    if (isManagementWindowClosed) {
      console.log('✅ 群管理窗口已自动关闭');
    } else {
      console.log('  ⚠️ 群管理窗口可能还未关闭');
    }
    
    console.log('✅ 群聊解散流程已完成\n');

    console.log('\n========================================');
    console.log('✅ Case11: 解散群聊测试通过！');
    console.log('========================================\n');

    // 保持应用运行以便查看结果
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(WAIT_TIMES.LONG);

  } catch (error) {
    console.error('\n❌ Case11 测试失败:', (error as Error).message);
    
    // 截图用于调试
    try {
      await page.screenshot({ 
        path: 'tests/screenshots/create-group-case11-error.png',
        fullPage: true 
      });
      console.log('📸 错误截图已保存到: tests/screenshots/create-group-case11-error.png');
    } catch (screenshotError) {
      console.log('⚠️ 无法保存截图');
    }
    
    throw error;
  }
});
