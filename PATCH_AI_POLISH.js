// 将以下代码替换 editor.vue 中的 handleAiPolish 函数

const handleAiPolish = async () => {
  if (!editor.value) return;
  
  // 获取编辑器的文本内容
  const textContent = editor.value.innerText.trim();
  const cleanTextContent = textContent.replace(/[\u200B\u200C\u200D\uFEFF]/g, '').trim();
  
  if (!cleanTextContent) {
    $message.warning(getI18nPath("noContentToPolish") || "没有内容可以润色");
    return;
  }
  
  if (cleanTextContent.length > MESSAGE_MAX_LENGTH) {
    $message.error(getI18nPath("contentTooLongToPolish") || "内容过长，无法润色");
    return;
  }
  
  // 保存原始内容
  const originalContent = cleanTextContent;
  
  isPolishing.value = true;
  
  // 清空编辑器
  editor.value.innerHTML = "";
  editor.value.focus();
  
  console.log('[AI润色] 开始润色，原始内容:', originalContent);
  
  try {
    // 使用简化版 AI 润色
    const polishedContent = await polishText(originalContent, (partialText) => {
      // 实时更新编辑器内容
      if (editor.value && partialText) {
        editor.value.innerHTML = "";
        const textNode = document.createTextNode(partialText);
        editor.value.appendChild(textNode);
        
        // 将光标移到最后
        try {
          const range = document.createRange();
          const sel = window.getSelection();
          range.selectNodeContents(editor.value);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        } catch (e) {
          // 忽略光标设置错误
        }
        
        // 滚动到光标位置
        nextTick(() => {
          scrollToCursor();
        });
      }
    });
    
    console.log('[AI润色] 润色完成，结果:', polishedContent);
    
    // 确保最终内容正确
    if (polishedContent && polishedContent.trim()) {
      editor.value.innerHTML = "";
      const textNode = document.createTextNode(polishedContent);
      editor.value.appendChild(textNode);
      
      // 更新草稿
      nextTick(() => {
        updateDraft();
        $message.success(getI18nPath("polishSuccess") || "润色成功");
      });
    } else {
      // 如果没有返回内容，恢复原始内容
      console.warn('[AI润色] 未获取到润色内容，恢复原始内容');
      editor.value.innerHTML = "";
      const textNode = document.createTextNode(originalContent);
      editor.value.appendChild(textNode);
      $message.warning("未获取到润色结果，已恢复原始内容");
    }
  } catch (error) {
    console.error('[AI润色] 润色失败:', error);
    
    // 恢复原始内容
    editor.value.innerHTML = "";
    const textNode = document.createTextNode(originalContent);
    editor.value.appendChild(textNode);
    
    $message.error(error.message || getI18nPath("polishError") || "润色出错，请稍后重试");
  } finally {
    isPolishing.value = false;
    editor.value.focus();
  }
};
