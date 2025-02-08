interface FileInfo {
  name: string;
  path: string;
  size: number;
  type: string;
  lastModified: number;
}

interface GroupDetail {
  groupType: boolean;
}

interface MoreDrawerObject {
  userList: any[];
  groupNoticeLog: {
    noticeContent: string;
  };
  isGroupMaster: boolean;
  isTopChat?: boolean;
  disturbSetting?: boolean;
  groupUserReport?: boolean;
}

interface Session {
  ID?: string | number;
  thirdID: string | number;
  thirdType: number;
  sessionName: string;
  sessionPic?: string;
  sessionContent?: string;
  isTop?: number;
  disturbSetting?: number;
  unreadNum?: number;
}

export {
  FileInfo,
  GroupDetail,
  MoreDrawerObject,
  Session
};