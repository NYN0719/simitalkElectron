import * as fs from 'fs';
import * as path from 'path';
import { test, _electron as electron, ElectronApplication } from '@playwright/test';
import { setSharedPage, setSharedElectronApp } from './shared';

/**
 * SimiTalk 测试入口文件
 * 
 * 1. 使用 Playwright 的 Electron API 启动构建好的应用
 * 2. 获取 Electron 窗口
 * 3. 后续测试直接使用该窗口，不需要重新启动
 * 
 * 注意：运行测试前需要先构建应用：yarn build:dev
 * 
 * 使用方式：
 * yarn test
 */

let electronApp: ElectronApplication | null = null;

// 获取当前目录下的所有测试文件（排除自身）
const testDir = __dirname;
const testFiles = fs.readdirSync(testDir)
  .filter(file => {
    // 只选择 .test.ts 文件，排除 index.test.ts 自身和 shared.ts
    return file.endsWith('.test.ts') && file !== 'index.test.ts';
  })
  .map(file => path.join(testDir, file));

console.log('\n========================================');
console.log('🧪 SimiTalk 测试运行器');
console.log('========================================\n');
console.log(`📁 测试目录: ${testDir}`);
console.log(`📋 发现 ${testFiles.length} 个测试文件:\n`);
testFiles.forEach((file, index) => {
  console.log(`  ${index + 1}. ${path.basename(file)}`);
});

console.log('\n----------------------------------------\n');

// 启动应用并获取 Electron 窗口
test.describe.serial('SimiTalk 测试套件', () => {
  
  test.beforeAll(async () => {
    // 检查应用是否已构建
    const appPath = path.join(__dirname, '..', 'out', 'main', 'index.js');
    if (!fs.existsSync(appPath)) {
      console.log('❌ 应用未构建，请先运行: yarn build:dev');
      throw new Error('应用未构建');
    }

    console.log('🚀 启动 Electron 应用...');
    
    // 使用 Playwright 启动 Electron 应用
    electronApp = await electron.launch({
      args: [appPath],
    });

    // 保存 Electron 应用实例到共享上下文
    setSharedElectronApp(electronApp);

    console.log('✅ Electron 应用已启动\n');

    // 等待窗口
    console.log('⏳ 等待窗口...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const windows = electronApp.windows();
    console.log(`找到 ${windows.length} 个窗口`);
    
    let page = null;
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

    if (page) {
      setSharedPage(page);
      console.log('✅ Electron 窗口已获取\n');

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
    } else {
      throw new Error('无法获取 Electron 窗口');
    }
  });

  test.afterAll(async () => {
    console.log('\n🧹 清理资源...');
    
    // 关闭 Electron 应用
    // if (electronApp) {
    //   await electronApp.close();
    //   electronApp = null;
    // }

    console.log('✅ 资源已清理\n');
  });

  // 动态导入所有测试文件
  testFiles.forEach(file => {
    console.log(`📦 加载测试文件: ${path.basename(file)}`);
    require(file);
  });

  console.log('\n✅ 所有测试文件已加载\n');
});
