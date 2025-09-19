import { ref, h } from 'vue';
import { ElMessageBox, ElCheckbox } from 'element-plus';

/**
 * 创建带圆形复选框的确认对话框
 * @param {Object} options 配置选项
 * @param {string} options.title 对话框标题
 * @param {string} options.message 确认消息文本
 * @param {string} options.checkboxText 复选框文本
 * @param {boolean} options.checkboxDefault 复选框默认值，默认为true
 * @param {string} options.confirmText 确认按钮文本，默认为"确定"
 * @param {string} options.cancelText 取消按钮文本，默认为"取消"
 * @param {string} options.customClass 自定义CSS类名，默认为"group-name-confirm-dialogFriendList"
 * @returns {Promise<{confirmed: boolean, checkboxValue: boolean}>} 返回确认结果和复选框状态
 */
export function showConfirmWithCheckbox(options = {}) {
  const {
    title = '',
    message = '您确定要执行此操作吗？',
    checkboxText = '清理聊天记录同时删除本地图片/视频/文件',
    checkboxDefault = true,
    confirmText = '确定',
    cancelText = '取消',
    customClass = 'group-name-confirm-dialogFriendList'
  } = options;

  const checkboxState = ref(checkboxDefault);

  return new Promise((resolve, reject) => {
    ElMessageBox.confirm('', title || message, {
      confirmButtonText: confirmText,
      cancelButtonText: cancelText,
      showClose: false,
      center: true,
      customClass: customClass,
      lockScroll: false,
      modal: true,
      distinguishCancelAndClose: true,
      dangerouslyUseHTMLString: false,
      message: () => h('div', { 
        style: 'display:flex;flex-direction:column;align-items:flex-start;width:100%;max-width:400px;' 
      }, [
        // 如果有标题和消息都存在，显示消息文本
        title && message && title !== message ? h('div', { 
          style: 'margin-bottom:15px;line-height:1.5;word-wrap:break-word;text-align:center;width:100%;' 
        }, message) : null,
        // 复选框
        h(ElCheckbox, { 
          modelValue: checkboxState.value, 
          'onUpdate:modelValue': (val) => (checkboxState.value = val),
          style: '--el-checkbox-border-radius: 50%;'
        }, () => h('span', { 
          style: 'line-height:1.5;word-wrap:break-word;white-space:normal;' 
        }, checkboxText))
      ].filter(Boolean)) // 过滤掉null值
    }).then(() => {
      resolve({
        confirmed: true,
        checkboxValue: checkboxState.value
      });
    }).catch(() => {
      resolve({
        confirmed: false,
        checkboxValue: checkboxState.value
      });
    });
  });
}

/**
 * 简化版本：删除联系人确认对话框
 * @param {number} count 要删除的联系人数量
 * @returns {Promise<{confirmed: boolean, checkboxValue: boolean}>}
 */
export function showDeleteContactsConfirm(count = 1) {
  const message = count > 1 
    ? `确定要删除选中的 ${count} 个联系人吗？此操作不可恢复！`
    : '确定要删除此联系人吗？此操作不可恢复！';
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: '清理聊天记录同时删除本地图片/视频/文件',
    checkboxDefault: true
  });
}

/**
 * 简化版本：删除好友确认对话框
 * @param {string} friendName 好友名称（可选）
 * @returns {Promise<{confirmed: boolean, checkboxValue: boolean}>}
 */
export function showDeleteFriendConfirm(friendName = '') {
  const message = friendName 
    ? `您确定删除好友"${friendName}"吗？`
    : '您确定删除好友吗？';
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: '清理聊天记录同时删除本地图片/视频/文件',
    checkboxDefault: true
  });
}

/**
 * 简化版本：退出群组确认对话框
 * @param {string} groupName 群组名称（可选）
 * @returns {Promise<{confirmed: boolean, checkboxValue: boolean}>}
 */
export function showExitGroupConfirm(groupName = '') {
  const message = groupName 
    ? `您确定要退出群组"${groupName}"吗？`
    : '您确定要退出群组吗？';
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: '清理聊天记录同时删除本地图片/视频/文件',
    checkboxDefault: true
  });
}

/**
 * 简化版本：解散群组确认对话框
 * @param {string} groupName 群组名称（可选）
 * @returns {Promise<{confirmed: boolean, checkboxValue: boolean}>}
 */
export function showDissolveGroupConfirm(groupName = '') {
  const message = groupName 
    ? `您确定要解散群组"${groupName}"吗？`
    : '您确定要解散群组吗？';
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: '清理聊天记录同时删除本地图片/视频/文件',
    checkboxDefault: true
  });
}

/**
 * 简化版本：删除会话确认对话框
 * @param {string} sessionName 会话名称（可选）
 * @returns {Promise<{confirmed: boolean, checkboxValue: boolean}>}
 */
export function showDeleteSessionConfirm(sessionName = '') {
  const message = sessionName 
    ? `确定要删除与"${sessionName}"的会话吗？`
    : '是否删除这条对话？';
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: '清理聊天记录同时删除本地图片/视频/文件',
    checkboxDefault: true
  });
}

/**
 * 通用方法：只有确认按钮的简单对话框
 * @param {Object} options 配置选项
 * @returns {Promise<{confirmed: boolean}>}
 */
export async function showSimpleConfirm(options) {
  try {
    await ElMessageBox.confirm(options.message || '', options.title || '', {
      confirmButtonText: options.confirmButtonText || "确定",
      cancelButtonText: options.cancelButtonText || "取消",
      showClose: options.showClose !== undefined ? options.showClose : false,
      center: options.center !== undefined ? options.center : true,
      customClass: options.customClass || "group-name-confirm-dialogFriendList",
      lockScroll: options.lockScroll !== undefined ? options.lockScroll : false,
      modal: options.modal !== undefined ? options.modal : true,
      distinguishCancelAndClose: options.distinguishCancelAndClose !== undefined ? options.distinguishCancelAndClose : true,
      dangerouslyUseHTMLString: options.dangerouslyUseHTMLString !== undefined ? options.dangerouslyUseHTMLString : false,
      showCancelButton: options.showCancelButton !== undefined ? options.showCancelButton : true,
    });
    return { confirmed: true };
  } catch (error) {
    return { confirmed: false, error };
  }
}
