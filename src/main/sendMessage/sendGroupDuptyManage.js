import handleGroupManagerChange from "../handleMessage/handleGroupManagerChange.js";

import { sendMsg } from '../socket/index.js'
const sendBanAdminMsg = async (data) => {
  sendMsg(data)
  handleGroupManagerChange(data)
}
export { sendBanAdminMsg };

