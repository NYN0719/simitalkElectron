/**
 * 将用户列表按friendNickLetter分组并转换格式
 * @param {Array} originalList - 原始用户数据数组
 * @returns {Array} 分组后的结构化数据
 */
export function transformUserList(originalList:any[]) {
    // 1. 创建一个临时对象用于分组存储
    const groupMap = {};

    // 2. 遍历原始数据，进行分组和字段处理
    originalList.forEach(user => {
        // 处理isOpenDisturb字段：将数字0/1转换为布尔值false/true
        const transformedUser = {
            ...user,
            isOpenDisturb: user.isOpenDisturb === 1 ? true : false
        };

        // 删除不需要的ID字段（目标结构中无此字段）
        delete transformedUser.ID;

        // 获取当前用户的分组标识
        const letter = user.friendNickLetter;

        // 3. 按标识分组存储
        if (!groupMap[letter]) {
            // 若该分组不存在，则初始化
            groupMap[letter] = {
                friendNickLetter: letter,
                data: []
            };
        }
        // 将处理后的用户数据添加到对应分组
        groupMap[letter].data.push(transformedUser);
    });

    // 4. 将对象 values 转换为数组并返回
    return Object.values(groupMap);
}

/**
 * 转换群组列表为按身份分组的结构
 * @param {Array} originalGroups - 原始群组数据数组
 * @returns {Array} 按身份分组的结构化数据
 */
export function transformGroupList(originalGroups:any[]) {
    // 需要转换为布尔值的字段列表
    const booleanFields = [
        'isReport', 
        'groupUserReport', 
        'groupForbiddenWords', 
        'isDeputyGroupMasterWords', 
        'groupIsCharge', 
        'groupHeadIsSet', 
        'disturbSetting', 
        'isTopChat', 
        'autoTranslate'
    ];
    let masterList:any[] = [];
    let deputyMasterList:any[] = [];
    let userList:any[] = [];
    originalGroups.forEach(group => {
        const transformed = { ...group };
        // 将指定数字字段转换为布尔值（0→false，1→true）
        booleanFields.forEach(field => {
            transformed[field] = transformed[field] === 1;
        });
        if(transformed.role === 'isMaster'){
            masterList.push(transformed);
        }else if(transformed.role === 'isDeputyMaster'){
            deputyMasterList.push(transformed);
        }else{
            userList.push(transformed);
        }
    });

    // 按照目标结构返回分组数据（当前示例中所有群组均为群主身份）
    return [
        {
            title: 'isMaster',
            data: masterList // 所有处理后的群组归入群主分组
        },
        {
            title: 'isDeputyMaster',
            data:  deputyMasterList// 副群主分组暂为空
        },
        {
            title: 'isUser',
            data: userList // 普通成员分组暂为空
        }
    ];
}