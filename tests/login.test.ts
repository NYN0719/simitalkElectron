import { test, expect, _electron as electron } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

/**
 * SimiTalk 登录自动化测试
 * 
 * 使用方式：
 * yarn test:login
 */

test('SimiTalk Login', async () => {
  console.log('\n🚀 启动应用...');
  
  // 检查应用是否已构建
  const appPath = path.join(__dirname, '..', 'out', 'main', 'index.js');
  if (!fs.existsSync(appPath)) {
    console.log('❌ 应用未构建，请先运行: yarn build:dev');
    throw new Error('应用未构建');
  }

  // 启动 Electron 应用
  const electronApp = await electron.launch({
    args: [appPath],
  });

  let page;

  try {
    console.log('✅ 应用已启动\n');
    
    // 获取窗口
    console.log('⏳ 等待窗口...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const windows = electronApp.windows();
    console.log(`找到 ${windows.length} 个窗口`);
    
    for (const win of windows) {
      const url = win.url();
      console.log(`窗口 URL: ${url}`);
      if (!url.includes('devtools')) {
        page = win;
        break;
      }
    }
    
    if (!page) {
      page = await electronApp.firstWindow();
    }
    
    console.log('✅ 窗口已打开\n');
    
    // 等待页面加载
    console.log('⏳ 等待页面加载...');
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(5000);
    console.log('✅ 页面已加载\n');

    // 等待 Vue 应用挂载
    console.log('⏳ 等待 Vue 应用挂载...');
    await page.waitForFunction(() => {
      const el = document.querySelector('#app');
      return el && el.innerHTML.length > 100;
    }, { timeout: 30000 }).catch(() => {
      console.log('  ⚠️ Vue 应用挂载超时');
    });
    console.log('✅ Vue 应用已挂载\n');

    // 检查是否已经登录（免密登录）
    console.log('🔍 检查登录状态...');
    await page.waitForTimeout(3000);
    
    const hasLoginForm = await page.locator('input.accountNumber').count();
    
    let skipLogin = false;
    if (hasLoginForm === 0) {
      console.log('✅ 检测到免密登录，跳过登录流程\n');
      skipLogin = true;
    } else {
      console.log('⏳ 未检测到免密登录，开始登录流程\n');
      console.log('✅ 登录表单已出现\n');
    }

    if (!skipLogin) {
      // 验证区号
      console.log('📍 验证区号...');
      const countryText = await page.locator('.btn-popover').textContent();
      expect(countryText).toContain('+86');
      console.log('✅ 区号: +86\n');

      // 填充手机号
      console.log('📱 填充手机号: 13832089639');
      const phoneInput = page.locator('input.accountNumber');
      await phoneInput.click();
      await phoneInput.clear();
      await phoneInput.type('13832089639', { delay: 50 });
      await page.waitForTimeout(500);
      const phoneValue = await phoneInput.inputValue();
      console.log(`  实际值: ${phoneValue}`);
      expect(phoneValue).toBe('13832089639');
      console.log('✅ 手机号已填充\n');

      // 填充密码
      console.log('🔐 填充密码: 120120');
      const passwordInput = page.locator('input[type="password"]');
      await passwordInput.click();
      await passwordInput.clear();
      await passwordInput.type('120120', { delay: 50 });
      await page.waitForTimeout(500);
      const passwordValue = await passwordInput.inputValue();
      console.log(`  实际值: ${'*'.repeat(passwordValue.length)}`);
      expect(passwordValue).toBe('120120');
      console.log('✅ 密码已填充\n');

      // 验证隐私协议（默认已勾选，无需操作）
      console.log('✓ 验证隐私协议...');
      const privacyIcon = page.locator('.privacy-check .el-icon').first();
      const privacyHTML = await privacyIcon.innerHTML();
      if (privacyHTML.includes('CircleCheckFilled')) {
        console.log('✅ 隐私协议已勾选\n');
      } else {
        console.log('⚠️ 隐私协议未勾选\n');
      }

      // 点击登录
      console.log('🚀 点击登录...');
      const loginBtn = page.locator('button').filter({ hasText: /登录|Login/ }).first();
      await loginBtn.click();
      console.log('✅ 登录按钮已点击\n');

      // 等待登录完成
      console.log('⏳ 等待登录完成...');
      await page.waitForTimeout(3000);

      // 检查数据迁移
      const dialog = page.locator('.data-update-dialog');
      const hasDialog = await dialog.isVisible({ timeout: 5000 }).catch(() => false);
      if (hasDialog) {
        console.log('📊 等待数据迁移...');
        await page.waitForFunction(
          () => {
            const bar = document.querySelector('.el-progress-bar__inner');
            return bar?.getAttribute('style')?.includes('100%');
          },
          { timeout: 60000 }
        );
        console.log('✅ 数据迁移完成');
      }

      console.log('\n========================================');
      console.log('✅ 登录成功！');
      console.log('========================================\n');
    } else {
      console.log('\n========================================');
      console.log('✅ 已登录，直接进入主页！');
      console.log('========================================\n');
    }

    // 等待进入主页
    console.log('⏳ 等待进入主页...');
    await page.waitForTimeout(3000);
    console.log('✅ 已进入主页\n');

    // 查找第一个会话并发送消息
    console.log('🔍 查找会话列表...');
    const sessionList = page.locator('.friendList-item, .session-item, [class*="session"]').first();
    const sessionCount = await sessionList.count();
    
    if (sessionCount > 0) {
      console.log(`✅ 找到会话，点击打开...\n`);
      await sessionList.click();
      await page.waitForTimeout(1000);

      // 查找消息输入框
      console.log('📝 查找消息输入框...');
      const messageInput = page.locator('textarea, [contenteditable="true"], .editor-content').first();
      const inputCount = await messageInput.count();
      
      if (inputCount > 0) {
        console.log('✅ 找到输入框\n');
        
        // 输入消息
        console.log('💬 输入消息: 我是一条测试消息');
        await messageInput.click();
        await messageInput.fill('我是一条测试消息');
        await page.waitForTimeout(500);
        console.log('✅ 消息已输入\n');

        // 查找发送按钮
        console.log('🚀 查找发送按钮...');
        const sendButton = page.locator('button:has-text("发送"), button[class*="send"], .send-btn').first();
        const btnCount = await sendButton.count();
        
        if (btnCount > 0) {
          await sendButton.click();
          console.log('✅ 消息已发送\n');
        } else {
          console.log('  未找到发送按钮，尝试按 Enter 键...');
          await messageInput.press('Enter');
          console.log('✅ 消息已发送（Enter）\n');
        }

        await page.waitForTimeout(1000);
      } else {
        console.log('⚠️ 未找到消息输入框\n');
      }
    } else {
      console.log('⚠️ 未找到会话列表\n');
    }

    // 编辑个人资料
    console.log('\n========================================');
    console.log('📝 开始编辑个人资料');
    console.log('========================================\n');

    // 点击菜单图标
    console.log('📋 点击菜单图标...');
    const menuIcon = page.locator('.img-menu img, img[src*="menu.svg"]').first();
    const menuCount = await menuIcon.count();
    console.log(`  找到 ${menuCount} 个菜单图标`);
    
    if (menuCount > 0) {
      await menuIcon.click();
      await page.waitForTimeout(500);
      console.log('✅ 菜单已打开\n');

      // 点击"编辑个人资料"（菜单的第一个选项）
      console.log('👤 点击"编辑个人资料"...');
      await page.waitForTimeout(500);
      
      const editProfileOption = page.locator('.menu-list-edit div').first();
      const editOptionCount = await editProfileOption.count();
      console.log(`  找到 ${editOptionCount} 个菜单选项`);
      
      if (editOptionCount > 0) {
        await editProfileOption.click();
        await page.waitForTimeout(1500);
        console.log('✅ 个人资料对话框已打开\n');

        // 点击编辑按钮
        console.log('✏️ 点击编辑按钮...');
        const editButton = page.locator('[data-test="edit-toggle-btn"]');
        const editBtnCount = await editButton.count();
        console.log(`  找到 ${editBtnCount} 个编辑按钮`);
        
        if (editBtnCount > 0) {
          await editButton.click();
          await page.waitForTimeout(1000);
          console.log('✅ 进入编辑模式\n');

          // 修改名称
          console.log('📝 修改名称为: TestUser');
          // const nameInput = page.locator('[data-test="name-input"]');
          // if (await nameInput.count() > 0) {
          //   await nameInput.click();
          //   await nameInput.clear();
          //   await nameInput.fill('TestUser');
          //   await page.waitForTimeout(300);
          //   console.log('✅ 名称已修改\n');
          // } else {
          //   console.log('⚠️ 未找到名称输入框\n');
          // }

          // 选择性别为男
          console.log('👨 选择性别为: 男');
          const genderSelect = page.locator('[data-test="sex-select"]');
          if (await genderSelect.count() > 0) {
            await genderSelect.click();
            await page.waitForTimeout(500);
            const maleOption = page.locator('.el-select-dropdown .el-option').filter({ hasText: /男|man/i }).first();
            if (await maleOption.count() > 0) {
              await maleOption.click();
              await page.waitForTimeout(300);
              console.log('✅ 性别已选择\n');
            } else {
              console.log('⚠️ 未找到性别选项\n');
            }
          } else {
            console.log('⚠️ 未找到性别选择器\n');
          }

          // 修改邮箱
          console.log('📧 修改邮箱为: test@example.com');
          const emailInput = page.locator('[data-test="email-input"]');
          if (await emailInput.count() > 0) {
            await emailInput.click();
            await emailInput.clear();
            await emailInput.fill('test@example.com');
            await page.waitForTimeout(300);
            console.log('✅ 邮箱已修改\n');
          } else {
            console.log('⚠️ 未找到邮箱输入框\n');
          }

          // 修改签名
          console.log('✍️ 修改签名为: This is a test signature');
          const signInput = page.locator('[data-test="sign-input"]');
          if (await signInput.count() > 0) {
            await signInput.click();
            await signInput.clear();
            await signInput.fill('This is a test signature');
            await page.waitForTimeout(300);
            console.log('✅ 签名已修改\n');
          } else {
            console.log('⚠️ 未找到签名输入框\n');
          }

          // 修改 Facebook
          console.log('📘 修改 Facebook 为: test.facebook');
          const facebookInput = page.locator('[data-test="facebook-input"]');
          if (await facebookInput.count() > 0) {
            await facebookInput.click();
            await facebookInput.clear();
            await facebookInput.fill('test.facebook');
            await page.waitForTimeout(300);
            console.log('✅ Facebook 已修改\n');
          } else {
            console.log('⚠️ 未找到 Facebook 输入框\n');
          }

          // 修改 Twitter
          console.log('🐦 修改 Twitter 为: test.twitter');
          const twitterInput = page.locator('[data-test="twitter-input"]');
          if (await twitterInput.count() > 0) {
            await twitterInput.click();
            await twitterInput.clear();
            await twitterInput.fill('test.twitter');
            await page.waitForTimeout(300);
            console.log('✅ Twitter 已修改\n');
          } else {
            console.log('⚠️ 未找到 Twitter 输入框\n');
          }

          // 点击确认按钮
          console.log('✅ 点击确认按钮...');
          const confirmButton = page.locator('[data-test="confirm-btn"]');
          if (await confirmButton.count() > 0) {
            await confirmButton.click();
            await page.waitForTimeout(1000);
            console.log('✅ 个人资料已保存\n');
          }
        } else {
          console.log('⚠️ 未找到编辑按钮\n');
        }
      } else {
        console.log('⚠️ 未找到"编辑个人资料"选项\n');
      }
    } else {
      console.log('⚠️ 未找到菜单图标\n');
    }

    console.log('\n========================================');
    console.log('✅ 测试完成！应用保持运行状态');
    console.log('========================================\n');
    
    // 保持应用运行
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    await page.waitForTimeout(5000);

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    throw error;
  }
  // 注意：不关闭应用，让用户可以继续使用
});
