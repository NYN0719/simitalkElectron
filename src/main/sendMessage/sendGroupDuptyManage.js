import {handleGroupManagerDupty} from "../handleMessage/handleGroupManagerChange.js";

import { sendMsg } from '../socket/index.js'
const sendBanAdminMsg = async (data) => {
  sendMsg(data)
  handleGroupManagerDupty(data)
}
export { sendBanAdminMsg };

