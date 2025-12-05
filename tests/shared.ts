import { Page, ElectronApplication } from '@playwright/test';

/**
 * 测试共享状态模块
 * 
 * 用于在多个测试文件之间共享 Electron 应用实例和页面
 */

export interface TestContext {
  electronApp: ElectronApplication | null;
  page: Page | null;
  appUrl: string;
}

// 全局测试上下文
export const testContext: TestContext = {
  electronApp: null,
  page: null,
  appUrl: '',
};

/**
 * 设置共享页面
 */
export function setSharedPage(page: Page) {
  testContext.page = page;
}

/**
 * 获取共享页面
 */
export function getSharedPage(): Page | null {
  return testContext.page;
}

/**
 * 设置共享 Electron 应用
 */
export function setSharedElectronApp(electronApp: ElectronApplication) {
  testContext.electronApp = electronApp;
}

/**
 * 获取共享 Electron 应用（支持访问所有窗口）
 */
export function getSharedElectronApp(): ElectronApplication | null {
  return testContext.electronApp;
}

/**
 * 获取共享浏览器（为了向后兼容，返回 ElectronApplication）
 * @deprecated 请使用 getSharedElectronApp
 */
export function getSharedBrowser(): ElectronApplication | null {
  return testContext.electronApp;
}

/**
 * 设置共享浏览器（为了向后兼容，接受 ElectronApplication）
 * @deprecated 请使用 setSharedElectronApp
 */
export function setSharedBrowser(electronApp: ElectronApplication) {
  testContext.electronApp = electronApp;
}

/**
 * 设置应用 URL
 */
export function setAppUrl(url: string) {
  testContext.appUrl = url;
}

/**
 * 获取应用 URL
 */
export function getAppUrl(): string {
  return testContext.appUrl;
}
