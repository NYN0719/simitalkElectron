const { Readability } = require('@mozilla/readability');
const jsdom = require("jsdom");
const {JSDOM} = jsdom;
const { BrowserWindow } = require('electron');

/**
 * 使用 Electron BrowserWindow 获取渲染后的 HTML
 * @param {string} url - 目标URL
 * @param {number} waitTime - 等待 JS 执行的时间(毫秒)
 * @returns {Promise<string>} 渲染后的完整 HTML
 */
async function fetchRenderedHtml(url, waitTime = 2000) {
  return new Promise((resolve, reject) => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: {
        offscreen: true,
        nodeIntegration: false,
        contextIsolation: true,
      }
    });

    // 设置 User-Agent
    win.webContents.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36');

    const timeout = setTimeout(() => {
      win.close();
      reject(new Error('页面加载超时'));
    }, 30000); // 30秒超时

    win.webContents.on('did-finish-load', async () => {
      // 等待额外时间确保 JS 执行完毕
      setTimeout(async () => {
        try {
          const html = await win.webContents.executeJavaScript('document.documentElement.outerHTML');
          clearTimeout(timeout);
          win.close();
          resolve(html);
        } catch (err) {
          clearTimeout(timeout);
          win.close();
          reject(err);
        }
      }, waitTime);
    });

    win.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      clearTimeout(timeout);
      win.close();
      reject(new Error(`页面加载失败: ${errorDescription}`));
    });

    win.loadURL(url);
  });
}

/**
 * 通用文章内容提取函数
 * @param {string} url - 目标文章URL
 * @returns {object} 包含标题、正文、文本内容、图片链接等信息的对象
 */
export default async function extractArticleContent(url) {
  try {
    // 1. 使用 BrowserWindow 获取渲染后的 HTML
    const html = await fetchRenderedHtml(url);

    // 2. 将HTML转换为Readability可解析的DOM
    const dom = new JSDOM(html, {
      url: url // 设置基准URL，用于处理相对路径的图片链接
    });

    // 3. 使用Readability解析文章
    const reader = new Readability(dom.window.document,{
      keepClasses:true
    });
    const article = reader.parse();

    // 4. 返回结构化的文章数据（如果没有解析到内容，article可能为null）
    if (!article) {
      throw new Error('无法从页面中提取到文章内容');
    }

    // 4. 从文章正文HTML中提取所有图片链接
    // 使用另一个JSDOM实例来解析提取到的article.content
    const contentDom = new JSDOM(article.content, { url });
    const imgElements = contentDom.window.document.querySelectorAll('img');
    const imageUrls = Array.from(imgElements)
      .map(img => img.src)
      .filter(src => src && !src.startsWith('data:')); // 过滤掉可能的数据URI内嵌图片

    if(imageUrls.length == 0){
      const icon = contentDom.window.document.querySelector('link[rel="icon"]')
      if(icon){
        imageUrls.push(icon.href)
      }
    }


    // 从article对象中提取你需要的字段
    return {
      title: article.title,
      content: article.content, // 带HTML标签的正文
      textContent: article.textContent, // 纯文本正文
      excerpt: article.excerpt,
      byline: article.byline,
      length: article.length,
      // 可以进一步从article.content中提取所有图片链接
      siteName: article.siteName,
      imageUrls: imageUrls,          // 新增：提取到的所有图片链接数组
    };
  } catch (error) {
    console.error(`解析URL失败 [${url}]:`, error.message);
    // 在这里可以根据错误类型决定是抛出错误、返回null还是记录日志
    throw error; // 或 return null;
  }
}

// 使用示例
// (async () => {
//   // const url = 'https://www.cls.cn/detail/2251523';
//   const url = 'https://www.panewslab.com/zh/articles/a3d91b8c-aeb8-407d-9ae4-41267d2962f3';
//   const articleData = await extractArticleContent(url);
//   console.log('文章标题:', articleData.title);
//   console.log('纯文本预览:', articleData.textContent.slice(0, 200) + '...');
//   console.log('文章字数:', articleData.length);
//   console.log('图片:', articleData.imageUrls);
// })();