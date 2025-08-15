import { getDatabaseConnection, getAllOldChatTableNames } from "./SQLiteUtils";
import { notifyRenderer } from "../ipcMain/ipcMainEvents";

function messageIdGenerator() {
	return 'xxxxxxxxxxxx4xxxyxxxyyxxxxxxxxyx'.replace(/[xy]/g, c => {
		let r = (Math.random() * 16) | 0,
			v = c == 'x' ? r : (r & 0x3) | 0x8
		return v.toString(16)
	})
}
/**
 * 简化的表迁移管理器
 * 将聊天表数据迁移到msgTable，成功后删除原表，失败则保留原表
 */
class TableMigrationManager {
  private db: any;

  constructor() {
    this.db = getDatabaseConnection();
  }
  hasOldTableCount = 0
  successCount = 0
  errorCount = 0

  /**
   * 智能迁移所有聊天表到msgTable
   * 成功后删除原表，失败则保留原表
   */
  async migrateAllChatTables(
    options: {
      batchSize?: number;
      skipEmptyTables?: boolean;
    } = {}
  ) {
    const { batchSize = 50, skipEmptyTables = true } = options;

    if (!this.db) {
      throw new Error("数据库连接不存在");
    }

    console.log("🚀 开始智能迁移聊天表...");
    console.time("迁移总时间");

    try {
      // 1. 获取所有需要迁移的表
      const tables = await getAllOldChatTableNames();
      if (!tables.length) {
        console.log("没有找到需要迁移的表");
        return { success: true, migrated: 0, deleted: 0, errors: [] };
      }

      console.log(`📊 找到 ${tables.length} 个表需要迁移`);

      // 2. 过滤空表（如果需要）
      let tablesToMigrate = tables;
      if (skipEmptyTables) {
        tablesToMigrate = await this.filterNonEmptyTables(tables);
        console.log(`📋 过滤后需要迁移 ${tablesToMigrate.length} 个非空表`);
      }
      this.hasOldTableCount = tablesToMigrate.length
      // 3. 执行迁移
      const migrationResult = await this.performMigration(
        tablesToMigrate,
        batchSize
      );

      // 4. 只有迁移完全成功才删除原表
      let deletionResult:any = { deleted: 0, errors: [] };
      if (
        migrationResult.success &&
        migrationResult.successfulTables.length > 0
      ) {
        console.log(
          `✅ 迁移成功，开始删除 ${migrationResult.successfulTables.length} 个原表...`
        );
        deletionResult = await this.deleteOriginalTables(
          migrationResult.successfulTables
        );
      } else if (migrationResult.errors.length > 0) {
        console.warn(`⚠️  迁移有错误，保留所有原表不删除`);
      }

      console.timeEnd("迁移总时间");

      const result = {
        success: migrationResult.success,
        migrated: migrationResult.migrated,
        deleted: deletionResult.deleted,
        errors: [...migrationResult.errors, ...deletionResult.errors],
      };

      const message = result.success
        ? `✅ 迁移成功: 迁移了 ${result.migrated} 个表，删除了 ${result.deleted} 个原表`
        : `⚠️  迁移完成但有 ${result.errors.length} 个错误，原表已保留`;

      console.log(message);
      return { ...result, message };
    } catch (error) {
      console.error("❌ 迁移过程中发生严重错误:", error);
      throw error;
    }
  }

  /**
   * 过滤出非空表
   */
  private async filterNonEmptyTables(tables: string[]): Promise<string[]> {
    const nonEmptyTables: string[] = [];

    for (const table of tables) {
      try {
        const isEmpty = await this.isTableEmpty(table);
        if (!isEmpty) {
          nonEmptyTables.push(table);
        }
      } catch (error) {
        // 检查出错时保守处理，包含在迁移中
        nonEmptyTables.push(table);
      }
    }

    return nonEmptyTables;
  }

  /**
   * 检查表是否为空
   */
  private async isTableEmpty(tableName: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.db.get(
        `SELECT EXISTS(SELECT 1 FROM ${tableName} LIMIT 1) as hasData`,
        (err: any, row: any) => {
          if (err) {
            resolve(false); // 出错时假设非空
          } else {
            resolve(row.hasData === 0);
          }
        }
      );
    });
  }

  /**
   * 执行迁移
   */
  private async performMigration(tables: string[], batchSize: number) {
    const successfulTables: string[] = [];
    const errors: string[] = [];
    let migrated = 0;

    // 分批处理
    const batches = this.chunkArray(tables, batchSize);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(
        `📦 迁移第 ${i + 1}/${batches.length} 批 (${batch.length} 个表)`
      );

      const batchResult = await this.migrateBatch(batch,i);
      successfulTables.push(...batchResult.successful);
      errors.push(...batchResult.errors);
      migrated += batchResult.successful.length;

      // 显示进度
      const progress = (((i + 1) / batches.length) * 100).toFixed(1);
      console.log(`⏳ 进度: ${progress}% (已迁移 ${migrated} 个表)`);
      
    }

    return {
      success: errors.length === 0,
      migrated,
      successfulTables,
      errors,
    };
  }

  /**
   * 迁移单个批次
   */
  private async migrateBatch(tables: string[],i:number) {
    const successful: string[] = [];
    const errors: string[] = [];

    return new Promise<{ successful: string[]; errors: string[] }>(
      (resolve) => {
        this.db.serialize(() => {
          this.db.run("BEGIN IMMEDIATE TRANSACTION");

          const stmt = this.db.prepare(
            `INSERT OR IGNORE INTO msgTable (
                        sessionID, chatType, clientMsgID, serverMsgID, senderID, msgBelong, 
                        msgType, msgState, msgTime, msgRiskInfo, msgContent, 
                        messageTranslateContent, messageTranslateStatus, callIdList, isUnread
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );

          (async () => {
            try {
              for (const table of tables) {
                try {
                  const result = await this.migrateTable(table, stmt);
                  if (result.success) {
                    successful.push(table);
                    this.successCount++
                    let progress = (((this.successCount + this.errorCount) / this.hasOldTableCount) * 100).toFixed(0);
                    console.log(`✅ ${table}: ${result.rowCount} 条记录`,'progress:',progress);

                    notifyRenderer('data-update-percentage',progress)
                  } else {
                    this.errorCount++
                    errors.push(`${table}: ${result.error}`);
                  }
                } catch (error) {
                  errors.push(`${table}: ${error}`);
                }
              }

              stmt.finalize();

              this.db.run("COMMIT", (err: Error) => {
                if (err) {
                  console.error("❌ 批次事务提交失败:", err);
                  errors.push(`事务提交失败: ${err.message}`);
                }
                resolve({ successful, errors });
              });
            } catch (error) {
              stmt.finalize();
              this.db.run("ROLLBACK", () => {
                errors.push(`批次处理失败: ${error}`);
                resolve({ successful: [], errors });
              });
            }
          })();
        });
      }
    );
  }

  /**
   * 迁移单个表
   */
  private async migrateTable(tableName: string, stmt: any) {
    return new Promise<{ success: boolean; rowCount: number; error?: string }>(
      (resolve) => {
        this.db.all(`SELECT * FROM ${tableName}`, (err: any, rows: any[]) => {
          if (err) {
            resolve({ success: false, rowCount: 0, error: err.message });
            return;
          }

          try {
            const sessionID = tableName.split("_").pop();
            const chatType = tableName.includes("groupChat") ? 1 : 0;
            let insertedCount = 0;

            for (const row of rows) {
              try {
                stmt.run([
                  sessionID,
                  chatType,
                  row.clientMsgID ||messageIdGenerator(),
                  row.serverMsgID || null,
                  row.senderID || null,
                  row.msgBelong,
                  row.msgType,
                  row.msgState || null,
                  row.msgTime || null,
                  row.msgRiskInfo || null,
                  row.msgContent || null,
                  row.messageTranslateContent || null,
                  row.messageTranslateStatus || null,
                  row.callIdList || row.callIDList || null,
                  0,
                ]);
                insertedCount++;
              } catch (insertError) {
                console.warn(`插入记录失败 (${tableName}):`, insertError);
              }
            }

            resolve({ success: true, rowCount: insertedCount });
          } catch (error) {
            resolve({
              success: false,
              rowCount: 0,
              error: `处理数据失败: ${error}`,
            });
          }
        });
      }
    );
  }

  /**
   * 删除原表 - 只删除迁移成功的表
   */
  private async deleteOriginalTables(tables: string[]) {
    let deleted = 0;
    const errors: string[] = [];

    for (const table of tables) {
      try {
        await new Promise<void>((resolve, reject) => {
          this.db.run(`DROP TABLE IF EXISTS ${table}`, (err: Error) => {
            if (err) {
              reject(err);
            } else {
              deleted++;
              resolve();
            }
          });
        });
      } catch (error) {
        errors.push(`删除表 ${table} 失败: ${error}`);
      }
    }

    console.log(`🗑️  成功删除 ${deleted} 个原表`);
    if (errors.length > 0) {
      console.warn(`⚠️  删除表时有 ${errors.length} 个错误`);
    }

    return { deleted, errors };
  }

  /**
   * 获取迁移统计信息
   */
  async getMigrationStats() {
    const tables = await getAllOldChatTableNames();
    let totalRows = 0;
    let emptyTables = 0;

    // 采样检查前10个表
    const sampleTables = tables.slice(0, Math.min(10, tables.length));

    for (const table of sampleTables) {
      try {
        const isEmpty = await this.isTableEmpty(table);
        if (isEmpty) {
          emptyTables++;
        } else {
          const rowCount = await new Promise<number>((resolve) => {
            this.db.get(
              `SELECT COUNT(*) as count FROM ${table}`,
              (err: any, row: any) => {
                resolve(err ? 0 : row.count);
              }
            );
          });
          totalRows += rowCount;
        }
      } catch (error) {
        console.warn(`获取表 ${table} 统计信息失败:`, error);
      }
    }

    const sampleSize = sampleTables.length;
    return {
      totalTables: tables.length,
      estimatedEmptyTables:
        sampleSize > 0
          ? Math.round((emptyTables * tables.length) / sampleSize)
          : 0,
      estimatedTotalRows:
        sampleSize > 0
          ? Math.round((totalRows * tables.length) / sampleSize)
          : 0,
    };
  }

  /**
   * 工具函数：数组分块
   */
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}

/**
 * 智能迁移助手函数 - 为initDB提供简化接口
 */
export async function performSmartMigration() {
  try {
    const migrationManager = new TableMigrationManager();

    // 获取统计信息
    const stats = await migrationManager.getMigrationStats();
    console.log(
      `📊 迁移前统计: ${stats.totalTables} 个表，估计 ${stats.estimatedEmptyTables} 个空表`
    );

    // 根据表数量智能选择参数
    const batchSize =
      stats.totalTables > 5000 ? 20 : stats.totalTables > 1000 ? 30 : 50;

    console.log(`🚀 开始智能迁移，批次大小: ${batchSize}`);

    // 执行迁移
    const result = await migrationManager.migrateAllChatTables({
      batchSize,
      skipEmptyTables: true,
    });

    return result;
  } catch (error) {
    console.error("❌ 智能迁移失败:", error);
    throw error;
  }
}

export default TableMigrationManager;
