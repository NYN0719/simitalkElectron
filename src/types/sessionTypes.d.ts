/** 修改的属性名称 */
interface ChangeInfo {
    attributeName: 'disturb' | 'topChat';
    /** 0关闭 1开启 */
    attributeValue: 0 | 1;
    /** 修改目标ID */
    targetId: string;
    /** 修改目标类型 */
    targetType: 'friend' | 'group';
}

/** 会话变更类型 */
interface SessionChangeType {
    /** 变更信息 */
    changes: ChangeInfo[];
    /** 当前用户ID */
    userId: number;
    /** 类型 */
    objectType: '602';
}