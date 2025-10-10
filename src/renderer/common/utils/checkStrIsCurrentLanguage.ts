/**
 * 检查字符串是否为指定语言（中文简体、英文或中文繁体）
 * 会先过滤掉所有空格、标点符号和特殊字符，然后检查字符比例
 * 如果非当前语言字符超过50%，则认定为非当前语言
 * @param str 要检查的字符串
 * @returns 是否为当前语言设置对应的语言字符
 */
export function checkStrIsCurrentLanguage(str: string): boolean {
    if(!str||typeof str !== 'string') return true
    // 获取当前语言设置
    const language = localStorage.getItem('language')
    
    // 过滤掉所有空格、标点符号和特殊字符，只保留字母和中文字符
    const filteredStr = str.replace(/[^\u4e00-\u9fa5a-zA-Z]/g, '')
    
    // 如果过滤后字符串为空，返回true
    if (!filteredStr) {
        return true
    }
  
    // 根据当前语言设置计算字符比例
    switch (language) {
        case 'zh_CN':
        case 'zh_TW': {
            // 计算中文字符数量
            const chineseChars = filteredStr.match(/[\u4e00-\u9fa5]/g)?.length || 0
            // 计算总字符数
            const totalChars = filteredStr.length
            // 如果中文字符占比大于等于50%，则认为是中文
            return chineseChars / totalChars >= 0.5
        }
        case 'en_US': {
            // 计算英文字符数量
            const englishChars = filteredStr.match(/[a-zA-Z]/g)?.length || 0
            // 计算总字符数
            const totalChars = filteredStr.length
            // 如果英文字符占比大于等于50%，则认为是英文
            return englishChars / totalChars >= 0.5
        }
        case 'ru': {
            // 计算俄文字符数量
            const russianChars = filteredStr.match(/[а-яА-Я]/g)?.length || 0
            // 计算总字符数
            const totalChars = filteredStr.length
            // 如果俄文字符占比大于等于50%，则认为是俄文
            return russianChars / totalChars >= 0.5
        }
        default:
            return false
    }
}
