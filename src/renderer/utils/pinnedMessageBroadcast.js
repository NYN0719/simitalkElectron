/**
 * 置顶消息广播工具
 * 用于在操作置顶消息后，通知所有窗口刷新置顶消息列表
 */

/**
 * 广播置顶消息刷新事件到所有窗口
 * @param {string|number} groupId - 群组ID
 * @param {number} delay - 延迟时间（毫秒），默认1000ms，给服务端一点时间更新数据
 */
export const broadcastPinnedMessagesRefresh = async (groupId, delay = 1000) => {
  const { ipcRenderer } = window.electron;
  
  // 延迟一段时间，确保服务端数据已更新
  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  
  // 广播置顶消息刷新事件到所有窗口
  ipcRenderer.send('refresh-pinned-messages', { groupId });
};
