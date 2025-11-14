import axios from "axios";
import WebSocket from 'ws';
import fs from 'fs';
import { getHeader } from './utils';
import { useAsyncData } from './http';
import FileDownloader from "./file/commonFileSliceDown";
import CommonFileSliceUploader from "./file/commonFileSliceUp";

const filePath = `/Users/yuehui/Downloads/netWorkTest.json`;
const data = {
  "online-upload": [],
  "test-upload": [],
  "online-download": [],
  "test-download": [],
  "online-ws": [],
  "test-ws": [],
  "online-api": [],
  "test-api": [],
};

const pic = "https://oss-ga.simitalk.top/n/idpdeuxb29fz/b/im-private/o/im-video/202511/14/1763105014063-cu5ud-1763105013599.mp4";
const testPic = "https://oss-test.simitalk.top/n/idpdeuxb29fz/b/im-private/o/im-video/202511/14/1763105014063-cu5ud-1763105013599.mp4";

export default async function startTest(){

  for(let i = 0; i < 10; i++) {
    // const startTimeUpload = Date.now();
    // const uploadUrl = await uploadFile();
    // const endTimeUpload = Date.now();
    // const responseTimeUpload = endTimeUpload - startTimeUpload;
    // console.log(`上传完成，用时 ${responseTimeUpload}ms`);
    // data[`online-upload`].push(responseTimeUpload);

    const startTimeTestUpload = Date.now();
    const testUploadUrl = await uploadFile();
    const endTimeTestUpload = Date.now();
    const responseTimeTestUpload = endTimeTestUpload - startTimeTestUpload;
    console.log(`上传测试完成，用时 ${responseTimeTestUpload}ms`);
    data[`test-upload`].push(responseTimeTestUpload);

    
    // console.log(`第${i+1}次测试`);
    // const startTime = Date.now();
    // const picPath = await downloadFile(pic);
    // const endTime = Date.now();
    // const responseTime = endTime - startTime;
    // console.log(`下载完成，用时 ${responseTime}ms`);
    // data[`online-download`].push(responseTime);

    // const startTimeTest = Date.now();
    // const testPicPath = await downloadFile(testPic);
    // const endTimeTest = Date.now();
    // const responseTimeTest = endTimeTest - startTimeTest;
    // console.log(`下载测试完成，用时 ${responseTimeTest}ms`);
    // data[`test-download`].push(responseTimeTest);

  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 4));
  return;
  console.log("==============开始测试网络===============");
  for(let i = 0; i < 10; i++) {
    console.log(`第${i+1}次测试`);
    const API_TEST_URL = "https://api-test.simitalk.top";
    const WS_TEST_URL = "wss://socket-test.simitalk.top";
  
    await netWorkTest(API_TEST_URL, WS_TEST_URL, 'test');
    const ONLINE_API_TEST_URL = "https://api.simitalk.top";
    const ONLINE_WS_TEST_URL = "wss://sk.simitalk.top";
    
    await netWorkTest(ONLINE_API_TEST_URL, ONLINE_WS_TEST_URL, 'online');
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 4));
}

async function netWorkTest(API_TEST_URL, WS_TEST_URL, type){
  console.log("开始测试网络");
  const startTime = Date.now();
  const response = await useAsyncData('userUnreadmessagecount', {}, API_TEST_URL);
  const endTime = Date.now();
  const responseTime = endTime - startTime;
  console.log(`API测试完成，用时 ${responseTime}ms`);

  data[`${type}-api`].push(responseTime);
  const wsStartTime = Date.now();
  await testWebSocket(WS_TEST_URL);
  const wsEndTime = Date.now();
  const wsResponseTime = wsEndTime - wsStartTime;
  console.log(`WS测试完成，用时 ${wsResponseTime}ms`);
  data[`${type}-ws`].push(wsResponseTime);
};







function testWebSocket(WS_TEST_URL) {
  
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_TEST_URL,{
      headers: getHeader({}),
      rejectUnauthorized: false
    });
    ws.onopen = () => {
      console.log("WS连接成功");
      resolve(true);
      ws.close();
    };
    ws.onerror = (error) => {
      console.log("WS连接错误");
      reject(error);
    };
  });
}


async function downloadFile(src) {
    
  return new Promise(async (resolve, reject) => {
    const fileSliceDownloader = new FileDownloader({
      downloadId:Date.now(),
      fileUrl:src,
      fileName:Date.now().toString(),
      isNeedSignature: true,
    })
    await fileSliceDownloader.start();
    resolve(fileSliceDownloader.getDownloadLocalPath());
  });
}

async function uploadFile(file) {
  return new Promise(async (resolve, reject) => {
    // const { uploadId, filePath, fileName, chunkSize=5 * 1024 * 1024 } = params;
    try {
      const uploader = new CommonFileSliceUploader({
        uploadId:Date.now().toString(),
        filePath: `/Users/yuehui/Downloads/video.mp4`,
        fileName:`${Date.now().toString()}.mp4`,
        chunkSize:5 * 1024 * 1024,
      });
      
      await uploader.start();
      const uploadUrl = uploader.getUploadUrl();
      resolve({ success: true, uploadUrl });
    } catch (error) {
      console.error("公共上传失败:", error);
      reject({ success: false, error: error.message });
    }
  });
}