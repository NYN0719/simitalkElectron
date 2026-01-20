/**
 * 置顶消息内容格式化工具
 * 用于将不同类型的消息内容格式化为可读的文本
 */

// 消息类型格式化配置
// 注意：判断顺序很重要！某些类型需要优先判断
const MESSAGE_TYPE_FORMATTERS = [
  {
    name: '合并转发消息',
    // 必须先判断，因为是数组结构
    check: (parsed) => Array.isArray(parsed) && parsed.length > 0 && parsed[0].messageType !== undefined,
    format: () => '[聊天记录]'
  },
  {
    name: '引用消息',
    check: (parsed) => parsed.text !== undefined,
    format: (parsed) => parsed.text
  },
  {
    name: '外部转发',
    check: (parsed) => parsed.type && parsed.content && parsed.logo,
    format: () => '[外部转发]'
  },
  {
    name: '社区文章',
    check: (parsed) => parsed.messageType === 69 || parsed.type === 'article' || parsed.articleId,
    format: () => '[社区文章]'
  },
  {
    name: '官方公告',
    check: (parsed) => Array.isArray(parsed.images) && (parsed.title || parsed.mainBody),
    format: () => '[官方公告]'
  },
  {
    name: '合并转发消息（备用判断）',
    check: (parsed) => parsed.forwardType || parsed.messageList || (parsed.title && parsed.abstractList),
    format: () => '[聊天记录]'
  },
  {
    name: '名片消息',
    check: (parsed) => parsed.cardID || parsed.cardNick,
    format: () => '[名片]'
  },
  {
    name: '视频消息',
    // 必须在文件和图片之前判断
    check: (parsed) => parsed.videoImageUrl || parsed.videoUrl || parsed.videoImage,
    format: () => '[视频]'
  },
  {
    name: '语音消息',
    // 必须在文件和图片之前判断
    check: (parsed) =>
      parsed.voiceUrl ||
      parsed.voiceURL ||
      parsed.voiceTime ||
      parsed.voiceTimeL ||
      parsed.duration ||
      parsed.Voice ||
      parsed.VoiceTime,
    format: () => '[语音]'
  },
  {
    name: '文件消息',
    // 必须在图片之前判断，因为文件也可能有 localUrl
    check: (parsed) => parsed.fileName || parsed.fileUrl || parsed.fileSuffix,
    format: () => '[文件]'
  },
  {
    name: '图片消息',
    check: (parsed) => parsed.imageUrl || parsed.localUrl,
    format: () => '[图片]'
  },
];

/**
 * 格式化置顶消息内容
 * @param {string} messageContent - 消息内容（可能是 JSON 字符串）
 * @returns {string} 格式化后的消息内容
 */
export const formatPinnedMessageContent = (messageContent) => {
  if (!messageContent) return '';
  
  try {
    let parsed = messageContent;

    if (typeof messageContent === 'string') {
      const trimmed = messageContent.trim();
      const isJsonLike = trimmed.startsWith('{') || trimmed.startsWith('[');
      if (!isJsonLike) {
        return messageContent;
      }
      try {
        parsed = JSON.parse(messageContent);
      } catch (error) {
        // 尝试解析双层 JSON 字符串
        try {
          parsed = JSON.parse(JSON.parse(messageContent));
        } catch (nestedError) {
          return messageContent;
        }
      }
    }
    
    // 遍历所有格式化器，找到第一个匹配的
  for (const formatter of MESSAGE_TYPE_FORMATTERS) {
    if (formatter.check(parsed)) {
      return formatter.format(parsed);
    }
  }
    
    // 如果没有匹配的格式化器，返回原内容
    return typeof messageContent === 'string' ? messageContent : JSON.stringify(messageContent);
  } catch (e) {
    // 不是 JSON 格式，直接返回原文本
    return messageContent;
  }
};
