export type GroupSearchResult = {
    groupId: number,
    userInfo: GroupResultUserInfo
}

export type GroupResultUserInfo = {
    userNick: string,
    highLight: { start: number, length: number }
}