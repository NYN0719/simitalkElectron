# AI 润色功能使用文档

本项目集成了基于 Ollama 本地大模型的 AI 文本润色功能，无需联网，保护隐私，完全免费。

## 功能特点

- ✅ **完全本地化** - 使用 Ollama 本地运行大模型，无需联网
- ✅ **隐私保护** - 所有数据在本地处理，不会上传到云端
- ✅ **流式输出** - 实时显示润色结果，体验流畅
- ✅ **自动降级** - Ollama 不可用时自动使用本地规则润色
- ✅ **完全免费** - 无需 API Key，无使用限制

## 前置要求

### 1. 安装 Ollama

**macOS / Linux:**
```bash
curl -fsSL https://ollama.com/install.sh | sh
```

**Windows:**
访问 [https://ollama.com/download](https://ollama.com/download) 下载安装包

### 2. 下载模型

安装完成后，下载推荐的中文模型：

```bash
# 推荐：轻量级模型（522MB）
ollama pull qwen3:0.6b

# 或者：更强大的模型（4.7GB）
ollama pull qwen2.5:7b
```

### 3. 验证安装

```bash
# 查看已安装的模型
ollama list

# 测试模型
ollama run qwen3:0.6b "你好"
```

## 配置说明

### 环境变量配置

在 `.env.development` 文件中配置使用的模型：

```bash
# AI 润色配置 - 使用本地 Ollama
VITE_OLLAMA_MODEL='qwen3:0.6b'
```

**可选模型：**
- `qwen3:0.6b` - 轻量级，速度快（推荐）
- `qwen2.5:7b` - 效果更好，需要更多资源
- `llama3.1:8b` - 英文效果好
- 其他 Ollama 支持的模型

## 使用方法

### 1. 启动 Ollama 服务

Ollama 安装后会自动在后台运行，默认监听 `http://localhost:11434`

如果服务未启动，手动启动：
```bash
ollama serve
```

### 2. 在编辑器中使用

1. 在消息输入框中输入需要润色的文本
2. 点击输入框右侧的 **"AI润色"** 按钮
3. 等待 AI 处理，会看到流式输出的润色结果
4. 润色完成后，可以继续编辑或直接发送

### 3. 功能演示

**原文：**
```
项目会持续发展，产品会不断优化，不受个别负面情绪影响。
```

**润色后：**
```
本项目将持续发展，产品将不断优化，不受个别负面情绪影响。
我们注重长期价值而非短期利益，建议保持耐心，两三年后再作评判。
```

## 技术架构

### 核心文件

```
src/
├── renderer/
│   ├── components/
│   │   └── editor.vue              # 编辑器组件，包含 AI 润色按钮
│   └── utils/
│       └── aiPolishSimple.js       # AI 润色核心逻辑
└── .env.development                # 环境配置
```

### 工作流程

```
用户点击润色按钮
    ↓
获取输入框文本
    ↓
调用 Ollama API (http://localhost:11434/api/chat)
    ↓
流式接收响应
    ↓
实时更新编辑器内容
    ↓
完成润色
```

### API 调用示例

```javascript
const response = await fetch('http://localhost:11434/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'qwen3:0.6b',
    messages: [
      {
        role: 'system',
        content: '你是一个文本润色助手。用户会给你一段文本，你只需要直接返回润色后的文本，不要有任何其他内容。保持原意，优化表达。'
      },
      {
        role: 'user',
        content: '需要润色的文本'
      }
    ],
    stream: true,
    options: {
      temperature: 0.7,
      num_predict: 500
    }
  })
});
```

## 常见问题

### 1. 点击润色按钮没反应？

**检查 Ollama 服务是否运行：**
```bash
curl http://localhost:11434/api/tags
```

如果返回模型列表，说明服务正常。

### 2. 提示 "model not found"？

**检查模型是否已下载：**
```bash
ollama list
```

如果没有，重新下载：
```bash
ollama pull qwen3:0.6b
```

### 3. 润色速度慢？

**可能原因：**
- 模型太大，电脑配置不足
- 首次运行需要加载模型

**解决方案：**
- 使用更小的模型（如 `qwen3:0.6b`）
- 预热模型：`ollama run qwen3:0.6b "测试"`

### 4. 想使用其他模型？

1. 下载新模型：
```bash
ollama pull llama3.1:8b
```

2. 修改 `.env.development`：
```bash
VITE_OLLAMA_MODEL='llama3.1:8b'
```

3. 重启开发服务器

## 性能优化

### 1. 模型选择建议

| 模型 | 大小 | 速度 | 效果 | 适用场景 |
|------|------|------|------|----------|
| qwen3:0.6b | 522MB | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | 日常使用，快速响应 |
| qwen2.5:7b | 4.7GB | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | 专业文档，高质量要求 |
| llama3.1:8b | 4.7GB | ⭐⭐⭐ | ⭐⭐⭐⭐ | 英文内容 |

### 2. 系统要求

**最低配置：**
- CPU: 4核
- 内存: 8GB
- 磁盘: 2GB 可用空间

**推荐配置：**
- CPU: 8核或以上
- 内存: 16GB 或以上
- 磁盘: 10GB 可用空间（用于多个模型）

### 3. 加速技巧

```bash
# 预加载模型到内存
ollama run qwen3:0.6b ""

# 保持 Ollama 服务常驻后台
# macOS/Linux 会自动启动，Windows 需要手动启动
```

## 降级策略

当 Ollama 不可用时，系统会自动使用本地规则润色：

1. 去除多余空格
2. 优化标点符号
3. 修正常见语法问题
4. 统一格式

虽然效果不如 AI 润色，但能保证基本可用。

## 开发说明

### 添加新的 AI 服务

如果想集成其他 AI 服务（如 OpenAI、Claude 等），可以在 `aiPolishSimple.js` 中添加：

```javascript
export async function polishText(content, onProgress) {
  // 1. 尝试 Ollama
  try {
    return await useOllamaAPI(content, onProgress);
  } catch (error) {
    console.error('Ollama 失败:', error);
  }
  
  // 2. 尝试其他 API
  try {
    return await useOtherAPI(content, onProgress);
  } catch (error) {
    console.error('其他 API 失败:', error);
  }
  
  // 3. 降级到本地规则
  return await localPolish(content, onProgress);
}
```

### 自定义 Prompt

修改 `aiPolishSimple.js` 中的系统提示词：

```javascript
{
  role: 'system',
  content: '你是一个专业的文本润色助手。请...'  // 自定义提示词
}
```

## 更新日志

### v1.0.0 (2024-12-09)
- ✅ 集成 Ollama 本地大模型
- ✅ 支持流式输出
- ✅ 自动降级策略
- ✅ 完整的错误处理

## 相关链接

- [Ollama 官网](https://ollama.com/)
- [Ollama GitHub](https://github.com/ollama/ollama)
- [Qwen 模型介绍](https://github.com/QwenLM/Qwen)
- [可用模型列表](https://ollama.com/library)

## 技术支持

如有问题，请检查：
1. Ollama 服务是否运行
2. 模型是否正确下载
3. 环境变量配置是否正确
4. 浏览器控制台是否有错误信息

---

**享受 AI 润色带来的便利！** 🎉
