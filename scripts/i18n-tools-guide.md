# 国际化检测工具使用指南

本项目提供了两个国际化检测工具，用于确保多语言文件的完整性和一致性。

## 工具概览

### 1. 多语言文件字段相等性检测 (`i18n:check:equal:report`)

**功能**: 检测所有语言文件之间的字段是否完全匹配

**用途**: 
- 确保所有语言文件包含相同的字段
- 发现某个语言文件缺失或多余的字段
- 维护多语言文件的一致性

**使用方法**:
```bash
npm run i18n:check:equal:report
```

**输出**:
- 控制台显示检测结果
- 生成 `i18n-equal-report.json` 详细报告

**检测结果示例**:
```
🌐 ZH-CN
   总字段数: 996
   缺失字段: 1
   多余字段: 0
   完整度: 99.90%

   ❌ 缺失字段:
      - message.main.utils.noNetwork2
```

### 2. 代码中翻译键缺失检测 (`i18n:check:missing`)

**功能**: 检测代码中使用的翻译键是否在语言文件中存在

**用途**:
- 发现代码中使用了但语言文件中缺失的翻译键
- 支持动态路径和静态参数两种模式
- 防止运行时翻译键缺失错误

**使用方法**:
```bash
npm run i18n:check:missing
```

**输出**:
- 控制台显示扫描过程和检测结果
- 生成 `i18n-missing-report.json` 详细报告

**检测结果示例**:
```
🔍 扫描 Vue 文件中的翻译键...
  📄 src/renderer/views/voiceCall.vue: 17 个键 (动态路径) (__I18N_PATH__)
  📄 src/renderer/components/settingWindow/userSetting.vue: 6 个键 (静态参数) (message.renderer.views.SetupWindow)

✅ 总共发现 912 个翻译键
📊 统计: 73 个文件使用动态路径, 5 个文件使用静态参数

❌ 发现缺失的翻译键:
🌍 zh-CN:
  1. message.renderer.components.editor.imageUploadFailed
  2. message.renderer.components.editor.batchImageProcessingFailed
```

## 支持的翻译键模式

### 动态路径模式
- **识别**: `useI18nPath(__I18N_PATH__)`
- **处理**: 基于文件路径自动生成完整的翻译键
- **示例**: `src/renderer/views/home/home.vue` → `message.renderer.views.home.home.invalidLink`

### 静态参数模式
- **识别**: `useI18nPath("具体路径")`
- **处理**: 直接使用传入的路径参数
- **示例**: `useI18nPath("message.renderer.views.SetupWindow")` → `message.renderer.views.SetupWindow.logout`

## 报告文件格式

### 相等性检测报告 (`i18n-equal-report.json`)
```json
{
  "timestamp": "2024-10-15T10:09:00.000Z",
  "summary": {
    "totalLanguages": 4,
    "totalFields": 3985,
    "uniqueFields": 997
  },
  "languages": ["en-US", "ru", "zh-CN", "zh-TW"],
  "missingKeys": {
    "zh-CN": ["message.main.utils.noNetwork2"]
  },
  "extraKeys": {
    "zh-TW": ["message.main.utils.noNetwork2"]
  },
  "statistics": {
    "zh-CN": {
      "totalKeys": 996,
      "missingKeys": 1,
      "extraKeys": 0,
      "completeness": "99.90"
    }
  }
}
```

### 缺失键检测报告 (`i18n-missing-report.json`)
```json
{
  "timestamp": "2024-10-15T10:10:00.000Z",
  "summary": {
    "totalUsedKeys": 912,
    "totalMissingKeys": 96,
    "locales": 4,
    "status": "error",
    "message": "发现缺失的翻译键"
  },
  "missingKeys": {
    "zh-CN": [
      "message.renderer.components.editor.imageUploadFailed",
      "message.renderer.components.editor.batchImageProcessingFailed"
    ]
  },
  "statistics": {
    "zh-CN": {
      "missingKeys": 24,
      "completeness": "97.37"
    }
  }
}
```

## 使用建议

### 开发流程
1. **开发前**: 运行 `npm run i18n:check:equal:report` 确保语言文件一致性
2. **开发中**: 运行 `npm run i18n:check:missing` 检查新增的翻译键
3. **发布前**: 两个工具都运行，确保没有缺失的翻译

### 常见问题解决

#### 1. 语言文件字段不匹配
- 检查 `i18n-equal-report.json` 中的 `missingKeys` 和 `extraKeys`
- 手动添加缺失字段或删除多余字段

#### 2. 代码中翻译键缺失
- 检查 `i18n-missing-report.json` 中的 `missingKeys`
- 在相应的语言文件中添加缺失的翻译键

#### 3. 动态路径检测问题
- 确保文件使用了 `useI18nPath(__I18N_PATH__)`
- 检查 `filePathPlugin.js` 是否正确注入了 `__I18N_PATH__`

## 技术细节

### 文件扫描
- 扫描路径: `src/renderer/**/*.vue`
- 支持的文件类型: `.vue` 文件
- 正则表达式匹配: `useI18nPath` 和 `getI18nPath` 调用

### 语言文件处理
- 支持 ES6 模块格式 (`.js` 文件)
- 自动转换为 JSON 格式进行检测
- 支持的语言: `zh-CN`, `en-US`, `zh-TW`, `ru`

### 性能优化
- 使用 `Set` 数据结构提高查找效率
- 批量处理文件，减少 I/O 操作
- 临时文件自动清理
