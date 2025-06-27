/**
 * 检查字符串是否为指定语言（中文简体、英文或中文繁体）
 * 会先过滤掉所有空格、标点符号和特殊字符，然后检查剩余字符
 * @param str 要检查的字符串
 * @returns 是否为当前语言设置对应的语言字符
 */
export function checkStrIsCurrentLanguage(str: string): boolean {
    // 获取当前语言设置
    const language = localStorage.getItem('language')
    
    // 过滤掉所有空格、标点符号和特殊字符，只保留字母和中文字符
    const filteredStr = str.replace(/[^\u4e00-\u9fa5a-zA-Z]/g, '')
    
    // 如果过滤后字符串为空，返回true
    if (!filteredStr) {
        return true
    }

    // 根据当前语言设置判断字符类型
    switch (language) {
        case 'zh-CN':
        case 'zh-TW':
            // 检查是否包含中文字符
            return /^[\u4e00-\u9fa5]+$/.test(filteredStr)
        case 'en-US':
            // 检查是否只包含英文字母
            return /^[a-zA-Z]+$/.test(filteredStr)
        default:
            return false
    }
}