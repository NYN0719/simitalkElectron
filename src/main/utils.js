import { app, dialog, shell } from 'electron'
import path from 'path'
import fs from 'fs'
import { exec } from 'child_process';
import https from 'https'
import { md5 } from 'js-md5'
import CryptoJS from 'crypto-js'
import { store } from './ele-store'
import { MESSAGETYPE, OBJECTTYPE } from './constant'
import { getGroupUserByGroupIdAndUserIdFromTable } from './SQLite/groupUserManager'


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
  let command;

  switch (process.platform) {
    case 'darwin': // macOS
      command = `open "${filePath}"`;
      break;
    case 'win32': // Windows
      command = `start "" "${filePath}"`;
      break;
    case 'linux': // Linux
      command = `xdg-open "${filePath}"`;
      break;
    default:
      console.error('Unsupported platform:', process.platform);
      return;
  }

  exec(command, (err) => {
    if (err) {
      console.error('Error opening file:', err);
    }
  });
}

async function resolveName(item, session) {
  const userInfo = store.get(`state.userInfo`);
  // console.log('resolvesession', session)
  if (item.senderID == userInfo.id) {
    return '[你撤回了一条消息]'
  } else if (session.thirdType === 0) {
    return '[对方撤回了一条消息]'
  } else if (session.thirdType === 1) {
    const groupUser = await getGroupUserByGroupIdAndUserIdFromTable(item.senderID, session.thirdID)
    // console.log('groupUser', groupUser)
    if (groupUser && groupUser.length > 0) {
      return `[${groupUser[0].userMarkName || groupUser[0].userGroupNick || groupUser[0].userNick}撤回了一条消息]`
    } else {
      return '[消息撤回]'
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
      return '[图片]'
    case MESSAGETYPE.VOICE:
      return '[语音]'
    case MESSAGETYPE.RED_PACKET:
      return '[红包]'
    case MESSAGETYPE.FILE:
      return '[文件]'
    case MESSAGETYPE.ADDGROUP:
      return '[新成员]'
    case MESSAGETYPE.CARD:
      return '[名片]'
    case MESSAGETYPE.EXITGROUP:
      return '[成员退出群]'
    case MESSAGETYPE.REVOKE:
      const content = await resolveName(item, session)
      return content
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      return '[群公告]'
    case MESSAGETYPE.VIDEO:
      return '[视频]'
    case 18:
      return '[语音挂断]'
    case 14:
      console.log(111,item);
      try{
        const msgContent = JSON.parse(item.msgContent)
        if(msgContent.outGroupMessage){
          return '[踢出成员]'
        }
        return '[语音通话]'
      }catch(e){
        return '[语音通话]'
      }
    case MESSAGETYPE.CHANGEDBAN:
      return '[群消息权限变更]'
    case MESSAGETYPE.GROUPAVATAR:
      return '[群头像变更]'
    case MESSAGETYPE.QUOTE:
      return '[引用消息]'
    case MESSAGETYPE.ARTICLE:
      return '[文章消息]'
    case MESSAGETYPE.FORWARD:
      return '[合并转发消息]'
    default:
      return '[新消息]'
  }
}
export { getRequestString, aesEncrypt, aesDecrypt, isInGroup, downloadFile, saveImageByBase64, openFile, getHeader, getSessionContent }
