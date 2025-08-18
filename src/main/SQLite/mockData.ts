// 模拟数据，插入msgTable,一百万条，检测增删改查性能
// 33fa9c3c62974c468867b9b5dd7339ae
import { randomBytes } from 'crypto';
import ChatManager from './chatManager';

function generateSecureId(): string {
    return randomBytes(16).toString('hex');
}

const mockInsertData = async () => {
    const BATCH_SIZE = 10000; // 每批插入1000条
    const TOTAL_RECORDS = 10000000;
    const totalBatches = Math.ceil(TOTAL_RECORDS / BATCH_SIZE);
    
    console.log(`开始批量插入 ${TOTAL_RECORDS} 条数据，分 ${totalBatches} 批处理，每批 ${BATCH_SIZE} 条`);
    
    const startTime = Date.now();
    // 群聊
    const sessionIDs = [251,794,736,250,257]
    for (let batch = 0; batch < totalBatches; batch++) {
        const batchData: any[] = [];
        const currentBatchSize = Math.min(BATCH_SIZE, TOTAL_RECORDS - batch * BATCH_SIZE);
        
        // 生成当前批次的数据
        for (let i = 0; i < currentBatchSize; i++) {
            const item = {
                sessionID: sessionIDs[i%10],
                chatType: 1,
                clientMsgID: generateSecureId(),
                serverMsgID: generateSecureId(),
                senderID: 10018431,
                msgBelong: 0, // 谁发送的   0 自己  1 朋友  2 提醒消息
                msgType: 0,
                msgState: 2, // 消息状态  0原生  1  发送中  2 成功  3 失败
                msgTime: Date.now() + i, // 确保时间戳不完全相同
                msgContent: `这是模拟的数据_${batch * BATCH_SIZE + i}_${Date.now()}`,
                callIdList: null,
                isUnread: 1,
            };
            batchData.push(item);
        }
        
        // 批量插入当前批次数据
        try {
            await ChatManager.batchInsertChatData(batchData);
            
            const insertedCount = (batch + 1) * BATCH_SIZE;
            const progress = Math.min(insertedCount, TOTAL_RECORDS);
            const percentage = ((progress / TOTAL_RECORDS) * 100).toFixed(1);
            
            console.log(`批次 ${batch + 1}/${totalBatches} 完成，已插入 ${progress} 条数据 (${percentage}%)`);
            
        } catch (error) {
            console.error(`批次 ${batch + 1} 插入失败:`, error);
            throw error;
        }
    }
    
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    console.log(`批量插入完成！总计 ${TOTAL_RECORDS} 条数据，耗时 ${duration.toFixed(2)} 秒`);
    console.log(`平均插入速度: ${Math.round(TOTAL_RECORDS / duration)} 条/秒`);
};

export {
    mockInsertData
}