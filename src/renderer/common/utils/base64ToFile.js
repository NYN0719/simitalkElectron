 // 将 base64 字符串转换为文件对象
function base64ToFile(base64String, fileName) {
  // 截取 base64 字符串中逗号后面的部分（不含逗号）
  const base64Data = base64String.split(',')[1];
  const byteCharacters = atou(base64Data); // 使用自定义的 atou 函数（详见下方）

  // 创建一个 Uint8Array 来存储转换后的字符
  const byteArray = new Uint8Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteArray[i] = byteCharacters.charCodeAt(i);
  }

  // 将 Uint8Array 转换为 Blob 对象
  const blob = new Blob([byteArray], { type: 'application/octet-stream' });

  // 创建一个 File 对象并返回
  const file = new File([blob], fileName, { type: blob.type });
  return file;
}

// 自定义的 atou 函数，将 base64 字符串转换为普通字符串
function atou(base64String) {
  const binary = window.atob(base64String);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return String.fromCharCode.apply(null, bytes);
}

export default base64ToFile;