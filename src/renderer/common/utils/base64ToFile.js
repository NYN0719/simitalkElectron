// 将 base64 字符串转换为文件对象
function base64ToFile(base64Data, filename) {
  // 匹配常见的图片格式前缀
  const base64PrefixRegex = /^data:image\/(png|jpeg|jpg|gif|webp);base64,/;
  const matches = base64Data.match(base64PrefixRegex);
  
  if (!matches) {
    throw new Error('不支持的图片格式');
  }

  const imageType = matches[1];
  const base64Str = base64Data.replace(base64PrefixRegex, '');

  // 将 Base64 字符串解码为二进制字符串
  const binaryStr = atob(base64Str);
  const len = binaryStr.length;
  const uint8Array = new Uint8Array(len);

  // 将二进制字符串转化为 Uint8Array
  for (let i = 0; i < len; i++) {
      uint8Array[i] = binaryStr.charCodeAt(i);
  }

  // 创建 Blob 对象
  const blob = new Blob([uint8Array], { type: `image/${imageType}` });

  // 创建 File 对象
  const file = new File([blob], filename, { type: `image/${imageType}` });

  return file;
}
export default base64ToFile;