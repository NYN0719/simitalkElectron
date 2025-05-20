export type GroupSearchResult = {
    groupId: number,
    userInfo: GroupResultUserInfo
}

export type GroupResultUserInfo = {
    userNick: string,
    highLight: { start: number, length: number }
}

export type HistoryResult = {
    type: "group" | "friend"
    avatar: string
    id: number,
    name: string,
    count: number
}

export type SearchDetailsParams = {
    searchText: string,
    type: "group" | "friend",
    id: number,
    windowSource: string,
}