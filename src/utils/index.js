
// 处理文本中的链接
export const processTextWithLinks = (text) => {
    if (!text) return text
    
    const urlRegex = /(https?:\/\/[^\s]+|ftp:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/g
    
    return text.replace(urlRegex, (url) => {
        let fullUrl = url
        if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('ftp://')) {
            fullUrl = 'https://' + url
        }
        
        return `<a href="${fullUrl}" target="_blank" rel="noopener noreferrer" class="text-link">${url}</a>`
    })
}

// 社区信息处理函数
export const formatMemberCount = (count,t) => {
    const num = Number(count || 0)
    if (num >= 10000) {
        const wan = Math.floor(num / 10000)
        const remainder = Math.floor((num % 10000) / 1000)
        if (remainder > 0) {
            return `${wan}.${remainder}${t('homeView.message.tenThousand')}`
        }
        return `${wan}${t('homeView.message.tenThousand')}`
    }
    return num.toString()
}
