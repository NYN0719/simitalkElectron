import {store} from "../ele-store";
import {pinyin} from 'pinyin-pro';

const cache = {
    friendList: [],
    groupList: [],
}

export async function initFriendList() {
    // if (cache.friendList && cache.friendList.length>0) return cache.friendList;
    const stateList = await store.get('fiendList');
    cache.friendList = stateList.reduce((p, c, index) => {
        c.data.forEach(item => {
            if (item.userNick) item.userNickPinYin = pinyin(item.userNick, {toneType: 'none', type: 'array', nonZh: 'removed'});
            if (item.markName) item.markNamePinYin = pinyin(item.markName, {toneType: 'none', type: 'array', nonZh: 'removed'});
        })
        return p.concat(c.data);
    }, [])
    return cache.friendList;
}

export async function initGroupList() {
    // if (cache.groupList && cache.groupList.length>0) return cache.groupList;
    const stateList = await store.get('groupList');
    cache.groupList = stateList.reduce((p, c, index) => {
        c.data.forEach(item => {
            item.pinYin = pinyin(item.groupName, {toneType: 'none', type: 'array', nonZh: 'removed'});
        })
        return p.concat(c.data);
    }, [])
    return cache.groupList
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
    
    const firstLetters = pinYin.map(py => py && py.length > 0 ? py[0] : '');
    let match = false;
    for (let i = 0; i <= firstLetters.length - searchText.length; i++) {
        let sub = firstLetters.slice(i, i + searchText.length).join('');
        if (sub.toLowerCase() === searchText.toLowerCase()) {
            match = true;
            searchIndex = i;
            searchLength = searchText.length;
            break;
        }
    }
    if (match) {
        return {start: searchIndex, length: searchLength};
    }
    return null
}