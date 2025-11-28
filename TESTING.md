# 🧪 SimiTalk 自动化测试指南

## 快速开始

### 方式 1：一键运行（推荐）

```bash
yarn test:login:auto
```

这个命令会自动：
1. ✅ 启动应用 (`yarn dev:global`)
2. ✅ 等待应用启动
3. ✅ 自动填充表单
4. ✅ 点击登录
5. ✅ 等待登录完成
6. ✅ 生成测试报告

### 方式 2：手动启动应用

**第 1 步：启动应用**
```bash
yarn dev:global
```

**第 2 步：运行测试（新终端）**
```bash
yarn test:login:simple
```

### 方式 3：使用构建模式

```bash
yarn test:login
```

这个命令会：
1. ✅ 构建应用 (`yarn build:dev`)
2. ✅ 启动 Electron 应用
3. ✅ 自动填充表单
4. ✅ 点击登录
5. ✅ 等待登录完成
6. ✅ 生成测试报告

### 调试模式

```bash
yarn test:login:debug
```

这会进入 Playwright 调试模式，可以逐步执行测试。

### 查看测试报告

```bash
yarn test:report
```

---

## 测试流程

### 第 1 步：构建应用
```bash
yarn build:dev
```

### 第 2 步：运行测试
```bash
npx playwright test tests/login.test.ts --headed
```

### 第 3 步：查看报告
```bash
npx playwright show-report
```

---

## 测试内容

测试脚本 `tests/login.test.ts` 会自动执行以下步骤：

1. 📱 启动 Electron 应用
2. ⏳ 等待页面加载
3. 📍 验证区号为 +86
4. 📱 输入手机号：13832089639
5. 🔐 输入密码：120120
6. ✓ 勾选隐私协议
7. 🚀 点击登录按钮
8. 📊 等待数据迁移完成
9. 🔍 验证登录成功

---

## 常见问题

### Q: 测试失败说应用未构建？
A: 运行 `yarn build:dev` 先构建应用

### Q: 如何只运行测试不构建？
A: 
```bash
npx playwright test tests/login.test.ts --headed
```

### Q: 如何查看详细日志？
A:
```bash
npx playwright test tests/login.test.ts --headed --verbose
```

### Q: 如何保存失败的截图？
A: 自动保存到 `test-results/` 目录

### Q: 如何修改测试数据？
A: 编辑 `tests/login.test.ts` 中的：
- 手机号：`'13832089639'`
- 密码：`'120120'`

---

## 文件说明

- `tests/login.test.ts` - 登录自动化测试脚本
- `playwright.config.ts` - Playwright 配置文件
- `package.json` - 包含测试脚本命令

---

## 依赖

已安装：
- `@playwright/test@1.57.0` - Playwright 测试框架

---

## 下一步

1. ✅ 运行 `yarn test:login` 执行测试
2. ✅ 查看测试报告
3. ✅ 根据需要修改测试用例

祝你测试顺利！🎉
