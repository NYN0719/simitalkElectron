/**
 * DOM节点文字高亮工具
 * 直接在DOM节点中动态插入高亮内容
 */

/**
 * 为DOM节点中的文本添加高亮
 * @param {HTMLElement} element - 目标DOM元素
 * @param {string} keyword - 搜索关键词（支持空格分隔的多个关键词）
 * @param {string} highlightClass - 高亮样式类名
 */
export function highlightTextInElement(element, keyword, highlightClass = 'search-highlight') {
  if (!element || !keyword || !keyword.trim()) {
    return;
  }

  // 支持多关键词搜索（空格分隔）
  const keywords = keyword.trim().split(/\s+/).filter(k => k.length > 0);
  if (keywords.length === 0) return;

  // 获取元素的文本内容
  const textContent = element.textContent || '';
  const lowerText = textContent.toLowerCase();
  
  // 检查是否包含任何关键词
  const hasMatch = keywords.some(k => lowerText.includes(k.toLowerCase()));
  if (!hasMatch) {
    return;
  }

  // 清空元素内容
  element.innerHTML = '';
  
  // 创建文档片段
  const fragment = document.createDocumentFragment();
  
  // 找到所有匹配的位置
  const matches = [];
  keywords.forEach(keyword => {
    const searchTerm = keyword.toLowerCase();
    let index = lowerText.indexOf(searchTerm);
    while (index !== -1) {
      matches.push({
        start: index,
        end: index + searchTerm.length,
        originalText: textContent.slice(index, index + searchTerm.length)
      });
      index = lowerText.indexOf(searchTerm, index + 1);
    }
  });

  // 按位置排序
  matches.sort((a, b) => a.start - b.start);

  // 合并重叠的匹配
  const mergedMatches = [];
  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    if (mergedMatches.length === 0 || mergedMatches[mergedMatches.length - 1].end < current.start) {
      mergedMatches.push(current);
    } else {
      // 合并重叠的匹配
      const last = mergedMatches[mergedMatches.length - 1];
      last.end = Math.max(last.end, current.end);
      last.originalText = textContent.slice(last.start, last.end);
    }
  }

  // 构建高亮内容
  let lastIndex = 0;
  mergedMatches.forEach(match => {
    // 添加匹配前的文本
    if (match.start > lastIndex) {
      const textNode = document.createTextNode(textContent.slice(lastIndex, match.start));
      fragment.appendChild(textNode);
    }

    // 创建高亮元素
    const highlightSpan = document.createElement('span');
    highlightSpan.className = highlightClass;
    highlightSpan.textContent = match.originalText;
    fragment.appendChild(highlightSpan);

    lastIndex = match.end;
  });

  // 添加剩余的文本
  if (lastIndex < textContent.length) {
    const textNode = document.createTextNode(textContent.slice(lastIndex));
    fragment.appendChild(textNode);
  }

  // 将文档片段添加到元素中
  element.appendChild(fragment);
}

/**
 * 为多个DOM节点添加高亮
 * @param {NodeList|Array} elements - DOM元素列表
 * @param {string} keyword - 搜索关键词
 * @param {string} highlightClass - 高亮样式类名
 */
export function highlightTextInElements(elements, keyword, highlightClass = 'search-highlight') {
  if (!elements || !keyword || !keyword.trim()) {
    return;
  }

  Array.from(elements).forEach(element => {
    highlightTextInElement(element, keyword, highlightClass);
  });
}

/**
 * 清除DOM节点中的高亮
 * @param {HTMLElement} element - 目标DOM元素
 */
export function clearHighlight(element) {
  if (!element) return;
  
  // 获取所有高亮元素
  const highlightElements = element.querySelectorAll('.search-highlight');
  
  highlightElements.forEach(highlightEl => {
    // 检查父节点是否存在
    if (highlightEl.parentNode) {
      // 用文本节点替换高亮元素
      const textNode = document.createTextNode(highlightEl.textContent);
      highlightEl.parentNode.replaceChild(textNode, highlightEl);
    }
  });
}

/**
 * 清除多个DOM节点中的高亮
 * @param {NodeList|Array} elements - DOM元素列表
 */
export function clearHighlights(elements) {
  if (!elements) return;
  
  Array.from(elements).forEach(element => {
    clearHighlight(element);
  });
}

/**
 * 恢复DOM节点的原始文本内容
 * @param {HTMLElement} element - 目标DOM元素
 * @param {string} originalText - 原始文本内容
 */
export function restoreOriginalText(element, originalText) {
  if (!element || !originalText) return;
  
  element.textContent = originalText;
}

/**
 * 安全地清除DOM节点中的高亮（增强版）
 * @param {HTMLElement} element - 目标DOM元素
 */
export function safeClearHighlight(element) {
  if (!element) return;
  
  try {
    // 获取所有高亮元素
    const highlightElements = element.querySelectorAll('.search-highlight');
    
    highlightElements.forEach(highlightEl => {
      try {
        // 检查父节点是否存在且仍在DOM中
        if (highlightEl.parentNode && highlightEl.parentNode.contains(highlightEl)) {
          // 用文本节点替换高亮元素
          const textNode = document.createTextNode(highlightEl.textContent);
          highlightEl.parentNode.replaceChild(textNode, highlightEl);
        }
      } catch (error) {
        console.warn('清除高亮时出错:', error);
        // 如果替换失败，直接移除高亮元素
        if (highlightEl.parentNode) {
          highlightEl.parentNode.removeChild(highlightEl);
        }
      }
    });
  } catch (error) {
    console.warn('清除高亮时出错:', error);
  }
}
