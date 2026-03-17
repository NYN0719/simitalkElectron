export type GroupSearchResult = {
    groupId: number,
    userInfo: GroupResultUserInfo
}

export type GroupResultUserInfo = {
    userMarkName: string,
    userNick: string,
    highLight: { start: number, length: number },
    matchType: "userMarkName" | "userNick"
}

export type HistoryResult = {
    type: "group" | "friend"
    avatar: string
    id: number,
    nickName: string,
    markName: string,
    count: number
}

export type SearchDetailsParams = {
    searchText: string,
    type: "group" | "friend" | "system",
    id: number,
    windowSource: string,
}