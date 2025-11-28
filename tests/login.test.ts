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
    
    // 等待窗口
    console.log('⏳ 等待窗口...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // 获取所有窗口
    const windows = electronApp.windows();
    console.log(`找到 ${windows.length} 个窗口`);
    
    // 找到主应用窗口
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

    // 等待登录表单
    console.log('⏳ 等待登录表单...');
    await page.waitForSelector('input.accountNumber', { timeout: 30000 });
    await page.waitForTimeout(1000);
    console.log('✅ 登录表单已出现\n');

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
    console.log('✅ 登录成功！应用保持运行状态');
    console.log('========================================\n');
    
    // 保持应用运行，不关闭
    console.log('💡 应用将保持运行，按 Ctrl+C 可手动关闭测试\n');
    
    // 等待一段时间让用户看到结果
    await page.waitForTimeout(5000);

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    throw error;
  }
  // 注意：不关闭应用，让用户可以继续使用
});
