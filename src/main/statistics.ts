/**
 * 文档说明
 * http://168.138.170.245:8090/pages/viewpage.action?pageId=14976529
 * http://168.138.170.245:8090/pages/viewpage.action?pageId=14976612
 */
const si = require("systeminformation");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
import { app } from "electron";
import axios from "axios";
import { store } from "./ele-store";
import moment from "moment";
const Traceroute = require("nodejs-traceroute");
const { execSync } = require("child_process");

const mock = [
    { userName: "9179rhzjj", userAccount: "18750869179", userNick: "悟空" },
    { userName: "2239aqltv", userAccount: "63482239", userNick: "蛟龙入海" },
    { userName: "2125gdlhq", userAccount: "18211022125", userNick: "小宇宙" },
    { userName: "9762bfdls", userAccount: "13032169762", userNick: "军色" },
    { userName: "9181qlmmx", userAccount: "13102709181", userNick: "海风" },
    { userName: "3194wekub", userAccount: "13839103194", userNick: "高山仰止" },
    { userName: "5716ypqvy", userAccount: "19949295716", userNick: "栀蓝" },
    { userName: "8554xuleh", userAccount: "18678188554", userNick: "财运亨通" },
    { userName: "7588ijftb", userAccount: "60347588", userNick: "祝维沙" },
    { userName: "3845qoclc", userAccount: "13326653845", userNick: "臭蛋" },
    { userName: "2345evbzu", userAccount: "17370212345", userNick: "可是" },
    { userName: "8743gsvsv", userAccount: "15807698743", userNick: "Lft668" },
];

const formatter = new Intl.DateTimeFormat(Intl.DateTimeFormat().resolvedOptions().locale, {
    timeZoneName: "long",
});

const timeZoneName = formatter.formatToParts(new Date()).find((part) => part.type === "timeZoneName")?.value;

export default {
    filePath: path.join(app.getPath("userData"), "_stat.json"),
    basicInfo: {},
    appKey: "",
    appType: 3,
    inited: false,
    userInfo: store.get("state")?.userInfo || null,
    ipList: [] as string[],
    async init() {
        if (this.inited) return;
        console.log("init statistics",this.filePath);
        this.inited = true;
        this.basicInfo = await this.getBasicInfo();
        // if(process.env.NODE_ENV !== "production") {
        //     this.userInfo = mock[(Math.random()*mock.length | 0)];
        // }
        this.appKey = await this.initAppKey();
        this.report(
            {
                ...this.basicInfo,
                cid: this.userInfo?.userName,
                phone: this.userInfo?.userAccount,
                nick: this.userInfo?.userNick,
            },
            1
        );

        setInterval(
            () => {
                this.report(
                    {
                        ...this.basicInfo,
                        cid: this.userInfo?.userName,
                        phone: this.userInfo?.userAccount,
                        nick: this.userInfo?.userNick,
                    },
                    1
                );
            },
            1000 * 60 * 30
        );

        setInterval(() => {
            if (!fs.existsSync(this.filePath)) {
                return;
            }
            // if(process.env.NODE_ENV !== "production") {
            //     this.userInfo = mock[(Math.random()*mock.length | 0)];
            // }

            const fileData = fs.readFileSync(this.filePath, "utf-8");
            const list = JSON.parse(fileData);
            if (list.length === 0) return;
            // console.log("stat list",list)
            // return;

            this.report(
                {
                    i7: this.basicInfo["i7"],
                    i8: this.basicInfo["i8"],
                    ap2: this.basicInfo["ap2"],
                    cid: this.userInfo?.userName,
                    phone: this.userInfo?.userAccount,
                    nick: this.userInfo?.userNick,
                    s1: this.ipList.toString(),
                    properties: list.map((item) => {
                        return {
                            r9: item.time,
                            r4: item.eventName,
                            r3: item.value,
                        };
                    }),
                },
                2
            );
            fs.writeFileSync(this.filePath, JSON.stringify([], null, 2));
        }, 1000 * 15);

        this.getRoutes();
        setInterval(
            () => {
                this.getRoutes();
            },
            10 * 60 * 1000
        );
    },
    push({ eventName, value, ...extra }) {
        // console.log('save',eventName,value);
        this.save({ eventName, value, time: Date.now(), ...extra });
    },
    save(data) {
        let list = [data];
        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, JSON.stringify(list, null, 2));
        } else {
            const fileData = fs.readFileSync(this.filePath, "utf-8");
            try{
                list = JSON.parse(fileData);
            }catch(e){
                console.error('Error parsing JSON:', e);
                list = [];
            }
            list.push(data);
            fs.writeFileSync(this.filePath, JSON.stringify(list, null, 2));
        }
    },

    report(data, type = 2) {
        // console.log(data);
        const now = Date.now();
        const hk0 = this.genKeyHash(JSON.stringify(data));
        const encryptKey = hk0.substring(0, 48);
        const sg = this.genSg(JSON.stringify(data), encryptKey);
        // console.log('stat', JSON.stringify(data));
        axios.post(
            `${import.meta.env.VITE_URL_Statistics}/api/v1/pcEvent`,
            {
                bd: this.desEncrypt(JSON.stringify(data), encryptKey),
            },
            {
                headers: {
                    ak0: this.appKey,
                    dt0: now,
                    av0: store.get("appVersion"),
                    at0: this.appType,
                    ac0: 1,
                    zc0: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    zn0: this.toBase64(timeZoneName),
                    zt0: `UTC${new Date().getTimezoneOffset() <= 0 ? "+" : "-"}${Math.abs(new Date().getTimezoneOffset()) / 60}`,
                    st0: moment().format("YYYY-MM-DD HH:mm:ss.SSS"),
                    st1: type,
                    hk0,
                    hk1: this.genKeyHash(`${this.appKey},${now}`),
                    sg,
                },
            }
        );
    },

    async getBasicInfo() {
        const systemData = await si.system();
        const cpuData = await si.cpu();
        const memoryData = await si.mem();
        const memoryData2 = await si.memLayout();
        const graphicsData = await si.graphics();
        const osInfo = await si.osInfo();
        const users = await si.users();
        const battery = await si.battery();
        const wifiNetworks = await si.wifiNetworks();
        const wifi = await si.wifiConnections();

        const display = graphicsData.displays[0] || {};
        const graphicController = graphicsData.controllers[0] || {};
        const user = users[0] || {};
        const wifiData = wifi[0] || {};

        return {
            b2: systemData.manufacturer,
            b3: systemData.version,
            i7: systemData.serial,
            i8: systemData.uuid,
            k1: `${cpuData.manufacturer} ${cpuData.brand}`,
            k3: cpuData.speed,
            k4: cpuData.cores,
            k6: memoryData.total,
            k8: memoryData2.clockSpeed,
            c5: `${display.vendor} ${display.model}`,
            c6: `${display.resolutionX}x${display.resolutionY}`,
            k10: `${graphicController.vendor} ${graphicController.model}`,
            b4: `${osInfo.distro} ${osInfo.release}`,
            ap2: `${osInfo.serial}`,
            b1: `${user.user}`,
            d1: battery.manufacturer,
            d2: battery.maxCapacity,
            d13: battery.designedCapacity,
            d14: battery.serial,
            p10: wifiData.ssid,
            p14: wifiNetworks.map((item) => item.ssid).toString(),
        };
    },
    async initAppKey() {
        const osInfo = await si.osInfo();
        let system = "win";
        this.appType = 3;
        if (osInfo.platform === "linux") {
            system = "linux";
            this.appType = 4;
        } else if (osInfo.platform === "darwin") {
            if (osInfo.arch.includes("arm")) {
                system = "macArm";
                this.appType = 6;
            } else {
                system = "macIntel";
                this.appType = 5;
            }
        }
        let key = { win: "pc1KPjmh951", linux: "pcrIjvC5805", macIntel: "pcUXtmMh356", macArm: "pcrPGB1z531" }[system] as string;
        if (import.meta.env.VITE_APP_TYPE === "global") {
            key = { win: "pcRIhwh1380", linux: "pcQmdNl0952", macIntel: "pc1etTC6207", macArm: "pcd9Sa8T989" }[system] as string;
        }
        if (import.meta.env.VITE_ENVIRMENT_NAME === "development") {
            return key.replace("pc", "ts");
        }
        return key;
    },
    toBase64(text) {
        const bytes = new TextEncoder().encode(text);
        const binString = Array.from(bytes, (byte) => String.fromCodePoint(byte)).join("");
        return btoa(binString);
    },
    genKeyHash(input) {
        return crypto.createHash("sha256").update(input).digest("hex");
    },
    genSg(data, key) {
        try {
            let sb = key;

            for (const key in data) {
                if (data[key] !== null && data[key] !== undefined) {
                    sb += data[key].toString();
                }
            }

            // 生成 MD5 签名
            const md5 = crypto.createHash("md5");
            md5.update(sb, "utf8");
            const signData = md5.digest("hex");

            return signData;
        } catch (e) {
            console.error(e);
            return null;
        }
    },
    desEncrypt(plainText, key) {
        const keyBuffer = Buffer.from(key, "hex");

        const cipher = crypto.createCipheriv("des-ede3", keyBuffer, Buffer.alloc(0));
        let encrypted = cipher.update(plainText.toString(), "utf8", "hex");
        encrypted += cipher.final("hex");
        return encrypted;
    },
    getRoutes() {
        if (!this.checkTraceroute()) {
            console.log("Traceroute command not found, skipping.");
            return;
        }
        const ipList: string[] = [];
        try {
            const tracer = new Traceroute();

            tracer
                .on("pid", (pid) => {
                    // console.log(`pid: ${pid}`);
                })
                .on("destination", (destination) => {
                    // console.log(`destination: ${destination}`);
                })
                .on("hop", (hop) => {
                    // console.log(`hop: ${JSON.stringify(hop)}`);
                    if (hop.ip !== "*" && !hop.ip.includes("Request timed out")) {
                        ipList.push(hop.ip);
                    }
                })
                .on("close", (code) => {
                    // console.log(`close: code ${code}`);
                    if (ipList.length > 0) {
                        // this.push({eventName:"traceRoute",value:ipList.toString()})
                        this.ipList = ipList;
                    }
                });
            // console.log(import.meta.env.VITE_API_URL.replace("http://","").replace("https://","").replace(":8199",""))
            tracer.trace(import.meta.env.VITE_API_URL.replace("http://", "").replace("https://", "").replace(":8199", ""));
            // tracer.trace("imsk.simitalk.com" );
        } catch (ex) {
            console.log(ex);
        }
    },
    checkTraceroute(): boolean {
        const command = process.platform === "win32" ? "tracert" : "traceroute";
        try {
            const checkCmd = process.platform === "win32" ? `where ${command}` : `which ${command}`;
            execSync(checkCmd, { stdio: 'ignore' });
            return true;
        } catch (error) {
            return false;
        }
    }
};
