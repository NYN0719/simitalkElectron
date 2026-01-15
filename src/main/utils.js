import { app, dialog, shell } from 'electron'
import path from 'path'
import fs from 'fs'
import https from 'https'
import { md5 } from 'js-md5'
import CryptoJS from 'crypto-js'
import { store } from './ele-store'
import { MESSAGETYPE, OBJECTTYPE } from './constant'
import { getI18nMainPath } from './utils/i18n'
import GroupUserManager from './SQLite/groupUserManager.ts'
import { notifyRenderer } from './ipcMain/ipcMainEvents.js'
const { spawn } = require('child_process');
import { resetSessionList } from './trayUtils'
const key = 'PRooC73BjLKokdQF'
/**
 * 生成签名
 * @param {object} params
 * @param {string} token
 * @param {string} timestamp
 * @returns {string}
 */
function generateSignature(params, token, timestamp) {

  // 移除值为空的参数
  const filteredParams = Object.keys(params)
    .filter(k => params[k] !== null && params[k] !== undefined && params[k] !== '')
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})

  // 参数按照字母顺序排序
  const sortedParams = Object.keys(filteredParams)
    .sort()
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})

  // 构建参数字符串
  let paramString = ''
  for (const key in sortedParams) {
    paramString += `${key}=${sortedParams[key]}&`
  }

  // 添加 token、timestamp 和 key
  // paramString += `${token}&${timestamp}&${key}`
  if (token) {
    paramString += `${token}&`
  }
  paramString += `${timestamp}&${key}`
  return md5(paramString)
}

const getHeader = (args, type) => {
  const timestamp = new Date().getTime()
  let Authorization = store.get(`state.token`) ? 'Bearer ' + store.get(`state.token`) : ''
  const headers = {
    timestamp,
    signature: generateSignature(args, Authorization, timestamp),
    Authorization,
  }

  if (type === 'api') {

    const appVersion = store.get(`appVersion`)
    headers['App-Version'] = appVersion ? appVersion : '2.5'
    headers['App-Type'] = 'pc'
  }

  return headers
}

const getRequestString = args => {
  if (args.hasOwnProperty('timestamp')) {
    delete args.timestamp;
  }

  if (args.hasOwnProperty('signature')) {
    delete args.signature;
  }

  if (args.hasOwnProperty('Authorization')) {
    delete args.Authorization;
  }
  const header = getHeader(args)
  const reData = {
    ...args,
    ...header,
  }
  return JSON.stringify(reData)
}

// AES 加密函数
function aesEncrypt(msgId, pass) {
  const theKey = displacementEncrypt(msgId)
  const keyWordArray = CryptoJS.enc.Utf8.parse(theKey);
  const iv = generateIV(msgId);
  const ivWordArray = CryptoJS.enc.Utf8.parse(iv);
  const plaintextWordArray = CryptoJS.enc.Utf8.parse(pass);

  // 执行加密操作
  const ciphertext = CryptoJS.AES.encrypt(plaintextWordArray, keyWordArray, {
    iv: ivWordArray,
    mode: CryptoJS.mode.CBC, // 必须指定模式
    padding: CryptoJS.pad.Pkcs7, // 使用 PKCS7 填充
  });

  // 将密文和 IV 拼接
  // const ivHex = ivWordArray.toString();
  const ciphertextWithIv = iv + ciphertext.toString();
  return [ciphertextWithIv];
}

// AES 解密函数
function aesDecrypt(msgId, pass) {
  // 提取 IV 和密文
  const ivHex = pass.slice(0, 16); // 8 字节 IV 对应的 16 个十六进制字符
  const ciphertext = pass.slice(16);

  if (msgId.includes('_forword')) {
    msgId = msgId.replace('_forword', '')
    if (msgId.includes('_')) {
      msgId = msgId.split('_')[0]
    }
  }

  const theKey = displacementEncrypt(msgId)
  const keyWordArray = CryptoJS.enc.Utf8.parse(theKey);
  const ivWordArray = CryptoJS.enc.Utf8.parse(ivHex);

  // 执行解密操作
  const bytes = CryptoJS.AES.decrypt(ciphertext, keyWordArray, {
    iv: ivWordArray,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });

  // 返回解密后的字符串
  return CryptoJS.enc.Utf8.stringify(bytes);
}
// 生成16字节IV
const generateIV = msgID => {
  const timestamp = new Date().getTime().toString();
  // 将 msgID 和时间戳拼接在一起
  const combined = msgID + timestamp;
  // 使用 SHA256 哈希函数对组合字符串进行哈希
  const hash = CryptoJS.SHA256(combined);
  // 取哈希的前 16 字节作为 IV
  const iv = CryptoJS.lib.WordArray.create(hash.words.slice(0, 2)).toString(); // 8 字节 IV
  return iv;
};

/**
 * 位移加密
 * 用于参数加密
 * @param {string} s
 * @returns {string}
 */
function displacementEncrypt(s) {
  let ss = ''
  let STR_AZ = 'aigmzp79Y6FOodkI4etj5XbfxGrRSHEZcAw0UDPn8LBhV1yqMuvKWsJlCN3T2Q'
  let k = s.length // 加密算法位移量
  for (let i = 0; i < s.length; i++) {
    const tempi = s.charAt(i)
    let index = 0
    for (let j = 0; j < STR_AZ.length; j++) {
      // 大于最大位后，从初的A取。形成循环
      if (tempi === STR_AZ.charAt(j)) {
        index = j + k
        if (index / STR_AZ.length >= 1) {
          index = index % STR_AZ.length
        }
        ss += STR_AZ.charAt(index)
      }
    }
    k--
  }
  return ss
}

//判断新的群成员中有没有自己
function isInGroup(item) {
  const userId = store.get(`state.userInfo.id`)
  //查询数组中是否有自己
  if (Number(item.objectType) === 1) {
    return item.messageBody.joinGroupMessage.beInviteUser.some(item => item.userId === userId)
  } else if (Number(item.objectType) === 0) {
    return item.messageBody.beInviteUser.some(item => item.userId === userId)
  }
}

export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function downloadFile(fileUrl) {
  return new Promise((resolve, reject) => {
    const userDataPath = app.getPath('userData');
    const downloadDir = path.join(userDataPath, 'downloadfile');

    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    const fileName = path.basename(fileUrl);
    const savePath = path.join(downloadDir, fileName);

    const file = fs.createWriteStream(savePath);
    const request = https.get(fileUrl, response => {
      response.pipe(file);

      file.on('finish', () => {
        file.close(() => {
          resolve(savePath);
        });
      });
    });

    request.on('error', err => {
      fs.unlink(savePath, () => { }); // Delete the file async
      dialog.showErrorBox('Download Error', `Failed to download file: ${err.message}`);
      reject(err); // Reject the promise with the error
    });
  });
}

function saveImageByBase64(base64Data) {
  return new Promise((resolve, reject) => {
    const userDataPath = app.getPath('userData');
    const downloadDir = path.join(userDataPath, 'downloadfile');

    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }
    const fileName = `${new Date().getTime()}.png`;
    const filePath = path.join(downloadDir, fileName);

    const base64Image = base64Data.split(';base64,').pop();
    fs.writeFile(filePath, base64Image, { encoding: 'base64' }, (err) => {
      if (err) {
        resolve({ success: false, message: err.message, filePath: null })
      } else {
        resolve({ success: true, message: 'Image saved successfully!', filePath: filePath })
      }
    });
  });

}

function openFile(event, filePath) {
  return new Promise((resolve, reject) => {
    try {
      let child;
      switch (process.platform) {
        case 'darwin': // macOS
          child = spawn('open', [filePath], { stdio: 'ignore', detached: true });
          break;
        case 'win32': // Windows
          child = spawn('cmd', ['/c', 'start', '', filePath], { stdio: 'ignore', detached: true });
          break;
        case 'linux': // Linux
          child = spawn('xdg-open', [filePath], { stdio: 'ignore', detached: true });
          break;
        default:
          reject(new Error(`Unsupported platform: ${process.platform}`));
          return;
      }

      child.on('error', (error) => {
        console.error('打开文件失败:', error);
        reject(new Error(`打开文件失败: ${error.message}`));
      });

      child.on('exit', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`打开文件失败`));
        }
      });

      child.unref();
    } catch (error) {
      reject(new Error(`打开文件失败: ${error.message}`));
    }
  });
}

async function resolveName(item, session) {
  const userInfo = store.get(`state.userInfo`);
  // 国内版撤回不能用item.userId 判断
  if (item.senderID == userInfo.id || item.sendUserId == userInfo.id || item.friendUserId == userInfo.id) {
    return getI18nMainPath('utils.usRemoveMsg');
  } else if (session.thirdType === 0) {
    return getI18nMainPath('utils.otherRemoveMsg');
  } else if (session.thirdType === 1) {
    const groupUser = await GroupUserManager.getUserByGroupIdAndUserIds(session.thirdID, [item.senderID]);
    if (groupUser && groupUser.length > 0) {
      return `[${groupUser[0].userMarkName || groupUser[0].userGroupNick || groupUser[0].userNick}${getI18nMainPath('utils.removeChat')}]`
    } else {
      return getI18nMainPath('utils.removeMsg');
    }
  }
}

async function getSessionContent(item, session) {
  let type = item.msgType
  if (type === undefined) {
    type = item.messageType
  }
  switch (type) {
    case MESSAGETYPE.TEXT:
      return item.msgContent
    case MESSAGETYPE.CHANGEDGROUPNAME:
      return item.msgContent
    case MESSAGETYPE.IMAGE:
      return getI18nMainPath('utils.image')
    case MESSAGETYPE.VOICE:
      return getI18nMainPath('utils.voice')
    case MESSAGETYPE.RED_PACKET:
      return getI18nMainPath('utils.redbox')
    case MESSAGETYPE.FILE:
      return getI18nMainPath('utils.file')
    case MESSAGETYPE.ADDGROUP:
      return getI18nMainPath('utils.newUser')
    case MESSAGETYPE.CARD:
      return getI18nMainPath('utils.card')
    case MESSAGETYPE.EXITGROUP:
      return getI18nMainPath('utils.userOutGroup')
    case MESSAGETYPE.REVOKE:
    case MESSAGETYPE.REVOKE_MANAGER:
      const content = await resolveName(item, session)
      return content
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      return getI18nMainPath('utils.announcement')
    case MESSAGETYPE.VIDEO:
      return getI18nMainPath('utils.audio')
    case MESSAGETYPE.PIN_MESSAGE:
      // 置顶消息提示：直接返回消息内容
      return item.msgContent || getI18nMainPath('utils.newMsg')
    case 18:
      return getI18nMainPath('utils.breakCall')
    case 14:
      try {
        const msgContent = JSON.parse(item.msgContent)
        if (msgContent.outGroupMessage) {
          return getI18nMainPath('utils.kickout')
        }
        return getI18nMainPath('utils.voiceCall')
      } catch (e) {
        return getI18nMainPath('utils.voiceCall')
      }
    case MESSAGETYPE.CHANGEDBAN:
      return getI18nMainPath('utils.changePermissions')
    case MESSAGETYPE.GROUPAVATAR:
      return getI18nMainPath('utils.changeGroupAvatar')
    case MESSAGETYPE.QUOTE:
      return getI18nMainPath('utils.quoteMsg')
    case MESSAGETYPE.ARTICLE:
      return getI18nMainPath('utils.article')
    case MESSAGETYPE.FORWARD:
      return getI18nMainPath('utils.forward')
    case MESSAGETYPE.OUTLINK:
      return getI18nMainPath('utils.outLink')
    case MESSAGETYPE.CALL:
      return getI18nMainPath('utils.voiceCall')
    case MESSAGETYPE.SYSTEM_FORWARD:
      return getI18nMainPath('utils.systemForward')
    case MESSAGETYPE.BANADMIN:
      if (!item.msgContent) return getI18nMainPath("utils.newMsg");
      const msgContent = JSON.parse(item.msgContent)
      if (msgContent?.type == 1) {
        return getI18nMainPath('utils.addDupty')
      } else {
        return getI18nMainPath('utils.removeDupty')
      }
      break
    case MESSAGETYPE.USERMUTE:
      try {
        if (item.msgContent) {
          let msgContent = JSON.parse(item.msgContent)
          // 自己被禁言，或者取消禁言
          if (msgContent.groupName) {
            if (msgContent?.userWordsState == 1) {
              return getI18nMainPath('utils.muteMyself')
            } else {
              return getI18nMainPath('utils.unmuteMyself')
            }
          } else {
            // 禁言别人
            if (msgContent?.status == 1) {
              return getI18nMainPath('utils.muteOther')
            } else {
              return getI18nMainPath('utils.unmuteOther')
            }
          }
        }
      } catch (error) {
        console.log('error', error)
      }
      break
    case MESSAGETYPE.TRANSFER_OWNER:
      try {
        if (item.msgContent) {
          const msgContent = JSON.parse(item.msgContent)
          const userNick = msgContent?.messageBody?.userNick || msgContent?.userNick || ''
          return getI18nMainPath('utils.becameGroupOwner', { user: userNick })
        }
      } catch (error) {
        console.log('TRANSFER_OWNER parse error', error)
      }
      return getI18nMainPath('utils.newMsg')
    default:
      return getI18nMainPath('utils.newMsg')
  }
}

export function closeOtherWindow() {
  const { BrowserWindow } = require("electron");
  // 获取所有窗口，找到主窗口（通常是第一个创建的窗口，或者URL包含home的窗口）
  const allWindows = BrowserWindow.getAllWindows();
  // 关闭所有其他窗口
  allWindows.forEach((win) => {
    const url = win.webContents.getURL();
    if (!url.includes("login")) {
      win.close();
    }
  });
  resetSessionList();
}
export { getRequestString, aesEncrypt, aesDecrypt, isInGroup, downloadFile, saveImageByBase64, openFile, getHeader, getSessionContent }
