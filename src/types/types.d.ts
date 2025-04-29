interface SessionItemType {
  thirdID: number;
  sessionName: string;
  sessionPic: string;
  isTop: 0 | 1;
  unreadNum?: number;
  sessionContent: string;
  sessionTime?: number;
  disturbSetting: number;
  /** 0好友 1群组 */
  thirdType: 0 | 1;
}

interface UserInfo {
    id: number;
    userCode: string;
    countryCode: string;
    userName: string;
    modifyCount: number;
    tpUserId: string | null;
    blobId: string | null;
    userAccount: string;
    artificialType: number;
    artificialLanguage: number;
    userSk: string;
    userPk: string;
    userNick: string;
    userHeadUrl: string;
    userSex: number;
    userState: number;
    accountState: number;
    userSign: string | null;
    userQrcodeUrl: string;
    userPaymentPw: string | null;
    createTime: string;
    chatIdLower: string | null;
    userAge: number | null;
    userVersion: number;
    youtube: string | null;
    telegram: string | null;
    facebook: string | null;
    whatsapp: string | null;
    homepage: string | null;
    email: string | null;
    twitter: string | null;
    translateLanguage: string | null;
    personalization: number;
    riskLevel: string | null;
}
