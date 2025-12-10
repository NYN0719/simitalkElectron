/**
 * AI 润色功能 - 使用本地 Ollama
 */

/**
 * 调用 AI 进行文本润色
 * @param {string} content - 需要润色的文本
 * @param {function} onProgress - 进度回调函数
 * @returns {Promise<string>} 润色后的文本
 */
export async function polishText(content, onProgress) {
  console.log('[AI润色] 开始润色，原始内容:', content);
  
  // 优先使用本地 Ollama
  try {
    console.log('[AI润色] 尝试调用 Ollama...');
    const result = await useOllamaAPI(content, onProgress);
    console.log('[AI润色] Ollama 返回结果:', result);
    
    if (result && result.trim()) {
      console.log('[AI润色] Ollama 润色成功');
      return result;
    } else {
      console.warn('[AI润色] Ollama 返回空结果');
    }
  } catch (error) {
    console.error('[AI润色] Ollama 调用失败:', error);
    console.error('[AI润色] 错误详情:', error.message);
  }
  
  // 降级到本地规则润色
  console.log('[AI润色] Ollama 失败，使用本地规则润色');
  return await localPolish(content, onProgress);
}

/**
 * 使用本地 Ollama API
 */
async function useOllamaAPI(content, onProgress) {
  console.log('[AI润色] 尝试使用本地 Ollama...');
  
  // 从环境变量读取模型名称，或使用默认值
  const modelName = import.meta.env.VITE_OLLAMA_MODEL || 'qwen3:0.6b';
  console.log('[AI润色] 使用模型:', modelName);
  
  // 根据输入长度动态计算输出长度限制
  // 中文字符约等于 1.5 个 token，润色后可能增加 20%
  const estimatedTokens = Math.ceil(content.length * 1.5 * 1.2);
  const maxTokens = Math.max(2000, Math.min(estimatedTokens, 100000)); // 最少 2000，最多 100000
  
  console.log('[AI润色] 输入长度:', content.length, '预估 tokens:', estimatedTokens, '设置上限:', maxTokens);
  
  const requestBody = {
    model: modelName,
    messages: [
      {
        role: 'system',
        content: '你是一个文本润色助手。用户会给你一段文本，你只需要直接返回润色后的文本，不要有任何其他内容。保持原意，优化表达。'
      },
      {
        role: 'user',
        content: content
      }
    ],
    stream: true,
    options: {
      temperature: 0.7,
      num_predict: maxTokens  // 动态设置最大输出长度
    }
  };

  console.log('[AI润色] 发送请求到 Ollama...');

  const response = await fetch('http://localhost:11434/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  console.log('[AI润色] Ollama 响应状态:', response.status);

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[AI润色] Ollama 错误:', errorText);
    throw new Error(`Ollama 请求失败 (${response.status}): ${errorText}`);
  }

  return await handleOllamaStreamResponse(response, onProgress);
}

/**
 * 处理 Ollama 流式响应
 */
async function handleOllamaStreamResponse(response, onProgress) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        if (!line.trim()) continue;
        
        try {
          const json = JSON.parse(line);
          
          // qwen3:0.6b 模型会把内容放在 message.content 中
          const content = json.message?.content || '';
          
          if (content) {
            fullText += content;
            
            // 清理并实时显示（过滤掉 /think 等标记）
            if (onProgress) {
              const cleanedText = cleanAIOutput(fullText);
              onProgress(cleanedText);
            }
          }
          
          if (json.done) {
            break;
          }
        } catch (e) {
          // 忽略解析错误
        }
      }
    }
    
    // 返回清理后的文本
    return cleanAIOutput(fullText);
  } finally {
    reader.releaseLock();
  }
}

/**
 * 清理 AI 输出中的标记和多余内容
 */
function cleanAIOutput(text) {
  if (!text) return '';
  
  let cleaned = text.trim();
  
  // 移除常见的思考标记
  cleaned = cleaned.replace(/\/think\s*/gi, '');
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '');
  cleaned = cleaned.replace(/\[think\][\s\S]*?\[\/think\]/gi, '');
  
  // 移除开头的标记
  cleaned = cleaned.replace(/^(思考：|分析：|润色：|结果：)\s*/gi, '');
  
  // 移除多余的空行
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  
  return cleaned.trim();
}

/**
 * 本地规则润色（降级方案）
 */
async function localPolish(content, onProgress) {
  let result = content;
  
  // 1. 去除多余空格（保留换行）
  result = result.replace(/[^\S\n]+/g, ' ').trim();
  
  // 2. 中文标点符号优化
  result = result.replace(/\s*([，。！？；：、])\s*/g, '$1');
  
  // 3. 英文标点符号优化
  result = result.replace(/\s*([,\.!?;:])\s*/g, '$1 ');
  result = result.replace(/\s+([,\.!?;:])/g, '$1');
  
  // 4. 首字母大写（英文句子）
  result = result.replace(/(^|[.!?]\s+)([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase());
  
  // 5. 修复常见的标点问题
  result = result.replace(/\.{2,}/g, '...');
  result = result.replace(/！{2,}/g, '！');
  result = result.replace(/？{2,}/g, '？');
  
  // 6. 优化引号
  result = result.replace(/"([^"]*)"/g, '"$1"');
  
  // 7. 去除行首行尾空格
  result = result.split('\n').map(line => line.trim()).join('\n');
  
  // 8. 去除多余的空行
  result = result.replace(/\n{3,}/g, '\n\n');
  
  console.log('[AI润色] 使用本地规则润色');
  
  // 模拟打字效果
  if (onProgress) {
    const chars = result.split('');
    let current = '';
    
    for (let i = 0; i < chars.length; i++) {
      current += chars[i];
      onProgress(current);
      
      let delay = 15;
      if (chars[i] === '\n') {
        delay = 50;
      } else if ('。！？.!?'.includes(chars[i])) {
        delay = 80;
      } else if ('，、,'.includes(chars[i])) {
        delay = 40;
      }
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  return result;
}
