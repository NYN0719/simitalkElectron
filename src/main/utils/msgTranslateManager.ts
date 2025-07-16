import { MESSAGE_TRANSLATE_STATUS } from '../constant';
import { updateDataChat } from '../ipcMain/ipcMainChat';
import { updateChatToTable } from '../SQLite/chatSQLiteManager';
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager';
import { useAsyncData } from "../http/index";
import { getState } from '../ele-store';
import { aesEncrypt,aesDecrypt } from '../utils';
interface TranslateTask {
  clientMsgID: string;
  content: string;
  targetLanguage: string;
  thirdID: string | number;
  thirdType: number;
}

interface TranslateResult {
  success: boolean;
  translatedContent?: string;
  error?: string;
  content?: any;
}

class MessageTranslateManager {
  private static instance: MessageTranslateManager;
  private queue: Map<string, TranslateTask[]>;
  private processing: Map<string, boolean>;
  private maxConcurrent: number;
  private currentConcurrent: number;

  private constructor() {
    this.queue = new Map();
    this.processing = new Map();
    this.maxConcurrent = 3; // 最大并发数
    this.currentConcurrent = 0;
  }

  public static getInstance(): MessageTranslateManager {
    if (!MessageTranslateManager.instance) {
      MessageTranslateManager.instance = new MessageTranslateManager();
    }
    return MessageTranslateManager.instance;
  }

  // 添加翻译任务到队列
  public async addTranslateTask(task: TranslateTask): Promise<void> {
    const sessionKey = `${task.thirdType}_${task.thirdID}`;
    if (!this.queue.has(sessionKey)) {
      this.queue.set(sessionKey, []);
    }
    
    // 更新消息状态为翻译中
    // await this.updateMessageStatus(task, MESSAGE_TRANSLATE_STATUS.TRANSLATING);
    this.queue.get(sessionKey)!.push(task);
    this.processQueue(sessionKey);
  }

  // 处理翻译队列
  private async processQueue(sessionKey: string): Promise<void> {
    if (this.processing.get(sessionKey) || this.currentConcurrent >= this.maxConcurrent) {
      return;
    }

    const tasks = this.queue.get(sessionKey);
    if (!tasks || tasks.length === 0) {
      return;
    }

    this.processing.set(sessionKey, true);
    this.currentConcurrent++;

    try {
      while (tasks.length > 0) {
        const task = tasks[0];
        const result = await this.translateMessage(task);
        if (result.success) {
          const {targetLanguage,contentLanguage} = result.content
          let isSameLanguage = false
          if(targetLanguage.toLowerCase() === contentLanguage.toLowerCase()) {
            isSameLanguage = true
          }
          // 如果翻译结果和原文一样，则不翻译
          if(isSameLanguage||task.content.trim() === (result.translatedContent as string).trim()) {
            await this.updateMessageStatus(task, MESSAGE_TRANSLATE_STATUS.NOT_TRANSLATE, '');
          }else{
            await this.updateMessageStatus(task, MESSAGE_TRANSLATE_STATUS.TRANSLATED, result.translatedContent);
          }
        } else {
          await this.updateMessageStatus(task, MESSAGE_TRANSLATE_STATUS.TRANSLATE_FAILED);
        }
        tasks.shift(); // 移除已处理的任务
      }
    } catch (error) {
      console.error('Translation queue processing error:', error);
    } finally {
      this.processing.set(sessionKey, false);
      this.currentConcurrent--;
      
      // 检查是否还有其他会话需要处理
      for (const [key] of this.queue) {
        if (key !== sessionKey) {
          this.processQueue(key);
        }
      }
    }
  }

  // 实际的翻译处理函数
  private async translateMessage(task: TranslateTask): Promise<TranslateResult> {
    try {
      const {translatedContent,success,content} = await this.callTranslateAPI(task.clientMsgID,task.content);
      return {
        success,
        translatedContent,
        content
      };
    } catch (error) {
      console.error('Translation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // 更新消息状态
  private async updateMessageStatus(
    task: TranslateTask,
    status: number,
    translatedContent: string = ''
  ): Promise<void> {
    const msgData = {
      clientMsgID: task.clientMsgID,
      messageTranslateContent: translatedContent,
      messageTranslateStatus: status
    };

    try {
      if (task.thirdType === 0) {
        await updateChatToTable(task.thirdID, msgData);
      } else if (task.thirdType === 1) {
        await updateGroupChatToTable(task.thirdID, msgData);
      }
      // 通知渲染进程更新UI
      updateDataChat({
        thirdID: task.thirdID,
        thirdType: task.thirdType,
        ...msgData
      });
    } catch (error) {
      console.error('Update message status error:', error);
    }
  }

  // 调用翻译API的方法
  private async callTranslateAPI(clientMsgID: string,content: string): Promise<{success:boolean,translatedContent:string,content:any}> {
    // 转发的，翻译要去掉_forword
    const noForwardClientMsgID = clientMsgID.replace('_forword','')
    const targetLanguage = getState('','state.translateTargetLanguage')
    const aesContent = aesEncrypt(noForwardClientMsgID, content);
    const res:any = await useAsyncData('translate', {
      messageId:noForwardClientMsgID,
      content:aesContent,
      targetLanguage
    });
    console.log('res',res)
    if (res.resultCode == 200) {
      const translateRes = res.content.translation || "";
      // 解密
      const aesTranslateRes = aesDecrypt(noForwardClientMsgID, translateRes);
      return {
        translatedContent:aesTranslateRes,
        success:true,
        content:res.content,
      };
    }
    return {
        success:false,
        translatedContent:'',
        content:null
    };
  }

  // 清除指定会话的翻译队列
  public clearSessionQueue(thirdType: number, thirdID: string | number): void {
    const sessionKey = `${thirdType}_${thirdID}`;
    this.queue.delete(sessionKey);
  }

  // 获取队列状态
  public getQueueStatus(thirdType: number, thirdID: string | number): {
    queueLength: number;
    isProcessing: boolean;
  } {
    const sessionKey = `${thirdType}_${thirdID}`;
    return {
      queueLength: this.queue.get(sessionKey)?.length || 0,
      isProcessing: this.processing.get(sessionKey) || false
    };
  }
}

export default MessageTranslateManager.getInstance();
