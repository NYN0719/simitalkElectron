const { Readability } = require('@mozilla/readability');
const jsdom = require("jsdom");
const {JSDOM} = jsdom;
const axios = require('axios');

/**
 * 通用文章内容提取函数
 * @param {string} url - 目标文章URL
 * @returns {object} 包含标题、正文、文本内容、图片链接等信息的对象
 */
export default async function extractArticleContent(url) {
  try {
    // 1. 获取HTML
    const { data: html } = await axios.get(url, {
      headers: {
        "Cookie": "_ga=GA1.1.1592371441.1741680222; csrftoken=9e4c2fc52c2b8f7e08c071f9c9f9fe56; _S_WIN_WH=1920_911; _S_DPR=1; _S_IPAD=0; ttwid=1%7C_O0DnKzRE02ihzedLu-fSEDtskH2Fc-6GpaFqkUSY9E%7C1747190896%7Ca068e8ee6b9760fad0c86ee557d79d74408e6f3e90cb9004c80fe865b9101ab0; tt_webid=7481211542181447205; local_city_cache=%E5%8C%97%E4%BA%AC; s_v_web_id=verify_mi6vlmk8_jiFde2wB_BqQT_4M1z_BLNp_Vy3P1hxXoN0j; gfkadpd=24,6457; _ga_QEHZPBE5HH=GS2.1.s1764239066$o11$g1$t1764239078$j48$l0$h0; tt_scid=55X0U6cuUaX-c3p8naljPnPfSdHo2OD0--ZPX6.DgQwhkACTJyglmhmiwoAmJ1Af49c6",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
    }
    });

    // 2. 将HTML转换为Readability可解析的DOM
    const dom = new JSDOM(html, {
      url: url // 设置基准URL，用于处理相对路径的图片链接
    });

    // 3. 使用Readability解析文章
    const reader = new Readability(dom.window.document);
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