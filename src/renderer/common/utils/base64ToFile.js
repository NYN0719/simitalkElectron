 // 将 base64 字符串转换为文件对象
function base64ToFile(base64Data, filename) {
  console.log('base64Data',base64Data);
  // 去掉 URL 前缀并解码 Base64 数据
  const base64Prefix = 'data:image/png;base64,';
  const base64Str = base64Data.replace(base64Prefix, '');

  // 将 Base64 字符串解码为二进制字符串
  const binaryStr = atob(base64Str);
  const len = binaryStr.length;
  const uint8Array = new Uint8Array(len);

  // 将二进制字符串转化为 Uint8Array
  for (let i = 0; i < len; i++) {
      uint8Array[i] = binaryStr.charCodeAt(i);
  }

  // 创建 Blob 对象
  const blob = new Blob([uint8Array], { type: 'image/png' });

  // 创建 File 对象
  const file = new File([blob], filename, { type: 'image/png' });

  return file;
}
export default base64ToFile;