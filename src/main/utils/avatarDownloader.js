import fs from "fs";
import {app} from "electron";
import path from "path";
import axios from "axios";
import {notifyRenderer} from "../ipcMain/ipcMainEvents";
import {initOssBaseUrl} from "../constant.js";

export default class AvatarDownloader {
    downloadList = new Map();
    isDownloading = false;
    path = path.join(app.getPath('userData'), 'avatars')

    constructor() {
        if (!fs.existsSync(this.path)) {
            fs.mkdirSync(this.path, {recursive: true});
        }
    }

    push(url, name) {
        this.downloadList.set(name, url);
        this.download();
    }

    complete(name){
        notifyRenderer('avatar-downloaded', name)
    }

    async download() {
        if (this.isDownloading) return;
        this.isDownloading = true;
        for (let [key, value] of this.downloadList.entries()) {
            try{
                // 替换 URL 地址
                let downloadUrl = value;
                if (value) {
                    const ossBaseUrl = await initOssBaseUrl()
                    const originalWebSite = value.split('/n')[0];
                    downloadUrl = value.replace(originalWebSite, ossBaseUrl);
                }
                
                const response = await axios.get(downloadUrl, {
                    responseType: 'arraybuffer' // 获取二进制数据
                })
                const savePath = path.join(this.path, key);
                fs.writeFileSync(`${savePath}.jpg`, Buffer.from(response.data));
                this.downloadList.delete(key);
                this.complete(key);
            }catch (e){
                console.error('头像下载失败',value,e?.message);
                this.isDownloading = false;
                this.downloadList.delete(key);
            }
            
        }
        this.isDownloading = false;
    }
}