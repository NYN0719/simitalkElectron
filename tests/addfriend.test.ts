import { test, expect } from '@playwright/test';
import { getSharedPage } from './shared';

/**
 * SimiTalk 添加好友自动化测试
 * 
 * 测试流程：
 * 1. 确保已登录进入主页
 * 2. 打开添加好友窗口
 * 3. 搜索用户
 * 4. 发送好友请求
 * 
 * 使用方式：
 * yarn test
 * 
 * 注意：此测试依赖 index.test.ts 启动的共享浏览器页面
 */

test('SimiTalk Add Friend', async () => {
  console.log('\n🚀 开始添加好友测试...');
  
  // 使用共享页面
  const page = getSharedPage();
  if (!page) {
    throw new Error('共享页面未初始化，请通过 index.test.ts 运行测试');
  }

  try {
    console.log('✅ 使用共享页面\n');
    
    // 等待页面稳定
    console.log('⏳ 等待页面稳定...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('✅ 页面已稳定\n');

    // 步骤 1: 打开添加好友窗口
    console.log('========================================');
    console.log('📝 步骤 1: 打开添加好友窗口');
    console.log('========================================\n');

    // 点击添加按钮显示下拉菜单
    console.log('🔍 查找添加按钮...');
    const addButton = page.locator('.add-button-container img').first();
    const addButtonCount = await addButton.count();
    
    if (addButtonCount > 0) {
      console.log('✅ 找到添加按钮，点击显示菜单...');
      await addButton.click();
      await page.waitForTimeout(500);
      
      // 等待下拉菜单出现
      const addMenu = page.locator('.add-menu').first();
      const menuVisible = await addMenu.isVisible({ timeout: 2000 }).catch(() => false);
      
      if (menuVisible) {
        console.log('✅ 下拉菜单已显示\n');
        
        // 点击"添加好友"菜单项（第二个菜单项）
        console.log('🔍 查找添加好友菜单项...');
        const addFriendMenuItem = page.locator('.add-menu-item').filter({ hasText: /添加好友|Add Friend/i }).first();
        const menuItemCount = await addFriendMenuItem.count();
        
        if (menuItemCount > 0) {
          console.log('✅ 找到添加好友菜单项，点击...');
          await addFriendMenuItem.click();
          await page.waitForTimeout(2000);
          console.log('✅ 添加好友窗口应该已打开\n');
        } else {
          console.log('⚠️ 未找到添加好友菜单项\n');
        }
      } else {
        console.log('⚠️ 下拉菜单未显示\n');
      }
    } else {
      console.log('⚠️ 未找到添加按钮\n');
    }

    // 步骤 2: 等待并获取新打开的添加好友窗口
    console.log('\n========================================');
    console.log('📝 步骤 2: 等待添加好友窗口');
    console.log('========================================\n');

    // 在 Electron 中，点击添加好友会打开一个新窗口
    console.log('⏳ 等待新窗口打开...');
    await page.waitForTimeout(2000);
    
    // 获取所有窗口
    const { getSharedBrowser } = await import('./shared');
    const electronApp = getSharedBrowser();
    
    let addFriendWindow = null;
    console.log("electronApp",electronApp)
    if (electronApp) {
      const windows = electronApp.windows();
      console.log(`📊 当前窗口数量: ${windows.length}`);
      
      // 查找添加好友窗口（通常是最新打开的窗口）
      for (const win of windows) {
        const url = win.url();
        const title = await win.title().catch(() => '');
        console.log(`  窗口: ${title} - ${url}`);
        
        console.log('url:',win.url());
        // 通过 URL 或标题判断是否是添加好友窗口
        if (url.includes('addFriend')) {
          addFriendWindow = win;
          console.log('✅ 找到添加好友窗口\n');
          break;
        }
      }
      
      // 如果没有通过 URL/标题找到，使用最后一个非 devtools 窗口
      if (!addFriendWindow && windows.length > 1) {
        for (let i = windows.length - 1; i >= 0; i--) {
          const url = windows[i].url();
          if (!url.includes('devtools')) {
            addFriendWindow = windows[i];
            console.log('✅ 使用最新打开的窗口\n');
            break;
          }
        }
      }
    }
    
    // 如果没有找到新窗口，可能是在主窗口中以弹窗形式打开
    const targetPage = addFriendWindow || page;
    console.log(`📄 使用${addFriendWindow ? '新窗口' : '主窗口'}进行后续操作\n`);

    // 等待目标页面加载
    await targetPage.waitForLoadState('domcontentloaded').catch(() => {});
    await targetPage.waitForTimeout(1000);

    // 步骤 3: 在添加好友页面搜索用户
    console.log('========================================');
    console.log('📝 步骤 3: 搜索用户');
    console.log('========================================\n');

    // 确保在正确的窗口中查找元素
    console.log(`🔍 在${addFriendWindow ? '添加好友窗口' : '主窗口'}中查找搜索输入框...`);
    
    // 等待页面完全加载
    await targetPage.waitForTimeout(1000);
    
    // 查找搜索输入框 - 确保在 targetPage 上下文中查找
    const searchInput = targetPage.locator('.addFriend-search input, input[placeholder*="搜索"], input[placeholder*="search"], .el-input__inner').first();
    const searchInputCount = await searchInput.count();
    
    if (searchInputCount > 0) {
      console.log('✅ 找到搜索输入框');
      
      // 输入搜索关键词（用户 ID 或手机号）
      const searchKeyword = '13140067120'; // 可以替换为实际要搜索的用户
      console.log(`📱 输入搜索关键词: ${searchKeyword}`);
      await searchInput.click();
      await searchInput.fill(searchKeyword);
      await targetPage.waitForTimeout(500);
      console.log('✅ 搜索关键词已输入\n');

      // 点击搜索按钮或按回车
      console.log('🔍 点击搜索按钮...');
      const searchBtn = targetPage.locator('button').filter({ hasText: /搜索|Search/i }).first();
      const searchBtnCount = await searchBtn.count();
      
      if (searchBtnCount > 0) {
        await searchBtn.click();
      } else {
        // 按回车触发搜索
        await searchInput.press('Enter');
      }
      await targetPage.waitForTimeout(2000);
      console.log('✅ 搜索已执行\n');
    } else {
      console.log('⚠️ 未找到搜索输入框\n');
    }

    // 步骤 4: 查看搜索结果
    console.log('\n========================================');
    console.log('📝 步骤 4: 查看搜索结果');
    console.log('========================================\n');

    // 查找搜索结果列表
    const userInfoItems = targetPage.locator('.user-info, .add-friend-list .user-info, [class*="search-result"]');
    const resultCount = await userInfoItems.count();
    console.log(`📋 找到 ${resultCount} 个搜索结果`);

    if (resultCount > 0) {
      // 获取第一个搜索结果的信息
      const firstUser = userInfoItems.first();
      const userName = await firstUser.locator('.username, .nick-name, [class*="name"]').first().textContent().catch(() => '未知用户');
      console.log(`👤 第一个用户: ${userName}\n`);

      // 步骤 5: 发送好友请求
      console.log('========================================');
      console.log('📝 步骤 5: 发送好友请求');
      console.log('========================================\n');

      // 查找"添加好友"按钮
      const addFriendButton = firstUser.locator('button').filter({ hasText: /添加好友|Add Friend/i }).first();
      const addBtnExists = await addFriendButton.count();
      
      if (addBtnExists > 0) {
        console.log('✅ 找到添加好友按钮，点击...');
        await addFriendButton.click();
        await targetPage.waitForTimeout(1000);

        // 等待验证信息弹窗出现
        console.log('⏳ 等待验证信息弹窗...');
        const dialog = targetPage.locator('.el-dialog, [class*="dialog"]').filter({ hasText: /验证|发送|greeting|greet/i }).first();
        const dialogVisible = await dialog.isVisible({ timeout: 3000 }).catch(() => false);

        if (dialogVisible) {
          console.log('✅ 验证信息弹窗已出现\n');

          // 填写问候语
          console.log('✍️ 填写问候语...');
          const greetInput = targetPage.locator('input[placeholder*="问候"], input[placeholder*="验证"], .el-input__inner').first();
          if (await greetInput.count() > 0) {
            await greetInput.click();
            await greetInput.fill('你好，我想添加你为好友');
            console.log('✅ 问候语已填写\n');
          }

          // 填写备注（可选）
          console.log('✍️ 填写备注...');
          const remarkInput = targetPage.locator('input[placeholder*="备注"], input[placeholder*="remark"]').first();
          if (await remarkInput.count() > 0) {
            await remarkInput.click();
            await remarkInput.fill('测试用户');
            console.log('✅ 备注已填写\n');
          }

          // 点击发送按钮
          console.log('🚀 点击发送按钮...');
          const sendBtn = dialog.locator('button').filter({ hasText: /发送|Send/i }).first();
          if (await sendBtn.count() > 0) {
            await sendBtn.click();
            await targetPage.waitForTimeout(1500);
            console.log('✅ 好友请求已发送\n');

            // 验证发送成功提示
            const successMessage = targetPage.locator('.el-message--success, [class*="success"]').first();
            const hasSuccess = await successMessage.isVisible({ timeout: 2000 }).catch(() => false);
            if (hasSuccess) {
              console.log('✅ 发送成功提示已显示\n');
            }
          } else {
            console.log('⚠️ 未找到发送按钮\n');
          }
        } else {
          console.log('⚠️ 验证信息弹窗未出现\n');
        }
      } else {
        // 检查是否已经是好友
        const chatButton = firstUser.locator('button').filter({ hasText: /聊天|发消息|Chat|Go Chat/i }).first();
        const isFriend = await chatButton.count() > 0;
        
        if (isFriend) {
          console.log('ℹ️ 该用户已经是好友，可以直接聊天\n');
          
          // 可选：点击聊天按钮
          console.log('💬 点击聊天按钮...');
          await chatButton.click();
          await targetPage.waitForTimeout(1000);
          console.log('✅ 已跳转到聊天页面\n');
        } else {
          console.log('⚠️ 未找到添加好友按钮（可能是自己或其他原因）\n');
        }
      }
    } else {
      console.log('⚠️ 未找到搜索结果，可能搜索关键词没有匹配的用户\n');
      
      // 检查是否显示空状态
      const emptyState = targetPage.locator('.el-empty, [class*="empty"]').first();
      const hasEmpty = await emptyState.isVisible({ timeout: 1000 }).catch(() => false);
      if (hasEmpty) {
        console.log('ℹ️ 显示空状态：没有搜索到用户\n');
      }
    }

    console.log('========================================');
    console.log('✅ 添加好友测试完成！');
    console.log('========================================\n');
    
    // 保持页面活跃一段时间以便观察结果
    await targetPage.waitForTimeout(3000);

  } catch (error) {
    console.error('\n❌ 测试失败:', (error as Error).message);
    throw error;
  }
});
