/**
 * 自定义滚动条核心工具类
 * 用于隐藏原生滚动条并创建悬浮式自定义滚动条
 */

export class CustomScrollbar {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      minThumbHeight: 20,
      thumbWidth: 8,
      thumbColor: 'rgba(0, 0, 0, 0.2)',
      thumbHoverColor: 'rgba(0, 0, 0, 0.4)',
      trackColor: 'transparent',
      borderRadius: 50,
      hoverShowDelay: 200,
      autoHide: true,
      ...options
    };

    this.scrollContent = null;
    this.scrollBar = null;
    this.scrollThumb = null;
    this.isDragging = false;
    this.isVisible = false;
    this.hoverTimer = null;
    this.resizeHandler = null;

    this.init();
  }

  init() {
    if (this.setupDOM()) {
      this.setupStyles();
      this.bindEvents();
      this.updateThumbSize();
    }
  }

  setupDOM() {
    // 检查容器是否有效
    if (!this.container || !this.container.parentNode) {
      console.error('自定义滚动条: 无效的容器元素');
      return false;
    }

    try {
      // 保存原始滚动位置
      const originalScrollTop = this.container.scrollTop;

      // 创建滚动内容容器
      this.scrollContent = document.createElement('div');
      this.scrollContent.className = 'custom-scroll-content';
      
      // 🔥 关键修改：移动子节点而不是复制 innerHTML
      // 这样可以保持 Vue 的响应式绑定
      while (this.container.firstChild) {
        this.scrollContent.appendChild(this.container.firstChild);
      }
      
      // 创建滚动条轨道
      this.scrollBar = document.createElement('div');
      this.scrollBar.className = 'custom-scroll-bar';
      
      // 创建滚动条滑块
      this.scrollThumb = document.createElement('div');
      this.scrollThumb.className = 'custom-scroll-thumb';
      
      this.scrollBar.appendChild(this.scrollThumb);
      
      // 添加新结构到容器
      this.container.appendChild(this.scrollContent);
      this.container.appendChild(this.scrollBar);

      // 恢复滚动位置
      this.scrollContent.scrollTop = originalScrollTop;
      return true;
    } catch (error) {
      console.error('设置 DOM 结构失败:', error);
      return false;
    }
  }

  setupStyles() {
    // 容器样式
    this.container.style.position = 'relative';
    this.container.style.overflow = 'hidden';

    // 滚动内容样式
    Object.assign(this.scrollContent.style, {
      width: '100%',
      height: '100%',
      overflowY: 'auto',
      paddingRight: '0px',
      boxSizing: 'border-box',
      scrollbarWidth: 'none', // Firefox
      msOverflowStyle: 'none' // IE/Edge
    });

    // 隐藏原生滚动条 (Chrome/Safari)
    const style = document.createElement('style');
    style.textContent = `
      .custom-scroll-content::-webkit-scrollbar {
        display: none;
      }
    `;
    if (!document.querySelector('#custom-scrollbar-style')) {
      style.id = 'custom-scrollbar-style';
      document.head.appendChild(style);
    }

    // 滚动条轨道样式
    Object.assign(this.scrollBar.style, {
      position: 'absolute',
      top: '0',
      right: '2px',
      width: `${this.options.thumbWidth}px`,
      height: '100%',
      background: this.options.trackColor,
      borderRadius: `${this.options.borderRadius}px`,
      opacity: this.options.autoHide ? '0' : '1',
      transition: 'opacity 0.2s ease',
      pointerEvents: this.options.autoHide ? 'none' : 'auto',
      zIndex: '1000'
    });

    // 滑块样式
    Object.assign(this.scrollThumb.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      width: '100%',
      background: this.options.thumbColor,
      borderRadius: `${this.options.borderRadius}px`,
      cursor: 'pointer',
      transition: 'background 0.2s ease'
    });
  }

  bindEvents() {
    // 滚动同步
    this.scrollContent.addEventListener('scroll', () => this.syncThumbPosition());

    // 容器 hover 显示滚动条
    if (this.options.autoHide) {
      this.container.addEventListener('mouseenter', () => this.showScrollBar());
      this.container.addEventListener('mouseleave', (e) => {
        // 检查鼠标是否移动到滚动条或其子元素上
        const isOverScrollBar = this.scrollBar.contains(e.relatedTarget) || e.relatedTarget === this.scrollBar;
        if (!isOverScrollBar) {
          this.hideScrollBar();
        }
      });
      
      // 滚动条区域的 hover 事件
      this.scrollBar.addEventListener('mouseenter', () => {
        clearTimeout(this.hoverTimer);
        this.showScrollBarImmediate();
      });
      this.scrollBar.addEventListener('mouseleave', (e) => {
        // 检查鼠标是否移回容器内容区域
        const isOverScrollContent = this.scrollContent && this.scrollContent.contains(e.relatedTarget);
        if (!isOverScrollContent) {
          this.hideScrollBar();
        }
      });
    }

    // 滑块 hover
    this.scrollThumb.addEventListener('mouseenter', () => {
      this.scrollThumb.style.background = this.options.thumbHoverColor;
    });
    this.scrollThumb.addEventListener('mouseleave', () => {
      if (!this.isDragging) {
        this.scrollThumb.style.background = this.options.thumbColor;
      }
    });

    // 滑块拖拽
    this.scrollThumb.addEventListener('mousedown', (e) => this.onDragStart(e));

    // 轨道点击跳转
    this.scrollBar.addEventListener('click', (e) => this.onBarClick(e));

    // 窗口大小变化
    this.resizeHandler = () => this.updateThumbSize();
    window.addEventListener('resize', this.resizeHandler);

    // 监听内容变化 (使用 MutationObserver)
    this.observeContentChanges();
  }

  showScrollBar() {
    clearTimeout(this.hoverTimer);
    this.hoverTimer = setTimeout(() => {
      this.showScrollBarImmediate();
    }, this.options.hoverShowDelay);
  }

  showScrollBarImmediate() {
    if (this.scrollBar) {
      this.scrollBar.style.opacity = '1';
      this.scrollBar.style.pointerEvents = 'auto';
      this.isVisible = true;
    }
  }

  hideScrollBar() {
    clearTimeout(this.hoverTimer);
    if (!this.isDragging && this.scrollBar) {
      this.scrollBar.style.opacity = '0';
      this.scrollBar.style.pointerEvents = 'none';
      this.isVisible = false;
    }
  }

  updateThumbSize() {
    if (!this.container || !this.scrollContent || !this.scrollBar || !this.scrollThumb) {
      return;
    }

    const containerHeight = this.container.clientHeight;
    const contentHeight = this.scrollContent.scrollHeight;
    const barHeight = this.scrollBar.clientHeight;

    // 如果内容没有滚动，隐藏滚动条
    if (contentHeight <= containerHeight) {
      this.scrollBar.style.display = 'none';
      return;
    } else {
      this.scrollBar.style.display = 'block';
    }

    // 计算滑块高度
    let thumbHeight = (containerHeight / contentHeight) * barHeight;
    thumbHeight = Math.max(thumbHeight, this.options.minThumbHeight);

    this.scrollThumb.style.height = `${thumbHeight}px`;
    this.syncThumbPosition();
  }

  syncThumbPosition() {
    if (!this.container || !this.scrollContent || !this.scrollBar || !this.scrollThumb) {
      return;
    }

    const containerHeight = this.container.clientHeight;
    const contentHeight = this.scrollContent.scrollHeight;
    const barHeight = this.scrollBar.clientHeight;
    const thumbHeight = this.scrollThumb.offsetHeight;

    if (contentHeight <= containerHeight) {
      return;
    }

    const scrollRatio = this.scrollContent.scrollTop / (contentHeight - containerHeight);
    const thumbTop = scrollRatio * (barHeight - thumbHeight);

    this.scrollThumb.style.top = `${Math.max(0, thumbTop)}px`;
  }

  onDragStart(e) {
    e.preventDefault();
    this.isDragging = true;
    const startY = e.clientY;
    const startTop = parseFloat(this.scrollThumb.style.top || 0);

    this.scrollThumb.style.background = this.options.thumbHoverColor;

    const onMove = (e) => {
      if (!this.isDragging) return;

      const barHeight = this.scrollBar.clientHeight;
      const thumbHeight = this.scrollThumb.offsetHeight;
      const containerHeight = this.container.clientHeight;
      const contentHeight = this.scrollContent.scrollHeight;

      const deltaY = e.clientY - startY;
      let newTop = startTop + deltaY;
      newTop = Math.max(0, Math.min(newTop, barHeight - thumbHeight));

      this.scrollThumb.style.top = `${newTop}px`;

      const scrollRatio = newTop / (barHeight - thumbHeight);
      this.scrollContent.scrollTop = scrollRatio * (contentHeight - containerHeight);
    };

    const onEnd = () => {
      this.isDragging = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onEnd);
      this.scrollThumb.style.background = this.options.thumbColor;
      
      if (this.options.autoHide && !this.isVisible) {
        this.hideScrollBar();
      }
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
  }

  onBarClick(e) {
    if (e.target === this.scrollThumb) return;

    const barRect = this.scrollBar.getBoundingClientRect();
    const thumbHeight = this.scrollThumb.offsetHeight;
    const barHeight = this.scrollBar.clientHeight;
    const containerHeight = this.container.clientHeight;
    const contentHeight = this.scrollContent.scrollHeight;

    const clickY = e.clientY - barRect.top;
    let newTop = clickY - thumbHeight / 2;
    newTop = Math.max(0, Math.min(newTop, barHeight - thumbHeight));

    this.scrollThumb.style.top = `${newTop}px`;
    const scrollRatio = newTop / (barHeight - thumbHeight);
    this.scrollContent.scrollTop = scrollRatio * (contentHeight - containerHeight);
  }

  observeContentChanges() {
    if (!this.scrollContent) return;

    const observer = new MutationObserver(() => {
      this.updateThumbSize();
    });

    observer.observe(this.scrollContent, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true
    });

    this.contentObserver = observer;
  }

  // 滚动到指定位置
  scrollTo(top, behavior = 'smooth') {
    if (this.scrollContent) {
      this.scrollContent.scrollTo({
        top,
        behavior
      });
    }
  }

  // 滚动到顶部
  scrollToTop(behavior = 'smooth') {
    this.scrollTo(0, behavior);
  }

  // 滚动到底部
  scrollToBottom(behavior = 'smooth') {
    if (this.scrollContent) {
      this.scrollTo(this.scrollContent.scrollHeight, behavior);
    }
  }

  // 获取滚动容器
  getScrollContainer() {
    return this.scrollContent;
  }

  // 销毁实例
  destroy() {
    // 移除事件监听
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
    }

    // 断开 MutationObserver
    if (this.contentObserver) {
      this.contentObserver.disconnect();
    }
    
    // 恢复原始内容
    if (this.scrollContent && this.container) {
      try {
        const scrollTop = this.scrollContent.scrollTop;
        
        // 🔥 关键修改：移动节点而不是复制 innerHTML
        // 将 scrollContent 中的子节点移回容器
        while (this.scrollContent.firstChild) {
          this.container.appendChild(this.scrollContent.firstChild);
        }
        
        // 移除滚动条元素
        if (this.scrollBar && this.scrollBar.parentNode) {
          this.scrollBar.parentNode.removeChild(this.scrollBar);
        }
        
        // 恢复滚动位置
        this.container.scrollTop = scrollTop;
        
        // 清理样式
        this.container.style.position = '';
        this.container.style.overflow = '';
      } catch (error) {
        console.error('销毁自定义滚动条失败:', error);
      }
    }
  }
}
