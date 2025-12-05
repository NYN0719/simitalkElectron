import { Browser, Page } from 'playwright';

/**
 * 测试共享状态模块
 * 
 * 用于在多个测试文件之间共享浏览器实例和页面
 */

export interface TestContext {
  browser: Browser | null;
  page: Page | null;
  appUrl: string;
}

// 全局测试上下文
export const testContext: TestContext = {
  browser: null,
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
 * 设置共享浏览器
 */
export function setSharedBrowser(browser: Browser) {
  testContext.browser = browser;
}

/**
 * 获取共享浏览器
 */
export function getSharedBrowser(): Browser | null {
  return testContext.browser;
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
