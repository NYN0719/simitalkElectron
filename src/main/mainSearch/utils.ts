import {store} from "../ele-store";
import {pinyin} from 'pinyin-pro';

const cache = {
    friendList: null,
    groupList: null,
}

export async function initFriendList() {
    if (cache.friendList) return cache.friendList;
    const stateList = await store.get('fiendList');
    cache.friendList = stateList.reduce((p, c, index) => {
        c.data.forEach(item => {
            if (item.userNick) item.pinYin = pinyin(item.userNick, {toneType: 'none', type: 'array'});
        })
        return p.concat(c.data);
    }, [])
}

export async function initGroupList() {
    if (cache.groupList) return cache.groupList;
    const stateList = await store.get('groupList');
    cache.groupList = stateList.reduce((p, c, index) => {
        c.data.forEach(item => {
            item.pinYin = pinyin(item.groupName, {toneType: 'none', type: 'array'});
        })
        return p.concat(c.data);
    }, [])
}

export function matchPinYin(searchText, pinYin) {
    let searchIndex = -1;
    let string = searchText;
    let searchLength = 0;
    let prevMatch = -1;
    for (let i = 0; i < pinYin.length; i++) {
        if (prevMatch > -1 && i > prevMatch + 1) break;
        if (string.startsWith(pinYin[i])) {
            if (searchIndex === -1) searchIndex = i;
            searchLength += 1;
            string = string.replace(pinYin[i], "");
            prevMatch = i;
            if (string === "") break;
        } else if (pinYin[i].startsWith(string)) {
            if (searchIndex === -1) searchIndex = i;
            searchLength += 1;
            break;
        }
    }
    if (searchIndex > -1) {
        return {start: searchIndex, length: searchLength};
    }
    return null
}