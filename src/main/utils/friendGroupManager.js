/**
 * 主进程中的好友和群组管理工具
 */

import { notifyRenderer } from '../ipcMain/ipcMainEvents';

/**
 * 通知渲染进程刷新好友列表和群组列表
 * 这是主进程版本的 getFriendListAndGroupList 替代方案
 */
export function refreshFriendListAndGroupList() {
  try {
    // 通过 IPC 通知渲染进程执行刷新操作
    notifyRenderer('refresh-friend-group-list', {});
    console.log('已通知渲染进程刷新好友和群组列表');
  } catch (error) {
    console.error('通知渲染进程刷新好友群组列表失败:', error);
  }
}

let refreshGroupTimer = null;
export function refreshGroupList(){
  if (refreshGroupTimer) {
    clearTimeout(refreshGroupTimer);
  }
  
  refreshGroupTimer = setTimeout(() => {
    try {
      // 通过 IPC 通知渲染进程执行刷新操作
      notifyRenderer('refresh-group-list', {});
      console.log('已通知渲染进程刷新群组列表');
    } catch (error) {
      console.error('通知渲染进程刷新群组列表失败:', error);
    } finally {
      refreshGroupTimer = null;
    }
  }, 200);
}

/**
 * 批量通知渲染进程刷新（防止频繁调用）
 */
let refreshTimer = null;
export function debouncedRefreshFriendListAndGroupList(delay = 1000) {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }
  
  refreshTimer = setTimeout(() => {
    refreshFriendListAndGroupList();
    refreshTimer = null;
  }, delay);
}