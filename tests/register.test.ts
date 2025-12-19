
import { test, expect } from '@playwright/test';
import { getSharedPage, getSharedElectronApp } from './shared';

function randomPhone() {
	const prefix = '1';
	let num = prefix;
	for (let i = 0; i < 10; i++) num += Math.floor(Math.random() * 10).toString();
	return num;
}

test('Register and Login Flow', async () => {
	console.log('\n🚀 开始注册并登录测试...');
	const page = getSharedPage();
	if (!page) throw new Error('共享页面未初始化，请通过 index.test.ts 运行测试');

	const phone = randomPhone();
	const password = '120120';

	try {
		// 等待页面就绪
		await page.waitForLoadState('domcontentloaded').catch(() => {});
		await page.waitForTimeout(2000);

		// 点击注册入口：优先匹配页面上显示的注册链接/文本（例如 span -> registNewAccount）
		let registerBtn = page.locator('button:has-text("注册新账号"), a:has-text("注册新账号"), span:has-text("注册新账号")').first();
		if (await registerBtn.count() === 0) {
			registerBtn = page.locator('button:has-text("注册"), a:has-text("注册"), span:has-text("注册")').first();
		}
		if (await registerBtn.count() > 0) {
			await registerBtn.click();
			await page.waitForTimeout(500);
		}

		// 填写区号（默认 +86，可跳过）
		const countryBtn = page.locator('.btn-popover').first();
		if (await countryBtn.count() > 0) {
			const txt = await countryBtn.textContent();
			if (!txt?.includes('+86')) {
				await countryBtn.click();
				await page.locator('.el-select-dropdown .el-option:has-text("+86")').first().click().catch(() => {});
			}
		}

		// 填写手机号和验证码，点击下一步
		const phoneInput = page.locator('input[name="phone"], input.accountNumber, input[type="tel"]').first();
		if (await phoneInput.count() > 0) {
			await phoneInput.click();
			await phoneInput.fill(phone);
			console.log(`📱 填写手机号: ${phone}`);
		}

		const captchaInput = page.locator('input[name="captcha"], input.verifyCode, input[placeholder*="验证码"]').first();
		if (await captchaInput.count() > 0) {
			await captchaInput.click();
			await captchaInput.fill('111111');
			console.log('🔢 填写验证码: 111111');
		}

		const nextBtn = page.locator('button:has-text("下一步"), button:has-text("下一 步"), button:has-text("下一")').first();
		if (await nextBtn.count() > 0) {
			await nextBtn.click();
			await page.waitForTimeout(800);
		}

		// 填写密码与确认密码
		const pwdInput = page.locator('input[type="password"]').first();
		if (await pwdInput.count() > 0) {
			await pwdInput.fill(password);
			// 如果有确认密码字段
			const confirmPwd = page.locator('input[name="confirmPassword"], input[placeholder*="确认密码"]').first();
			if (await confirmPwd.count() > 0) {
				await confirmPwd.fill(password);
			}
		}

		// 勾选协议
		const agreeCheckbox = page.locator('input[type="checkbox"], .privacy-check').first();
		if (await agreeCheckbox.count() > 0) {
			try {
				const checked = await agreeCheckbox.isChecked?.();
				if (!checked) await agreeCheckbox.click();
			} catch {
				// ignore
			}
		}

		// 点击注册按钮
		const submitBtn = page.locator('button:has-text("注册"), button:has-text("Register")').first();
		if (await submitBtn.count() > 0) {
			await submitBtn.click();
			console.log('✅ 点击注册');
		}

		// 等待注册完成并跳转到登录
		await page.waitForTimeout(2000);

		// 点击已注册去登录：优先使用页面上的 .tologin 文本元素，其次匹配 '已注册' 的按钮/链接
		const haveAccount = page.locator('.tologin, a:has-text("已注册"), button:has-text("已注册")').first();
		if (await haveAccount.count() > 0) {
			await haveAccount.click();
			await page.waitForTimeout(500);
		}

		// 填写登录手机号与密码
		const loginPhone = page.locator('input.accountNumber, input[name="phone"], input[type="tel"]').first();
		if (await loginPhone.count() > 0) {
			await loginPhone.fill(phone);
		}
		const loginPwd = page.locator('input[type="password"]').first();
		if (await loginPwd.count() > 0) {
			await loginPwd.fill(password);
		}

		// 点击登录按钮
		const loginBtn = page.locator('button:has-text("登录"), button:has-text("Login")').first();
		if (await loginBtn.count() > 0) {
			await loginBtn.click();
		}

		// 等待跳转到主页
		await page.waitForTimeout(3000);

		// 断言进入主页（根据主页元素判断）
		const homeSelector = page.locator('.home, .session-list, .friendList-item, [data-test="home"]');
		const homeVisible = await homeSelector.count() > 0;
		expect(homeVisible).toBeTruthy();
		console.log('✅ 注册登录流程完成，已进入主页');

		// 打开侧边菜单（点击 menu.svg 图标）
		const menuIcon = page.locator('img[src*="menu.svg"], .img-menu img').first();
		if (await menuIcon.count() > 0) {
			await menuIcon.click();
			await page.waitForTimeout(500);
		}

		// 点击菜单中的设置项（根据模板：div 内文 getI18nPath('set')）
		const setOption = page.locator('.menu-list-edit div:has-text("设置"), .menu-list-edit div:has-text("Set"), .menu-list-edit div:has-text("set")').first();
		if (await setOption.count() > 0) {
			await setOption.click();
			await page.waitForTimeout(500);
		}

		// 如果页面内出现了 setUp.vue 的对话框，需要点击对话框里的“打开设置”按钮以创建独立的 setup 窗口
		const openSettingsBtn = page.locator('.add-friend-dialog button:has-text("打开设置"), .add-friend-dialog button:has-text("Open Settings"), button:has-text("Open Settings")').first();
		if (await openSettingsBtn.count() > 0) {
			console.log('点击页面内的 打开设置 按钮以打开独立设置窗口');
			await openSettingsBtn.click();
			await page.waitForTimeout(800);
		}

		// 等待主进程创建设置窗口，然后通过 ElectronApplication 获取该窗口并操作
		const electronApp = getSharedElectronApp();
		if (electronApp) {
			// 尝试获取名为 'setup-window' 的窗口（主进程创建时使用的 name）
			let setupWin = null;
			for (const w of electronApp.windows()) {
				const url = w.url();
				let title = '';
				try {
					title = String(await w.title()).toLowerCase();
				} catch (e) {
					// ignore
				}
				if (url.includes('setup') || title.includes('set')) {
					setupWin = w;
					break;
				}
			}
			// 如果没有立即找到窗口，尝试等待并查询
			if (!setupWin) {
				await new Promise((r) => setTimeout(r, 800));
				for (const w of electronApp.windows()) {
					const url = w.url();
					if (url.includes('setup') || w.title().toLowerCase().includes('set')) {
						setupWin = w;
						break;
					}
				}
			}

			if (setupWin) {
				// 等待窗口加载
				await setupWin.waitForLoadState('domcontentloaded').catch(() => {});
				await setupWin.waitForTimeout(500);

						// 选择左侧第一个账号（nav-item 第一个），等待右侧内容渲染
						const firstNav = setupWin.locator('.nav-menu .nav-item').first();
						if (await firstNav.count() > 0) {
							await firstNav.click();
							// 等待右侧用户内容加载
							await setupWin.locator('.tab-content').waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
						}

						// 点击右侧退出登录按钮（更精确的定位）
						const logoutBtn = setupWin.locator('.tab-content .sidebar-footer .logout-btn, .tab-content button:has-text("退出登录"), .tab-content button:has-text("Logout")').first();
						const logoutCount = await logoutBtn.count();
						console.log('DEBUG: logoutBtn count =', logoutCount);
						if (logoutCount > 0) {
							await logoutBtn.click().catch(async (e) => {
								console.log('DEBUG: locator click failed, will try evaluate click', e?.message);
								await setupWin.evaluate(() => {
									const el = document.querySelector('.tab-content .sidebar-footer .logout-btn, .tab-content button:has-text("退出登录"), .tab-content button:has-text("Logout")');
									if (el) (el as HTMLElement).click();
								});
							});
						} else {
							// 打印右侧内容以便调试
							const tabExists = await setupWin.locator('.tab-content').count();
							console.log('DEBUG: .tab-content count =', tabExists);
							try {
								const html = await setupWin.locator('.tab-content').innerHTML();
								console.log('DEBUG: .tab-content innerHTML:', html.substring(0, 1000));
							} catch (e) {
								console.log('DEBUG: failed to read .tab-content innerHTML', e?.message);
							}
						}

						// 确认弹窗（尝试 locator，然后 fallback 到 evaluate）
						const confirmBtn = setupWin.locator('.el-message-box__btns button:has-text("确定"), .el-message-box__btns button:has-text("Confirm"), .el-message-box__btns button:has-text("OK")').first();
						const confirmCount = await confirmBtn.count();
						console.log('DEBUG: confirmBtn count =', confirmCount);
						if (confirmCount > 0) {
							await confirmBtn.click().catch(async (e) => {
								console.log('DEBUG: confirm locator click failed, try evaluate', e?.message);
								await setupWin.evaluate(() => {
									const el = document.querySelector('.el-message-box__btns button:contains("确定"), .el-message-box__btns button:contains("Confirm"), .el-message-box__btns button:contains("OK")');
									if (el) (el as HTMLElement).click();
								});
							});
							// 等待主页面返回登录界面
							await new Promise((r) => setTimeout(r, 1000));
							const mainPage = page;
							const loginInputExists = await mainPage.locator('input.accountNumber, input[placeholder*="phone"], input[type="tel"]').count() > 0;
							expect(loginInputExists).toBeTruthy();
						} else {
							console.log('DEBUG: confirm button not found in setup window');
						}
			}
			// 如果未找到 setupWin，尝试更可靠的等待：等待新窗口或包含 setup 路径的窗口出现
			if (!setupWin) {
				const beforeCount = electronApp.windows().length;
				let found = null;
				const start = Date.now();
				while (Date.now() - start < 5000 && !found) {
					const wins = electronApp.windows();
					console.log('current windows urls:', wins.map(w => {
						try { return w.url(); } catch { return '<err>'; }
					}));
					for (const w of wins) {
						try {
							const url = w.url();
							const title = String(await w.title()).toLowerCase();
							if (url.includes('setup') || title.includes('set')) {
								found = w;
								break;
							}
						} catch (e) {
							// ignore
						}
					}
					if (found) break;
					// 如果窗口数量增加，尝试取最后一个
					if (wins.length > beforeCount) {
						found = wins[wins.length - 1];
						break;
					}
					await new Promise(r => setTimeout(r, 200));
				}
				if (found) setupWin = found;
			}
		}

	} catch (err) {
		console.error('❌ 注册登录测试失败:', (err as Error).message);
		throw err;
	}
});
