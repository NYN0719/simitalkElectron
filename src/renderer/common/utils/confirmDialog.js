import { ref, h } from 'vue';
import { ElMessageBox, ElCheckbox } from 'element-plus';
import useI18nPath from "@/hook/useI18n";
const { getI18nPath } = useI18nPath('message.renderer.utils.confirmDialog');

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
    message = getI18nPath('showConfirmWithCheckboxTitle'),
    checkboxText = getI18nPath('showConfirmWithCheckboxCheckboxText'),
    checkboxDefault = true,
    confirmText = getI18nPath('confirm'),
    cancelText = getI18nPath('cancel'),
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
        style: 'display:flex;flex-direction:column;align-items:center;width:100%;max-width:400px;' 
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
    ? getI18nPath('showDeleteContactsConfirmMessageBatch', { count })
    : getI18nPath('showDeleteContactsConfirmMessage');
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: getI18nPath('showDeleteContactsConfirmCheckboxText'),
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
    ? getI18nPath('showDeleteFriendConfirmMessage', { friendName })
    : getI18nPath('showDeleteFriendConfirmMessage');
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: getI18nPath('showDeleteFriendConfirmCheckboxText'),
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
    ? getI18nPath('showExitGroupConfirmMessage', { groupName })
    : getI18nPath('showExitGroupConfirmMessage');
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: getI18nPath('showExitGroupConfirmCheckboxText'),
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
    ? getI18nPath('showDissolveGroupConfirmMessage', { groupName })
    : getI18nPath('showDissolveGroupConfirmMessage');
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: getI18nPath('showDissolveGroupConfirmCheckboxText'),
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
    ? getI18nPath('showDeleteSessionConfirmMessageWithName', { sessionName })
    : getI18nPath('showDeleteSessionConfirmMessage');
    
  return showConfirmWithCheckbox({
    message: message,
    checkboxText: getI18nPath('showDeleteSessionConfirmCheckboxText'),
    checkboxDefault: true
  });
}

/**
 * 简化版本：删除标签确认对话框
 * @param {string} tagName 标签名称（可选）
 * @returns {Promise<{confirmed: boolean}>}
 */
export async function showDeleteTagConfirm(tagName = '') {
  const message = tagName 
    ? getI18nPath('showDeleteTagConfirmMessageWithName', { tagName })
    : getI18nPath('showDeleteTagConfirmMessage');
    
  return showSimpleConfirm({
    message: message,
    confirmButtonText: getI18nPath('confirm'),
    cancelButtonText: getI18nPath('cancel')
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
      confirmButtonText: options.confirmButtonText || getI18nPath('confirm'),
      cancelButtonText: options.cancelButtonText || getI18nPath('cancel'),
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
