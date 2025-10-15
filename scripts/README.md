# 国际化文件检测工具

这个工具用于检测多语言国际化文件中的字段缺失问题，帮助你发现需要手动修复的字段。

## 工具说明

### i18n-checker.js - 检测工具

用于检测多语言文件中缺失的字段，生成详细的检测报告。

**功能特性：**
- 🔍 自动扫描语言文件目录
- 📊 生成详细的字段对比报告
- 📋 显示每个语言的完整度统计
- 💾 支持导出JSON格式的详细报告
- 🎯 支持命令行参数配置

## 使用方法

### 检测工具

```bash
# 基本检测
npm run i18n:check

# 详细检测（显示字段示例）
npm run i18n:check:verbose

# 生成JSON报告
npm run i18n:check:report

# 自定义路径
node scripts/i18n-checker.js --path src/renderer/i18n/locales

# 自定义输出文件
node scripts/i18n-checker.js --output custom-report.json
```

## 命令行参数

### i18n-checker.js

| 参数 | 简写 | 说明 | 默认值 |
|------|------|------|--------|
| `--path` | `-p` | 语言文件目录路径 | `src/renderer/i18n/locales` |
| `--output` | `-o` | 输出JSON报告文件 | 无 |
| `--verbose` | `-v` | 显示详细信息 | false |
| `--help` | `-h` | 显示帮助信息 | - |

## 检测报告示例

```
🚀 开始国际化字段检测...

📁 扫描目录: /path/to/locales
📄 发现语言文件: en-US.js, ru.js, zh-CN.js, zh-TW.js

🔍 处理文件: en-US.js
✅ 提取到 997 个字段

🔍 处理文件: ru.js
✅ 提取到 997 个字段

🔍 处理文件: zh-CN.js
✅ 提取到 996 个字段

🔍 处理文件: zh-TW.js
✅ 提取到 996 个字段

🔍 开始比较语言文件...
📊 总共发现 999 个唯一字段

📋 检测报告
==================================================

🌐 EN-US
   总字段数: 997
   缺失字段: 2
   多余字段: 1
   完整度: 99.80%

   ❌ 缺失字段:
      - message.main.utils.noNetwork
      - message.renderer.components.homeMain.title

   ⚠️  多余字段:
      - message.main.updata.openFileFailed

📊 汇总统计
------------------------------
总缺失字段数: 10
总多余字段数: 2

⚠️  发现字段不匹配问题，请检查上述详情
```

## 手动修复建议

检测到缺失字段后，你需要手动在各个语言文件中添加对应的翻译：

1. **查看检测报告**：了解哪些字段缺失
2. **参考完整语言**：以字段最完整的语言文件为参考
3. **添加翻译**：在缺失字段的语言文件中添加对应的翻译
4. **重新检测**：修复后重新运行检测确认

## 文件结构要求

工具期望的语言文件结构：

```
src/renderer/i18n/locales/
├── en-US.js
├── ru.js
├── zh-CN.js
└── zh-TW.js
```

每个文件应该导出默认对象：

```javascript
export default {
  message: {
    main: {
      // ... 嵌套的翻译对象
    }
  }
};
```

## 注意事项

1. **手动修复**：检测到缺失字段后需要手动添加翻译
2. **参考语言**：建议以字段最完整的语言文件为参考
3. **文件格式**：手动添加字段时保持原有的缩进和格式风格
4. **翻译质量**：确保添加的翻译准确且符合语言习惯
5. **定期检测**：建议定期运行检测工具确保字段完整性

## 集成到CI/CD

可以将检测工具集成到CI/CD流程中：

```yaml
# GitHub Actions 示例
- name: Check i18n files
  run: npm run i18n:check
```

```json
// package.json 中添加 pre-commit hook
{
  "husky": {
    "hooks": {
      "pre-commit": "npm run i18n:check"
    }
  }
}
```

## 故障排除

### 常见问题

1. **文件加载失败**
   - 检查文件路径是否正确
   - 确保文件格式符合要求

2. **字段提取失败**
   - 检查对象结构是否正确
   - 确保没有语法错误

3. **手动修复后仍有问题**
   - 检查添加的字段路径是否正确
   - 确保语法格式符合要求

### 调试模式

使用 `--verbose` 参数获取更详细的输出信息：

```bash
node scripts/i18n-checker.js --verbose
```
