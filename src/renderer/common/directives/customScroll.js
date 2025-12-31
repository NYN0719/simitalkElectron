/**
 * 自定义滚动条 Vue 指令
 * 使用方式:
 * 
 * 1. 全局注册 (在 main.js):
 * import customScroll from '@/common/directives/customScroll'
 * app.directive('custom-scroll', customScroll)
 * 
 * 2. 局部使用:
 * import customScroll from '@/common/directives/customScroll'
 * export default {
 *   directives: { customScroll }
 * }
 * 
 * 3. 模板使用:
 * <div v-custom-scroll>内容...</div>
 * <div v-custom-scroll="{ thumbColor: 'red' }">内容...</div>
 */

import { CustomScrollbar } from '@/utils/customScrollbar'

const customScrollDirective = {
  mounted(el, binding) {
    // 使用 requestAnimationFrame 确保 DOM 完全渲染
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // 检查元素是否在 DOM 中并且有父节点
        if (!el.parentNode || !document.body.contains(el)) {
          console.warn('自定义滚动条: 元素未完全挂载到 DOM');
          return;
        }
        
        // 检查元素是否有尺寸（已渲染）
        if (el.offsetHeight === 0 || el.offsetWidth === 0) {
          console.warn('自定义滚动条: 元素尚未渲染完成');
          // 再次尝试
          setTimeout(() => {
            if (el.parentNode && el.offsetHeight > 0) {
              initScrollbar(el, binding);
            }
          }, 100);
          return;
        }
        console.log('初始化自定义滚动条指令',el,binding);
        initScrollbar(el, binding);
      });
    });
  },

  updated(el) {
    // 内容更新时，重新计算滚动条尺寸
    if (el._customScrollbar) {
      requestAnimationFrame(() => {
        el._customScrollbar?.updateThumbSize();
      });
    }
  },

  unmounted(el) {
    // 组件卸载时销毁实例
    if (el._customScrollbar) {
      el._customScrollbar.destroy();
      el._customScrollbar = null;
    }
  }
}

// 初始化滚动条的辅助函数
function initScrollbar(el, binding) {
  try {
    // 获取配置选项
    const options = binding.value || {};
    
    // 创建自定义滚动条实例
    const scrollbarInstance = new CustomScrollbar(el, options);
    
    // 将实例保存到 DOM 元素上，便于后续访问
    el._customScrollbar = scrollbarInstance;
  } catch (error) {
    console.error('初始化自定义滚动条失败:', error);
  }
}

export default customScrollDirective

// 导出指令配置（用于全局注册）
export const setupCustomScrollDirective = (app) => {
  app.directive('custom-scroll', customScrollDirective)
}
